#!/usr/bin/env python3
"""Build public, static per-project feedback status JSON files.

Reads project slug -> GitHub repo mappings from projects.json, fetches
issues labeled 'feedback' from each project repo and issues labeled
'quarantined' from the private quarantine repo, and writes deterministic,
PII-free JSON files to public/feedback-status/<slug>.json.

Output schema per project:
  {
    "updatedAt": "2026-12-23T12:00:00Z",
    "items": {
      "<submissionId>": "open" | "duplicate" | "resolved" | "dismissed"
                        | "flagged_injection" | "flagged_harassment" | "flagged_spam"
    }
  }
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

FEEDBACK_ID_RE = re.compile(r"<!--\s*feedback-id:\s*([A-Za-z0-9._:-]+)\s*-->")
TARGET_APP_RE = re.compile(r"<!--\s*target-app:\s*([A-Za-z0-9._-]+)\s*-->")
DUPLICATE_OF_RE = re.compile(r"<!--\s*duplicate-of:\s*#(\d+)\s*-->")

FLAGGED_LABEL_MAP = {
    "flagged-injection": "flagged_injection",
    "flagged-harassment": "flagged_harassment",
    "flagged-spam": "flagged_spam",
}


def parse_markers(body: str | None) -> tuple[str | None, str | None, int | None]:
    """Extract (feedback_id, target_app, duplicate_of_num) from issue body."""
    if not body:
        return None, None, None
    fid_match = FEEDBACK_ID_RE.search(body)
    app_match = TARGET_APP_RE.search(body)
    dup_match = DUPLICATE_OF_RE.search(body)
    feedback_id = fid_match.group(1) if fid_match else None
    target_app = app_match.group(1) if app_match else None
    dup_num = int(dup_match.group(1)) if dup_match else None
    return feedback_id, target_app, dup_num


def _label_names(issue: dict[str, Any]) -> set[str]:
    names: set[str] = set()
    for lbl in issue.get("labels") or []:
        if isinstance(lbl, str):
            names.add(lbl.lower())
        elif isinstance(lbl, dict) and isinstance(lbl.get("name"), str):
            names.add(lbl["name"].lower())
    return names


def resolve_project_issue_status(
    issue: dict[str, Any],
    issues_by_num: dict[int, dict[str, Any]],
    visited: set[int] | None = None,
) -> str:
    """Resolve a project repo issue into a public status enum.

    Follows <!-- duplicate-of: #<num> --> recursively with cycle protection.
    """
    state = (issue.get("state") or "").lower()
    if state == "open":
        return "open"

    labels = _label_names(issue)
    state_reason = (issue.get("state_reason") or "").lower()

    if "duplicate" in labels:
        _, _, parent_num = parse_markers(issue.get("body"))
        if parent_num is not None and parent_num in issues_by_num:
            seen = set(visited) if visited is not None else set()
            num = issue.get("number")
            if isinstance(num, int):
                seen.add(num)
            if parent_num in seen:
                return "duplicate"
            parent_status = resolve_project_issue_status(
                issues_by_num[parent_num], issues_by_num, seen
            )
            if parent_status in ("open", "resolved"):
                return parent_status
        return "duplicate"

    if state_reason == "completed":
        return "resolved"

    if state_reason in ("not_planned", "wontfix") or "wontfix" in labels:
        return "dismissed"

    return "dismissed"


def resolve_quarantine_issue_status(issue: dict[str, Any]) -> str | None:
    """Map a quarantined issue's labels to a flagged_* status enum."""
    labels = _label_names(issue)
    for label, status in FLAGGED_LABEL_MAP.items():
        if label in labels:
            return status
    return None


def build_status_items(
    project_issues: dict[str, list[dict[str, Any]]],
    quarantine_issues: list[dict[str, Any]],
    slug_to_repo: dict[str, str],
) -> dict[str, dict[str, str]]:
    """Compute {slug: {submissionId: status}} with project precedence."""
    # Pre-index non-PR issues by number for each repo.
    repo_by_num: dict[str, dict[int, dict[str, Any]]] = {}
    for repo, issues in project_issues.items():
        by_num: dict[int, dict[str, Any]] = {}
        for issue in issues:
            if "pull_request" in issue:
                continue
            num = issue.get("number")
            if isinstance(num, int):
                by_num[num] = issue
        repo_by_num[repo] = by_num

    # 1. Start with quarantined items grouped by target-app slug.
    items_by_slug: dict[str, dict[str, str]] = {slug: {} for slug in slug_to_repo}
    for issue in quarantine_issues:
        if "pull_request" in issue:
            continue
        feedback_id, target_app, _ = parse_markers(issue.get("body"))
        if not feedback_id or not target_app or target_app not in items_by_slug:
            continue
        q_status = resolve_quarantine_issue_status(issue)
        if q_status:
            items_by_slug[target_app][feedback_id] = q_status

    # 2. Overlay project repo items (project status ALWAYS wins over quarantine).
    for slug, repo in slug_to_repo.items():
        issues = project_issues.get(repo, [])
        by_num = repo_by_num.get(repo, {})
        for issue in issues:
            if "pull_request" in issue:
                continue
            feedback_id, target_app, _ = parse_markers(issue.get("body"))
            if not feedback_id:
                continue
            # If the issue explicitly specifies target-app, scope to that slug.
            if target_app and target_app != slug:
                continue
            status = resolve_project_issue_status(issue, by_num)
            items_by_slug[slug][feedback_id] = status

    # Sort deterministically.
    return {
        slug: dict(sorted(items.items(), key=lambda kv: kv[0]))
        for slug, items in sorted(items_by_slug.items(), key=lambda kv: kv[0])
    }


def _next_link(link_header: str | None) -> str | None:
    if not link_header:
        return None
    for part in link_header.split(","):
        segs = [s.strip() for s in part.split(";")]
        if len(segs) >= 2 and segs[1] == 'rel="next"':
            url = segs[0]
            if url.startswith("<") and url.endswith(">"):
                return url[1:-1]
    return None


def fetch_labeled_issues(
    repo: str,
    label: str,
    token: str | None,
    timeout: float = 20.0,
) -> list[dict[str, Any]]:
    """Fetch all issues (state=all, paginated) with the given label."""
    params = urllib.parse.urlencode(
        {"state": "all", "labels": label, "per_page": 100}
    )
    url: str | None = f"https://api.github.com/repos/{repo}/issues?{params}"
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "prophetzopu-feedback-status-index",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"

    results: list[dict[str, Any]] = []
    while url:
        req = urllib.request.Request(url, headers=headers, method="GET")
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
            if isinstance(payload, list):
                results.extend(payload)
            url = _next_link(resp.headers.get("Link"))
    return results


def load_slug_to_repo(projects_json: Path) -> dict[str, str]:
    data = json.loads(projects_json.read_text(encoding="utf-8"))
    mapping: dict[str, str] = {}
    for entry in data.get("projects") or []:
        slug = entry.get("slug")
        repo = entry.get("repo")
        if isinstance(slug, str) and slug and isinstance(repo, str) and repo:
            mapping[slug] = repo
    return mapping


def write_project_status_files(
    items_by_slug: dict[str, dict[str, str]],
    out_dir: Path,
    failed_slugs: set[str],
    now_iso: str,
    dry_run: bool = False,
) -> list[Path]:
    """Write deterministic JSON files, preserving previous files on failure or no-op."""
    changed: list[Path] = []
    if not dry_run:
        out_dir.mkdir(parents=True, exist_ok=True)

    for slug, items in sorted(items_by_slug.items()):
        out_path = out_dir / f"{slug}.json"
        if slug in failed_slugs:
            print(f"[preserve] {slug}: fetch failed, keeping existing {out_path}", file=sys.stderr)
            continue

        # Preserve existing updatedAt if items have not changed.
        if out_path.exists():
            try:
                existing = json.loads(out_path.read_text(encoding="utf-8"))
                if existing.get("items") == items:
                    continue
            except (json.JSONDecodeError, OSError):
                pass

        doc = {"updatedAt": now_iso, "items": items}
        rendered = json.dumps(doc, indent=2, sort_keys=True) + "\n"
        changed.append(out_path)
        if dry_run:
            print(f"[dry-run] would write {out_path} ({len(items)} items)")
        else:
            out_path.write_text(rendered, encoding="utf-8", newline="\n")
            print(f"[wrote] {out_path} ({len(items)} items)")

    return changed


def run(
    projects_json: Path,
    out_dir: Path,
    quarantine_repo: str | None,
    token: str | None,
    dry_run: bool = False,
    now_iso: str | None = None,
    fetcher: Callable[[str, str, str | None], list[dict[str, Any]]] = fetch_labeled_issues,
) -> list[Path]:
    slug_to_repo = load_slug_to_repo(projects_json)
    timestamp = now_iso or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    project_issues: dict[str, list[dict[str, Any]]] = {}
    failed_repos: set[str] = set()
    for repo in sorted(set(slug_to_repo.values())):
        try:
            project_issues[repo] = fetcher(repo, "feedback", token)
        except Exception as exc:  # noqa: BLE001
            failed_repos.add(repo)
            print(f"[warn] failed to fetch feedback issues for {repo}: {exc}", file=sys.stderr)

    quarantine_issues: list[dict[str, Any]] = []
    quarantine_failed = False
    if quarantine_repo:
        try:
            quarantine_issues = fetcher(quarantine_repo, "quarantined", token)
        except Exception as exc:  # noqa: BLE001
            quarantine_failed = True
            print(f"[warn] failed to fetch quarantine issues for {quarantine_repo}: {exc}", file=sys.stderr)

    items_by_slug = build_status_items(project_issues, quarantine_issues, slug_to_repo)
    failed_slugs = {
        slug for slug, repo in slug_to_repo.items() if repo in failed_repos
    }
    if quarantine_failed:
        # Preserve existing files when quarantine cannot be fetched to avoid
        # transiently hiding flagged_* statuses.
        failed_slugs.update(slug_to_repo.keys())

    return write_project_status_files(
        items_by_slug, out_dir, failed_slugs, timestamp, dry_run=dry_run
    )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Build public feedback status JSON index.")
    parser.add_argument("--projects-json", type=Path, default=Path("projects.json"))
    parser.add_argument("--out-dir", type=Path, default=Path("public/feedback-status"))
    parser.add_argument(
        "--quarantine-repo",
        default=os.environ.get("QUARANTINE_REPO", "prophet-zopu/feedback-quarantine"),
    )
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--now", default=None, help="Override updatedAt ISO timestamp (UTC).")
    args = parser.parse_args(argv)

    token = os.environ.get("FEEDBACK_INDEX_TOKEN") or os.environ.get("GITHUB_TOKEN") or None
    run(
        projects_json=args.projects_json,
        out_dir=args.out_dir,
        quarantine_repo=args.quarantine_repo or None,
        token=token,
        dry_run=args.dry_run,
        now_iso=args.now,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
