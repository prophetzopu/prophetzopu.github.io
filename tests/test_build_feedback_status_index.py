"""Unit tests for scripts/build_feedback_status_index.py."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))

import build_feedback_status_index as mod  # noqa: E402


def _issue(
    number: int,
    state: str,
    body: str,
    labels: list[str] | None = None,
    state_reason: str | None = None,
) -> dict:
    return {
        "number": number,
        "state": state,
        "state_reason": state_reason,
        "body": body,
        "title": "SENSITIVE TITLE MUST NOT LEAK",
        "html_url": f"https://github.com/org/repo/issues/{number}",
        "user": {"login": "sensitive-user"},
        "labels": [{"name": lbl} for lbl in (labels or [])],
    }


class TestFeedbackStatusIndex(unittest.TestCase):
    def test_status_mappings_and_duplicate_resolution(self) -> None:
        issues = [
            _issue(1, "open", "<!-- feedback-id: id-open -->", ["feedback"]),
            _issue(
                2,
                "closed",
                "<!-- feedback-id: id-resolved -->",
                ["feedback"],
                state_reason="completed",
            ),
            _issue(
                3,
                "closed",
                "<!-- feedback-id: id-dup-open -->\n<!-- duplicate-of: #1 -->",
                ["feedback", "duplicate"],
                state_reason="not_planned",
            ),
            _issue(
                4,
                "closed",
                "<!-- feedback-id: id-dup-resolved -->\n<!-- duplicate-of: #2 -->",
                ["feedback", "duplicate"],
                state_reason="not_planned",
            ),
            _issue(
                5,
                "closed",
                "<!-- feedback-id: id-cycle-a -->\n<!-- duplicate-of: #6 -->",
                ["feedback", "duplicate"],
                state_reason="not_planned",
            ),
            _issue(
                6,
                "closed",
                "<!-- feedback-id: id-cycle-b -->\n<!-- duplicate-of: #5 -->",
                ["feedback", "duplicate"],
                state_reason="not_planned",
            ),
            _issue(
                7,
                "closed",
                "<!-- feedback-id: id-dismissed-np -->",
                ["feedback"],
                state_reason="not_planned",
            ),
            _issue(
                8,
                "closed",
                "<!-- feedback-id: id-dismissed-wf -->",
                ["feedback", "wontfix"],
                state_reason=None,
            ),
        ]

        quarantine = [
            _issue(
                101,
                "open",
                "<!-- feedback-id: id-inj -->\n<!-- target-app: flyborg -->",
                ["quarantined", "flagged-injection"],
            ),
            _issue(
                102,
                "open",
                "<!-- feedback-id: id-har -->\n<!-- target-app: flyborg -->",
                ["quarantined", "flagged-harassment"],
            ),
            _issue(
                103,
                "open",
                "<!-- feedback-id: id-spam -->\n<!-- target-app: flyborg -->",
                ["quarantined", "flagged-spam"],
            ),
            # Revived item: exists in both quarantine and project repo -> project wins.
            _issue(
                104,
                "closed",
                "<!-- feedback-id: id-resolved -->\n<!-- target-app: flyborg -->",
                ["quarantined", "flagged-injection"],
            ),
        ]

        result = mod.build_status_items(
            {"prophet-zopu/flyborg": issues},
            quarantine,
            {"flyborg": "prophet-zopu/flyborg"},
        )

        self.assertEqual(
            result["flyborg"],
            {
                "id-cycle-a": "duplicate",
                "id-cycle-b": "duplicate",
                "id-dismissed-np": "dismissed",
                "id-dismissed-wf": "dismissed",
                "id-dup-open": "open",
                "id-dup-resolved": "resolved",
                "id-har": "flagged_harassment",
                "id-inj": "flagged_injection",
                "id-open": "open",
                "id-resolved": "resolved",
                "id-spam": "flagged_spam",
            },
        )

    def test_write_no_pii_and_preserve_on_failure(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            projects_json = tmp_path / "projects.json"
            out_dir = tmp_path / "feedback-status"
            projects_json.write_text(
                json.dumps(
                    {
                        "projects": [
                            {"slug": "flyborg", "repo": "prophet-zopu/flyborg"}
                        ]
                    }
                ),
                encoding="utf-8",
            )

            def good_fetcher(repo: str, label: str, token: str | None) -> list[dict]:
                if label == "feedback":
                    return [_issue(1, "open", "<!-- feedback-id: abc-123 -->", ["feedback"])]
                return []

            mod.run(
                projects_json=projects_json,
                out_dir=out_dir,
                quarantine_repo="prophet-zopu/feedback-quarantine",
                token=None,
                now_iso="2026-12-23T12:00:00Z",
                fetcher=good_fetcher,
            )

            out_file = out_dir / "flyborg.json"
            raw = out_file.read_text(encoding="utf-8")
            self.assertNotIn("SENSITIVE", raw)
            self.assertNotIn("https://github.com", raw)
            self.assertNotIn("sensitive-user", raw)
            parsed = json.loads(raw)
            self.assertEqual(parsed["updatedAt"], "2026-12-23T12:00:00Z")
            self.assertEqual(parsed["items"], {"abc-123": "open"})

            # Simulate fetch failure: previous file must be preserved.
            def failing_fetcher(repo: str, label: str, token: str | None) -> list[dict]:
                raise RuntimeError("network error")

            mod.run(
                projects_json=projects_json,
                out_dir=out_dir,
                quarantine_repo="prophet-zopu/feedback-quarantine",
                token=None,
                now_iso="2026-12-23T13:00:00Z",
                fetcher=failing_fetcher,
            )
            self.assertEqual(out_file.read_text(encoding="utf-8"), raw)


if __name__ == "__main__":
    unittest.main()
