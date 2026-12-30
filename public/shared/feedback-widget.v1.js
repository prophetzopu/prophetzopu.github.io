/**
 * Drop-in cross-project feedback Web Component (<feedback-widget>).
 *
 * Attributes:
 *   app               (required) Registered app slug in app-registry.json
 *   version           (optional) App version string (default: "1.0.0", max 32 chars)
 *   data-app-version  (optional) Same as version; takes precedence when both are set (max 32 chars)
 *   data-build-sha    (optional) Rolling build ID / git commit SHA (7-40 hex chars)
 *   (fallback)        window.__APP_BUILD__ (string SHA or { version/appVersion, sha/buildSha })
 *   firebase-config   (optional) JSON override for Firebase web config (defaults to cross-project-feedback)
 *   recaptcha-key     (optional) reCAPTCHA Enterprise site key for Firebase App Check
 *   position          (optional) "bottom-right" | "bottom-left" (default: "bottom-right")
 *   allow-screenshots      (optional) "true" | "false" (default: "true"). Hides canvas snapshot when "false".
 *   data-allow-screenshots (optional) Same as allow-screenshots; takes precedence when both are set.
 *   status-url        (optional) Status index JSON URL (default: https://prophetzopu.github.io/feedback-status/<slug>.json)
 *
 * Optional JS properties:
 *   el.getDebugState = () => ({ ... }); // max 50 keys
 *   el.allowScreenshots = true;         // boolean override for allow-screenshots
 *
 * WebGL snapshot note:
 *   Canvas snapshots use canvas.toBlob() on a downscaled offscreen copy (<= 1280px,
 *   target <= 500 KB, WebP with JPEG fallback). For WebGL canvases created with the
 *   default preserveDrawingBuffer: false, the drawing buffer is cleared after each
 *   composited frame, so snapshots taken outside the render tick may appear blank.
 *   If a blank canvas is detected, the widget shows a non-blocking warning. Apps that
 *   want reliable on-demand snapshots should enable preserveDrawingBuffer: true (with
 *   careful perf testing on mobile) or expose a custom preview capture.
 */

const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyAwCdzcT6A_SnR-IlIcnqWMgxs3BgtGAhs",
  authDomain: "cross-project-feedback.firebaseapp.com",
  projectId: "cross-project-feedback",
  storageBucket: "cross-project-feedback.firebasestorage.app",
  messagingSenderId: "150083373050",
  appId: "1:150083373050:web:bfb0ddaf063db732abc643",
  measurementId: "G-1VZW9ZWLVB",
};

const MAX_RAW_TEXT = 1000;
const MAX_CONSOLE_ERRORS = 10;
const MAX_DEBUG_KEYS = 50;
const MAX_WEBGL_RENDERER_LEN = 120;
const BUILD_SHA_RE = /^[0-9a-fA-F]{7,40}$/;
const MAX_SNAPSHOT_EDGE = 1280;
const MAX_SNAPSHOT_BYTES = 500 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const SNAPSHOT_QUALITIES = [0.7, 0.5, 0.35];
const DRAG_THRESHOLD_PX = 5;
const VIEWPORT_MARGIN_PX = 8;
const STORAGE_KEY_PREFIX = "feedback-widget:";
const REMEMBER_NAME_KEY = "feedback-widget:remember-name";
const SAVED_NAME_KEY = "feedback-widget:author-name";
const HISTORY_KEY_PREFIX = "feedback_widget_history_v1:";
const STATUS_POLL_KEY_PREFIX = "feedback_widget_status_poll_v1:";
const DEFAULT_STATUS_URL_BASE = "https://prophetzopu.github.io/feedback-status/";
const MAX_HISTORY_ENTRIES = 50;
const STATUS_POLL_INTERVAL_MS = 60 * 60 * 1000; // 1 hour
const NOTIFICATION_STATUSES = new Set([
  "resolved",
  "needs_info",
  "flagged_injection",
  "flagged_harassment",
  "flagged_spam",
]);
const FINAL_STATUSES = new Set([
  "resolved",
  "dismissed",
  "duplicate",
  "flagged_injection",
  "flagged_harassment",
  "flagged_spam",
]);
const DISPUTABLE_STATUSES = new Set([
  "resolved",
  "needs_info",
  "duplicate",
  "dismissed",
  "truncated",
  "flagged_injection",
  "flagged_harassment",
  "flagged_spam",
]);
const REF_ID_LEN = 8;

function getStatusMessage(status) {
  switch (status) {
    case "needs_info":
      return "More details requested — please add more info to help us investigate.";
    case "resolved":
      return "Fixed";
    case "duplicate":
      return "Marked as duplicate (linked to original issue)";
    case "flagged_injection":
      return "This submission was flagged as prompt injection by our auto-mod classifier.";
    case "flagged_harassment":
      return "This submission was flagged as harassment by our auto-mod classifier.";
    case "flagged_spam":
      return "This submission was flagged as spam by our auto-mod classifier.";
    case "dismissed":
      return "Dismissed";
    case "truncated":
      return "This report was truncated during processing. Please resubmit it.";
    case "open":
      return "Open";
    default:
      return "Submitted";
  }
}

function getStatusPillLabel(status) {
  if (status === "needs_info") return "Needs Info";
  if (status === "resolved") return "Fixed";
  if (status === "duplicate") return "Duplicate";
  if (status === "dismissed") return "Dismissed";
  if (status === "truncated") return "Truncated";
  if (status === "open") return "Open";
  if (status && status.startsWith("flagged_")) return "Flagged";
  if (status === "mixed") return "Mixed";
  return "Submitted";
}

function getPartKey(part) {
  const idx = Number(part && part.partIndex) || 1;
  const total = Number(part && part.partTotal) || 1;
  return `${idx}/${total}`;
}

function normalizeStatusPart(raw, fallbackIdx, fallbackTotal) {
  if (!raw) return null;
  if (typeof raw === "string") {
    return {
      partIndex: fallbackIdx,
      partTotal: fallbackTotal,
      status: raw,
    };
  }
  if (typeof raw === "object" && typeof raw.status === "string") {
    const out = {
      partIndex: Number.isInteger(raw.partIndex) && raw.partIndex >= 1 ? raw.partIndex : fallbackIdx,
      partTotal: Number.isInteger(raw.partTotal) && raw.partTotal >= 1 ? raw.partTotal : fallbackTotal,
      status: raw.status,
    };
    if (typeof raw.issueNumber === "number" && Number.isFinite(raw.issueNumber)) {
      out.issueNumber = raw.issueNumber;
    }
    if (typeof raw.issueUrl === "string" && raw.issueUrl.trim()) {
      out.issueUrl = raw.issueUrl.trim();
    }
    if (typeof raw.summary === "string" && raw.summary.trim()) {
      out.summary = raw.summary.trim();
    }
    return out;
  }
  return null;
}

function extractPartsForEntry(entryId, statusMap) {
  if (!entryId || !statusMap || typeof statusMap !== "object") return null;
  const direct = statusMap[entryId];
  if (direct && typeof direct === "object" && Array.isArray(direct.parts) && direct.parts.length > 0) {
    const total = direct.parts.length;
    const parts = direct.parts
      .map((p, i) => normalizeStatusPart(p, i + 1, total))
      .filter(Boolean)
      .sort((a, b) => a.partIndex - b.partIndex);
    if (parts.length > 0) {
      return { parts };
    }
  }

  // Also accept flat keys like "<submissionId>#1/3" or "<submissionId>:part:1/3".
  const prefixHash = `${entryId}#`;
  const prefixPart = `${entryId}:part:`;
  const keyedParts = [];
  for (const key of Object.keys(statusMap)) {
    let suffix = null;
    if (key.startsWith(prefixHash)) suffix = key.slice(prefixHash.length);
    else if (key.startsWith(prefixPart)) suffix = key.slice(prefixPart.length);
    if (!suffix) continue;
    const m = /^(\d+)\/(\d+)$/.exec(suffix.trim());
    if (!m) continue;
    const norm = normalizeStatusPart(statusMap[key], Number(m[1]), Number(m[2]));
    if (norm) keyedParts.push(norm);
  }
  if (keyedParts.length > 0) {
    keyedParts.sort((a, b) => a.partIndex - b.partIndex);
    return { parts: keyedParts };
  }

  if (!direct) return null;
  const nextStatus =
    typeof direct === "string"
      ? direct
      : typeof direct === "object" && typeof direct.status === "string"
        ? direct.status
        : null;
  if (!nextStatus) return null;
  return { status: nextStatus };
}

function summarizeParts(parts) {
  const total = parts.length;
  let resolved = 0;
  let flagged = 0;
  let open = 0;
  let dup = 0;
  let dismissed = 0;
  for (const p of parts) {
    const s = p.status || "submitted";
    if (s === "resolved") resolved += 1;
    else if (s.startsWith("flagged_")) flagged += 1;
    else if (s === "duplicate") dup += 1;
    else if (s === "dismissed") dismissed += 1;
    else open += 1;
  }
  if (resolved === total) {
    return { status: "resolved", pillLabel: `${total}/${total} Fixed`, summary: `All ${total} parts resolved` };
  }
  if (flagged === total) {
    return { status: parts[0].status, pillLabel: `${total}/${total} Flagged`, summary: `All ${total} parts flagged` };
  }
  if (resolved > 0) {
    return { status: "mixed", pillLabel: `${resolved}/${total} Fixed`, summary: `${resolved} of ${total} resolved` };
  }
  if (flagged > 0) {
    return { status: "mixed", pillLabel: `${flagged}/${total} Flagged`, summary: `${flagged} of ${total} flagged` };
  }
  if (dup === total) {
    return { status: "duplicate", pillLabel: `${total}/${total} Duplicate`, summary: `All ${total} parts duplicate` };
  }
  if (dismissed === total) {
    return { status: "dismissed", pillLabel: `${total}/${total} Dismissed`, summary: `All ${total} parts dismissed` };
  }
  return { status: "open", pillLabel: `${open}/${total} Open`, summary: `${open} of ${total} open` };
}

function getDisputeConfig(status) {
  if (status === "needs_info") {
    return { label: "Add more info", disputeType: "more_info" };
  }
  if (status === "resolved") {
    return { label: "Still broken?", disputeType: "not_fixed" };
  }
  if (status === "duplicate") {
    return { label: "Not a duplicate", disputeType: "not_duplicate" };
  }
  if (status && status.startsWith("flagged_")) {
    return { label: "Request review", disputeType: "false_flag" };
  }
  if (status === "dismissed") {
    return { label: "Reconsider", disputeType: "reconsider" };
  }
  if (status === "truncated") {
    return { label: "Resubmit", disputeType: "reconsider" };
  }
  return null;
}

function formatShortDate(iso) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return "";
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeCropRect(x0, y0, x1, y1, width, height, minSize = 16) {
  const maxW = Math.max(0, Math.round(Number(width) || 0));
  const maxH = Math.max(0, Math.round(Number(height) || 0));
  if (maxW < minSize || maxH < minSize) return null;
  const clampX = (v) => Math.max(0, Math.min(maxW, Math.round(Number(v) || 0)));
  const clampY = (v) => Math.max(0, Math.min(maxH, Math.round(Number(v) || 0)));
  const ax = clampX(x0);
  const bx = clampX(x1);
  const ay = clampY(y0);
  const by = clampY(y1);
  const x = Math.min(ax, bx);
  const y = Math.min(ay, by);
  const w = Math.abs(bx - ax);
  const h = Math.abs(by - ay);
  if (w < minSize || h < minSize) return null;
  return { x, y, width: w, height: h };
}

function formatDictatedSegment(raw, { capitalizeStart = false, ensureTerminalPeriod = false } = {}) {
  let text = String(raw ?? "");
  if (!text.trim()) return "";

  text = text
    .replace(/\bnew paragraph\b/gi, "\n\n")
    .replace(/\bnew line\b/gi, "\n")
    .replace(/\bquestion mark\b/gi, "?")
    .replace(/\bexclamation (?:mark|point)\b/gi, "!")
    .replace(/\bsemicolon\b/gi, ";")
    .replace(/\bcolon\b/gi, ":")
    .replace(/\bcomma\b/gi, ",")
    .replace(/\b(?:period|full stop)\b/gi, ".");

  // Remove stray spaces before punctuation and normalize spacing around punctuation.
  text = text
    .replace(/[ \t]+([.,!?;:])/g, "$1")
    .replace(/([.,!?;:])(?=[A-Za-z0-9])/g, "$1 ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();

  if (!text) return "";

  // Capitalize first letter after sentence-ending punctuation or newline.
  text = text.replace(/([.!?]\s+|\n)([a-z])/g, (_m, prefix, ch) => `${prefix}${ch.toUpperCase()}`);
  if (capitalizeStart) {
    text = text.replace(/^([a-z])/, (ch) => ch.toUpperCase());
  }

  if (ensureTerminalPeriod && !/[.!?;:\n…'")\]]$/.test(text)) {
    text += ".";
  }
  return text;
}

class FeedbackWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._consoleErrors = [];
    this._webglContextLost = false;
    this._isOpen = false;
    this._isExpanded = false;
    this._isHidden = false;
    this._isSubmitting = false;
    this._lastRefId = "";
    this._copyResetTimer = null;
    this._getDebugState = null;
    this._allowScreenshots = null;
    this._screenshot = null;
    this._screenshotCanvas = null;
    this._screenshotPreviewUrl = null;
    this._annotatorOpen = false;
    this._annotatorTool = "highlight";
    this._annotatorOriginalCanvas = null;
    this._annotatorWorkCanvas = null;
    this._annotatorUndoStack = [];
    this._annotatorCropRect = null;
    this._annotatorDrag = null;
    this._db = null;
    this._firestoreMod = null;
    this._dragState = null;
    this._suppressNextFabClick = false;
    this._customPos = null;
    this._rememberName = false;
    this._savedAuthorName = "";
    this._activeTab = "new";
    this._expandedDisputeId = null;
    this._history = [];
    this._isRefreshingStatus = false;
    this._recognition = null;
    this._isListening = false;
    this._voiceBaseText = "";
    this._voiceFinalText = "";
    this._voiceInterimText = "";
    this._onResize = () => this._clampToViewport();
    this._initConsoleCapture();
    this._initWebGLContextListener();
  }

  set getDebugState(fn) {
    this._getDebugState = typeof fn === "function" ? fn : null;
  }

  get getDebugState() {
    return this._getDebugState;
  }

  set allowScreenshots(value) {
    this._allowScreenshots = typeof value === "boolean" ? value : null;
    this._updateSnapshotVisibility();
  }

  get allowScreenshots() {
    return this._allowsScreenshots();
  }

  _allowsScreenshots() {
    if (typeof this._allowScreenshots === "boolean") {
      return this._allowScreenshots;
    }
    const attr = this.hasAttribute("data-allow-screenshots")
      ? this.getAttribute("data-allow-screenshots")
      : this.getAttribute("allow-screenshots");
    if (attr === null) return true;
    const normalized = attr.trim().toLowerCase();
    return normalized !== "false" && normalized !== "0";
  }

  connectedCallback() {
    this._loadPreferences();
    this._loadHistory();
    this._render();
    this._applyRememberedName();
    this._applyHiddenState();
    this._applyCustomPosition();
    this._bindEvents();
    this._updateBadge();
    this._renderHistory();
    window.addEventListener("resize", this._onResize);
    this._pollStatusIfNeeded(false);
  }

  disconnectedCallback() {
    this._stopVoiceInput();
    window.removeEventListener("resize", this._onResize);
  }

  show() {
    this._isHidden = false;
    this._savePreference("hidden", false);
    this._applyHiddenState();
  }

  hide() {
    this._toggle(false);
    this._isHidden = true;
    this._savePreference("hidden", true);
    this._applyHiddenState();
    this._showToast("Feedback button hidden. Tap the edge tab to restore.");
  }

  _storageKey(suffix) {
    const app = (this.getAttribute("app") || "default").trim();
    return `${STORAGE_KEY_PREFIX}${app}:${suffix}`;
  }

  _getAppSlug() {
    return (this.getAttribute("app") || "default").trim();
  }

  _historyStorageKey() {
    return `${HISTORY_KEY_PREFIX}${this._getAppSlug()}`;
  }

  _statusPollStorageKey() {
    return `${STATUS_POLL_KEY_PREFIX}${this._getAppSlug()}`;
  }

  _getStatusUrl() {
    const attr = this.getAttribute("status-url");
    if (attr && attr.trim()) return attr.trim();
    return `${DEFAULT_STATUS_URL_BASE}${encodeURIComponent(this._getAppSlug())}.json`;
  }

  _loadHistory() {
    try {
      const raw = localStorage.getItem(this._historyStorageKey());
      if (!raw) {
        this._history = [];
        return;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this._history = parsed.slice(0, MAX_HISTORY_ENTRIES);
      } else {
        this._history = [];
      }
    } catch {
      this._history = [];
    }
  }

  _saveHistory() {
    try {
      const capped = this._history.slice(0, MAX_HISTORY_ENTRIES);
      this._history = capped;
      localStorage.setItem(this._historyStorageKey(), JSON.stringify(capped));
    } catch {
      // Ignore missing or full localStorage gracefully.
    }
  }

  _addHistoryEntry(entry) {
    const normalized = {
      id: String(entry.id || ""),
      submittedAt: entry.submittedAt || new Date().toISOString(),
      text: String(entry.text || ""),
      category: entry.category ? String(entry.category) : "",
      hasScreenshot: Boolean(entry.hasScreenshot),
      status: entry.status || "submitted",
      disputed: Boolean(entry.disputed),
      seenNotification: Boolean(entry.seenNotification),
    };
    if (entry.parentSubmissionId) {
      normalized.parentSubmissionId = String(entry.parentSubmissionId);
    }
    if (entry.disputeType) {
      normalized.disputeType = String(entry.disputeType);
    }
    if (entry.previousStatus) {
      normalized.previousStatus = String(entry.previousStatus);
    }
    this._history = [normalized, ...this._history].slice(0, MAX_HISTORY_ENTRIES);
    this._saveHistory();
    this._updateBadge();
    this._renderHistory();
  }

  _getUnreadNotificationCount() {
    return this._history.reduce((acc, entry) => {
      if (Array.isArray(entry.parts) && entry.parts.length > 1) {
        const hasUnreadPart = entry.parts.some(
          (p) => NOTIFICATION_STATUSES.has(p.status) && p.seenNotification === false
        );
        return acc + (hasUnreadPart ? 1 : 0);
      }
      return (
        acc + (NOTIFICATION_STATUSES.has(entry.status) && entry.seenNotification === false ? 1 : 0)
      );
    }, 0);
  }

  _updateBadge() {
    const badge = this.shadowRoot && this.shadowRoot.querySelector(".fab-badge");
    const tabBtn = this.shadowRoot && this.shadowRoot.querySelector("#tabHistory");
    const unread = this._getUnreadNotificationCount();
    if (badge) {
      badge.textContent = unread > 9 ? "9+" : String(unread);
      badge.classList.toggle("visible", unread > 0);
    }
    if (tabBtn) {
      tabBtn.textContent = `History (${this._history.length})`;
    }
  }

  _markNotificationsSeen() {
    let changed = false;
    for (const entry of this._history) {
      if (Array.isArray(entry.parts) && entry.parts.length > 0) {
        for (const p of entry.parts) {
          if (NOTIFICATION_STATUSES.has(p.status) && p.seenNotification === false) {
            p.seenNotification = true;
            changed = true;
          }
        }
      }
      if (NOTIFICATION_STATUSES.has(entry.status) && entry.seenNotification === false) {
        entry.seenNotification = true;
        changed = true;
      }
    }
    if (changed) {
      this._saveHistory();
    }
    this._updateBadge();
  }

  _hasUnfinalizedEntries() {
    return this._history.some((entry) => {
      if (Array.isArray(entry.parts) && entry.parts.length > 1) {
        return entry.parts.some((p) => !FINAL_STATUSES.has(p.status) || p.seenNotification === false);
      }
      return !FINAL_STATUSES.has(entry.status) || !entry.seenNotification;
    });
  }

  _extractStatusMap(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) return {};
    if (data.items && typeof data.items === "object" && !Array.isArray(data.items)) {
      return data.items;
    }
    if (data.statuses && typeof data.statuses === "object" && !Array.isArray(data.statuses)) {
      return data.statuses;
    }
    return data;
  }

  async _pollStatusIfNeeded(force) {
    if (!this._history.length) return;
    if (!force && !this._hasUnfinalizedEntries()) return;
    if (typeof fetch !== "function") return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;

    const now = Date.now();
    if (!force) {
      try {
        const lastRaw = localStorage.getItem(this._statusPollStorageKey());
        const last = Number(lastRaw);
        if (Number.isFinite(last) && last > 0 && now - last < STATUS_POLL_INTERVAL_MS) {
          return;
        }
      } catch {
        // Ignore storage errors.
      }
    }

    try {
      localStorage.setItem(this._statusPollStorageKey(), String(now));
    } catch {
      // Ignore storage errors.
    }

    this._isRefreshingStatus = true;
    this._renderHistory();
    try {
      const res = await fetch(this._getStatusUrl(), { cache: "no-store" });
      if (!res || !res.ok) return;
      const data = await res.json();
      const map = this._extractStatusMap(data);
      let changed = false;
      for (const entry of this._history) {
        if (!entry.id) continue;
        const resolved = extractPartsForEntry(entry.id, map);
        if (!resolved) continue;
        if (Array.isArray(resolved.parts) && resolved.parts.length > 1) {
          const prevParts = Array.isArray(entry.parts) ? entry.parts : [];
          const prevByKey = new Map(prevParts.map((p) => [getPartKey(p), p]));
          let entryChanged = prevParts.length !== resolved.parts.length;
          const merged = resolved.parts.map((part) => {
            const pk = getPartKey(part);
            const prev = prevByKey.get(pk);
            const sameStatus = prev && prev.status === part.status;
            const seenNotification = sameStatus
              ? prev.seenNotification !== false
              : !NOTIFICATION_STATUSES.has(part.status);
            if (!sameStatus) entryChanged = true;
            return {
              ...part,
              disputed: Boolean(prev && prev.disputed),
              seenNotification,
            };
          });
          if (entryChanged) {
            entry.parts = merged;
            const agg = summarizeParts(merged);
            entry.status = agg.status;
            entry.seenNotification = !merged.some(
              (p) => NOTIFICATION_STATUSES.has(p.status) && p.seenNotification === false
            );
            changed = true;
          }
          continue;
        }
        const nextStatus =
          resolved.parts && resolved.parts.length === 1
            ? resolved.parts[0].status
            : resolved.status;
        if (!nextStatus || nextStatus === entry.status) continue;
        entry.status = nextStatus;
        if (NOTIFICATION_STATUSES.has(nextStatus)) {
          entry.seenNotification = false;
        }
        changed = true;
      }
      if (changed) {
        this._saveHistory();
        this._updateBadge();
      }
    } catch {
      // Fail silently when offline, 404, or invalid JSON.
    } finally {
      this._isRefreshingStatus = false;
      this._renderHistory();
    }
  }

  _loadPreferences() {
    try {
      this._isHidden = localStorage.getItem(this._storageKey("hidden")) === "1";
      const rawPos = localStorage.getItem(this._storageKey("pos"));
      if (rawPos) {
        const parsed = JSON.parse(rawPos);
        if (parsed && Number.isFinite(parsed.left) && Number.isFinite(parsed.top)) {
          this._customPos = { left: parsed.left, top: parsed.top };
        }
      }
      this._rememberName = localStorage.getItem(REMEMBER_NAME_KEY) === "1";
      this._savedAuthorName = this._rememberName
        ? String(localStorage.getItem(SAVED_NAME_KEY) || "").slice(0, 32)
        : "";
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }

  _saveRememberedName(remember, nameValue) {
    this._rememberName = Boolean(remember);
    const cleaned = String(nameValue ?? "").trim().slice(0, 32);
    this._savedAuthorName = this._rememberName ? cleaned : "";
    try {
      if (this._rememberName) {
        localStorage.setItem(REMEMBER_NAME_KEY, "1");
        if (cleaned) localStorage.setItem(SAVED_NAME_KEY, cleaned);
        else localStorage.removeItem(SAVED_NAME_KEY);
      } else {
        localStorage.removeItem(REMEMBER_NAME_KEY);
        localStorage.removeItem(SAVED_NAME_KEY);
      }
    } catch {
      // Ignore storage errors.
    }
  }

  _applyRememberedName() {
    const rememberEl = this.shadowRoot && this.shadowRoot.querySelector("#rememberName");
    const authorEl = this.shadowRoot && this.shadowRoot.querySelector("#authorHint");
    if (rememberEl) {
      rememberEl.checked = Boolean(this._rememberName);
    }
    if (authorEl && this._rememberName && this._savedAuthorName) {
      authorEl.value = this._savedAuthorName;
    }
  }

  _savePreference(suffix, value) {
    try {
      const key = this._storageKey(suffix);
      if (suffix === "hidden") {
        if (value) localStorage.setItem(key, "1");
        else localStorage.removeItem(key);
      } else if (suffix === "pos") {
        if (value) localStorage.setItem(key, JSON.stringify(value));
        else localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors.
    }
  }

  _applyHiddenState() {
    const fab = this.shadowRoot && this.shadowRoot.querySelector(".fab");
    const restoreTab = this.shadowRoot && this.shadowRoot.querySelector(".restore-tab");
    if (fab) {
      fab.style.display = this._isHidden ? "none" : "";
    }
    if (restoreTab) {
      restoreTab.classList.toggle("visible", this._isHidden);
      this._positionRestoreTab();
    }
  }

  _positionRestoreTab() {
    const restoreTab = this.shadowRoot && this.shadowRoot.querySelector(".restore-tab");
    if (!restoreTab) return;
    const pos = this.getAttribute("position") || "bottom-right";
    if (this._customPos && Number.isFinite(this._customPos.left) && Number.isFinite(this._customPos.top)) {
      const vw = Number(window.innerWidth) || 0;
      const vh = Number(window.innerHeight) || 0;
      const fab = this.shadowRoot && this.shadowRoot.querySelector(".fab");
      const fabWidth = (fab && fab.offsetWidth) || 96;
      const height = restoreTab.offsetHeight || 44;
      const maxTop = vh > 0 ? Math.max(VIEWPORT_MARGIN_PX, vh - height - VIEWPORT_MARGIN_PX) : this._customPos.top;
      const top = Math.min(Math.max(VIEWPORT_MARGIN_PX, this._customPos.top), maxTop);
      const centerX = this._customPos.left + fabWidth / 2;
      const onLeft = vw > 0 ? centerX < vw / 2 : pos === "bottom-left";
      restoreTab.classList.toggle("left", onLeft);
      restoreTab.classList.toggle("right", !onLeft);
      restoreTab.innerHTML = onLeft ? "&rsaquo;" : "&lsaquo;";
      restoreTab.style.left = onLeft ? "0px" : "auto";
      restoreTab.style.right = onLeft ? "auto" : "0px";
      restoreTab.style.top = `${top}px`;
      restoreTab.style.bottom = "auto";
      restoreTab.style.transform = "none";
    } else {
      const onLeft = pos === "bottom-left";
      restoreTab.classList.toggle("left", onLeft);
      restoreTab.classList.toggle("right", !onLeft);
      restoreTab.innerHTML = onLeft ? "&rsaquo;" : "&lsaquo;";
      restoreTab.style.left = "";
      restoreTab.style.top = "";
      restoreTab.style.right = "";
      restoreTab.style.bottom = "";
      restoreTab.style.transform = "";
    }
  }

  _positionPanel() {
    const panel = this.shadowRoot && this.shadowRoot.querySelector(".panel");
    if (!panel) return;
    if (this._isExpanded || !this._customPos || !Number.isFinite(this._customPos.left) || !Number.isFinite(this._customPos.top)) {
      panel.style.left = "";
      panel.style.top = "";
      panel.style.right = "";
      panel.style.bottom = "";
      return;
    }
    const vw = Number(window.innerWidth) || 0;
    const vh = Number(window.innerHeight) || 0;
    const panelW = panel.offsetWidth || Math.min(360, Math.max(240, vw - 24));
    const panelH = panel.offsetHeight || Math.min(480, Math.max(240, vh - 100));
    const maxLeft = vw > 0 ? Math.max(VIEWPORT_MARGIN_PX, vw - panelW - VIEWPORT_MARGIN_PX) : this._customPos.left;
    const maxTop = vh > 0 ? Math.max(VIEWPORT_MARGIN_PX, vh - panelH - VIEWPORT_MARGIN_PX) : this._customPos.top;
    const left = Math.min(Math.max(VIEWPORT_MARGIN_PX, this._customPos.left), maxLeft);
    const top = Math.min(Math.max(VIEWPORT_MARGIN_PX, this._customPos.top), maxTop);
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    panel.style.right = "auto";
    panel.style.bottom = "auto";
  }

  _applyCustomPosition() {
    if (!this._customPos) return;
    this.style.left = `${this._customPos.left}px`;
    this.style.top = `${this._customPos.top}px`;
    this.style.right = "auto";
    this.style.bottom = "auto";
    this._clampToViewport();
  }

  _clampToViewport() {
    if (!this._customPos) return;
    const fab = this.shadowRoot && this.shadowRoot.querySelector(".fab");
    const width = (fab && fab.offsetWidth) || 96;
    const height = (fab && fab.offsetHeight) || 44;
    const maxLeft = Math.max(VIEWPORT_MARGIN_PX, window.innerWidth - width - VIEWPORT_MARGIN_PX);
    const maxTop = Math.max(VIEWPORT_MARGIN_PX, window.innerHeight - height - VIEWPORT_MARGIN_PX);
    const left = Math.min(Math.max(VIEWPORT_MARGIN_PX, this._customPos.left), maxLeft);
    const top = Math.min(Math.max(VIEWPORT_MARGIN_PX, this._customPos.top), maxTop);
    this._customPos = { left, top };
    this.style.left = `${left}px`;
    this.style.top = `${top}px`;
    this.style.right = "auto";
    this.style.bottom = "auto";
    this._positionRestoreTab();
    if (this._isOpen) {
      this._positionPanel();
    }
  }

  _initConsoleCapture() {
    const pushError = (msg) => {
      const text = String(msg ?? "").slice(0, 240);
      if (!text) return;
      this._consoleErrors.push(text);
      if (this._consoleErrors.length > MAX_CONSOLE_ERRORS) {
        this._consoleErrors.shift();
      }
    };
    window.addEventListener("error", (e) => {
      pushError(e.message || (e.error && e.error.message) || "Unhandled error");
    });
    window.addEventListener("unhandledrejection", (e) => {
      pushError(e.reason && e.reason.message ? e.reason.message : e.reason);
    });
  }

  _initWebGLContextListener() {
    const onLost = () => {
      this._webglContextLost = true;
    };
    const attach = (canvas) => {
      if (canvas && !canvas.__fbWebglWatched) {
        canvas.__fbWebglWatched = true;
        canvas.addEventListener("webglcontextlost", onLost);
      }
    };
    try {
      document.addEventListener("webglcontextlost", onLost, true);
      if (typeof document.querySelectorAll === "function") {
        document.querySelectorAll("canvas").forEach(attach);
      }
    } catch {
      // Best-effort listener; ignore in restricted environments.
    }
  }

  _getWebGLRenderer() {
    try {
      const canvases = document.querySelectorAll("canvas");
      for (const canvas of canvases) {
        const gl =
          canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
          canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ||
          canvas.getContext("experimental-webgl");
        if (!gl) continue;
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        if (ext) {
          const renderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
          if (typeof renderer === "string" && renderer.trim()) {
            return renderer.trim().slice(0, MAX_WEBGL_RENDERER_LEN);
          }
        }
      }
    } catch {
      // Ignore WebGL/context errors.
    }
    return undefined;
  }

  _buildTelemetry() {
    const inputType = (() => {
      try {
        if (typeof window.matchMedia === "function") {
          return window.matchMedia("(pointer: coarse)").matches ? "coarse" : "fine";
        }
      } catch {
        // Ignore matchMedia errors.
      }
      return "unknown";
    })();

    const dprRaw = Number(window.devicePixelRatio);
    const dpr = Number.isFinite(dprRaw) && dprRaw >= 0 ? Math.min(dprRaw, 20) : 1;

    const telemetry = {
      viewport: {
        width: Math.max(0, Math.min(100000, Math.round(Number(window.innerWidth) || 0))),
        height: Math.max(0, Math.min(100000, Math.round(Number(window.innerHeight) || 0))),
      },
      dpr,
      inputType,
      visibilityState: String(document.visibilityState || "unknown").slice(0, 32),
      webglContextLost: Boolean(this._webglContextLost),
      online: Boolean(navigator.onLine),
    };

    const webglRenderer = this._getWebGLRenderer();
    if (webglRenderer) {
      telemetry.webglRenderer = webglRenderer;
    }

    return telemetry;
  }

  _getPositionStyle() {
    const pos = this.getAttribute("position") || "bottom-right";
    if (pos === "bottom-left") {
      return "left: max(12px, env(safe-area-inset-left));";
    }
    return "right: max(12px, env(safe-area-inset-right));";
  }

  _render() {
    const posStyle = this._getPositionStyle();
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          position: fixed;
          bottom: max(12px, env(safe-area-inset-bottom));
          ${posStyle}
          z-index: 9999;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .fab {
          position: relative;
          min-height: 44px;
          padding: 0 16px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.18);
          background: rgba(15, 23, 42, 0.82);
          -webkit-backdrop-filter: blur(12px);
          backdrop-filter: blur(12px);
          color: #f8fafc;
          font-size: 14px;
          font-weight: 600;
          cursor: grab;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
        }
        .fab-badge {
          position: absolute;
          top: -4px;
          right: -4px;
          min-width: 18px;
          height: 18px;
          padding: 0 5px;
          box-sizing: border-box;
          border-radius: 999px;
          background: #f43f5e;
          color: #fff;
          font-size: 11px;
          font-weight: 700;
          line-height: 18px;
          text-align: center;
          border: 2px solid #0f172a;
          display: none;
          pointer-events: none;
        }
        .fab-badge.visible {
          display: inline-block;
        }
        .fab.dragging {
          cursor: grabbing;
        }
        .restore-tab {
          position: fixed;
          bottom: max(16px, env(safe-area-inset-bottom));
          width: 22px;
          height: 44px;
          padding: 0;
          border: 1px solid rgba(255, 255, 255, 0.16);
          background: rgba(15, 23, 42, 0.55);
          -webkit-backdrop-filter: blur(8px);
          backdrop-filter: blur(8px);
          color: #e2e8f0;
          font-size: 13px;
          font-weight: 700;
          line-height: 1;
          cursor: pointer;
          opacity: 0.35;
          transition: opacity 0.18s ease, background 0.18s ease;
          display: none;
          align-items: center;
          justify-content: center;
          touch-action: manipulation;
          z-index: 9999;
        }
        .restore-tab.visible {
          display: flex;
        }
        .restore-tab.right {
          right: 0;
          border-right: none;
          border-radius: 10px 0 0 10px;
        }
        .restore-tab.left {
          left: 0;
          border-left: none;
          border-radius: 0 10px 10px 0;
        }
        .restore-tab:hover,
        .restore-tab:focus-visible {
          opacity: 0.95;
          background: rgba(15, 23, 42, 0.88);
        }
        .panel {
          position: fixed;
          bottom: max(68px, calc(env(safe-area-inset-bottom) + 56px));
          ${posStyle}
          width: min(360px, calc(100vw - 24px));
          max-height: calc(100vh - 100px);
          overflow-y: auto;
          padding: 16px;
          border-radius: 16px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          background: rgba(15, 23, 42, 0.92);
          -webkit-backdrop-filter: blur(16px);
          backdrop-filter: blur(16px);
          color: #f1f5f9;
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
          display: none;
          box-sizing: border-box;
        }
        .panel.open {
          display: block;
        }
        .panel.expanded {
          left: max(12px, env(safe-area-inset-left)) !important;
          right: max(12px, env(safe-area-inset-right)) !important;
          top: max(12px, env(safe-area-inset-top)) !important;
          bottom: max(12px, env(safe-area-inset-bottom)) !important;
          width: auto;
          max-width: none;
          height: auto;
          max-height: none;
        }
        .panel.expanded.open {
          display: flex;
          flex-direction: column;
        }
        .panel.expanded .tab-panel.active,
        .panel.expanded form {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-height: 0;
        }
        .panel.expanded form.hidden {
          display: none;
        }
        .panel.expanded textarea#rawText {
          flex: 1;
          min-height: 220px;
        }
        .panel.expanded .header {
          cursor: default;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
          cursor: grab;
          user-select: none;
          -webkit-user-select: none;
        }
        .header.dragging {
          cursor: grabbing;
        }
        .routing-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 10px;
          font-size: 12px;
          color: #cbd5e1;
        }
        .routing-toggle {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          cursor: pointer;
        }
        .routing-target {
          font-size: 11px;
          color: #94a3b8;
        }
        .title {
          font-size: 15px;
          font-weight: 700;
        }
        .header-actions {
          display: flex;
          align-items: center;
          gap: 4px;
        }
        .expand-btn,
        .hide-btn {
          min-height: 32px;
          padding: 0 8px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 8px;
          background: transparent;
          color: #94a3b8;
          font-size: 12px;
          cursor: pointer;
          touch-action: manipulation;
        }
        .expand-btn:hover,
        .hide-btn:hover {
          color: #e2e8f0;
          border-color: rgba(255, 255, 255, 0.28);
        }
        .close {
          min-width: 36px;
          min-height: 36px;
          border: none;
          background: transparent;
          color: #cbd5e1;
          font-size: 18px;
          cursor: pointer;
        }
        label {
          display: block;
          font-size: 12px;
          color: #cbd5e1;
          margin: 10px 0 4px;
        }
        select, input, textarea {
          width: 100%;
          box-sizing: border-box;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.18);
          background: rgba(30, 41, 59, 0.9);
          color: #f8fafc;
          padding: 10px 12px;
          font-size: 14px;
          font-family: inherit;
        }
        textarea {
          min-height: 96px;
          resize: vertical;
        }
        .meta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
          font-size: 11px;
          color: #94a3b8;
          margin-top: 6px;
        }
        .meta-right {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-left: auto;
        }
        .name-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin: 10px 0 4px;
        }
        .name-label-row label {
          margin: 0;
        }
        .remember-name-label {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          color: #94a3b8;
          cursor: pointer;
          user-select: none;
          -webkit-user-select: none;
        }
        .remember-name-label input[type="checkbox"] {
          width: auto;
          padding: 0;
          margin: 0;
          accent-color: #38bdf8;
        }
        .snapshot-section {
          margin-top: 10px;
          display: none;
        }
        .snapshot-section.visible {
          display: block;
        }
        .snapshot-btn {
          width: 100%;
          min-height: 40px;
          border-radius: 10px;
          border: 1px solid rgba(56, 189, 248, 0.4);
          background: rgba(30, 41, 59, 0.85);
          color: #e2e8f0;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          touch-action: manipulation;
        }
        .snapshot-btn:hover {
          background: rgba(51, 65, 85, 0.9);
        }
        .snapshot-status {
          font-size: 11px;
          color: #fbbf24;
          margin-top: 6px;
          display: none;
        }
        .snapshot-status.visible {
          display: block;
        }
        .snapshot-preview {
          margin-top: 8px;
          display: none;
          align-items: center;
          gap: 10px;
          padding: 6px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(15, 23, 42, 0.7);
        }
        .snapshot-preview.visible {
          display: flex;
        }
        .snapshot-thumb {
          width: 64px;
          height: 48px;
          object-fit: cover;
          border-radius: 6px;
          background: #020617;
          flex-shrink: 0;
        }
        .snapshot-meta {
          font-size: 11px;
          color: #cbd5e1;
          flex: 1;
          min-width: 0;
        }
        .snapshot-actions {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }
        .snapshot-edit {
          min-height: 32px;
          padding: 0 10px;
          border-radius: 8px;
          border: 1px solid rgba(56, 189, 248, 0.45);
          background: rgba(15, 23, 42, 0.85);
          color: #7dd3fc;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          touch-action: manipulation;
        }
        .snapshot-edit:hover {
          background: rgba(51, 65, 85, 0.9);
        }
        .snapshot-remove {
          min-height: 32px;
          padding: 0 10px;
          border-radius: 8px;
          border: 1px solid rgba(248, 113, 113, 0.4);
          background: rgba(127, 29, 29, 0.35);
          color: #fecaca;
          font-size: 12px;
          cursor: pointer;
          touch-action: manipulation;
        }
        .annotator-backdrop {
          position: fixed;
          inset: 0;
          z-index: 10001;
          background: rgba(2, 6, 23, 0.86);
          -webkit-backdrop-filter: blur(8px);
          backdrop-filter: blur(8px);
          display: none;
          align-items: center;
          justify-content: center;
          padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
          box-sizing: border-box;
        }
        .annotator-backdrop.open {
          display: flex;
        }
        .annotator-dialog {
          width: min(720px, 100%);
          max-height: 100%;
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding: 14px;
          border-radius: 16px;
          border: 1px solid rgba(255, 255, 255, 0.18);
          background: rgba(15, 23, 42, 0.96);
          color: #f1f5f9;
          box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
          box-sizing: border-box;
        }
        .annotator-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }
        .annotator-title {
          font-size: 14px;
          font-weight: 700;
        }
        .annotator-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
        }
        .annotator-btn {
          min-height: 32px;
          padding: 0 10px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          background: rgba(30, 41, 59, 0.85);
          color: #e2e8f0;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          touch-action: manipulation;
        }
        .annotator-btn.active {
          border-color: rgba(56, 189, 248, 0.7);
          background: rgba(56, 189, 248, 0.22);
          color: #f8fafc;
        }
        .annotator-btn.primary {
          border-color: transparent;
          background: #38bdf8;
          color: #0f172a;
        }
        .annotator-btn:disabled {
          opacity: 0.45;
          cursor: not-allowed;
        }
        .annotator-stage {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 180px;
          max-height: 55vh;
          overflow: hidden;
          border-radius: 10px;
          background: #020617;
          border: 1px solid rgba(255, 255, 255, 0.12);
        }
        .annotator-canvas {
          display: block;
          max-width: 100%;
          max-height: 55vh;
          touch-action: none;
          cursor: crosshair;
        }
        .annotator-hint {
          font-size: 11px;
          color: #94a3b8;
        }
        .annotator-foot {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }
        .annotator-foot-actions {
          display: inline-flex;
          gap: 8px;
          margin-left: auto;
        }
        .submit {
          margin-top: 12px;
          width: 100%;
          min-height: 44px;
          border: none;
          border-radius: 10px;
          background: #38bdf8;
          color: #0f172a;
          font-weight: 700;
          font-size: 14px;
          cursor: pointer;
          touch-action: manipulation;
        }
        .submit:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .confirmation {
          display: none;
          padding: 8px 0 2px;
        }
        .confirmation.visible {
          display: block;
        }
        form.hidden {
          display: none;
        }
        .confirm-title {
          font-size: 14px;
          font-weight: 600;
          color: #f8fafc;
          margin-bottom: 10px;
        }
        .confirm-ref-row {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 10px;
          border-radius: 10px;
          border: 1px solid rgba(56, 189, 248, 0.35);
          background: rgba(30, 41, 59, 0.85);
          margin-bottom: 12px;
        }
        .confirm-ref-label {
          font-size: 12px;
          color: #94a3b8;
          flex-shrink: 0;
        }
        .confirm-ref-id {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          font-size: 13px;
          font-weight: 600;
          color: #e2e8f0;
          letter-spacing: 0.04em;
          flex: 1;
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .copy-ref-btn {
          min-height: 32px;
          padding: 0 10px;
          border-radius: 8px;
          border: 1px solid rgba(56, 189, 248, 0.45);
          background: rgba(15, 23, 42, 0.85);
          color: #38bdf8;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          flex-shrink: 0;
          touch-action: manipulation;
        }
        .copy-ref-btn:hover {
          background: rgba(51, 65, 85, 0.9);
        }
        .confirm-done-btn {
          width: 100%;
          min-height: 40px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          border-radius: 10px;
          background: rgba(30, 41, 59, 0.85);
          color: #f8fafc;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          touch-action: manipulation;
        }
        .confirm-done-btn:hover {
          background: rgba(51, 65, 85, 0.9);
        }
        .tabs {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
          margin-bottom: 12px;
        }
        .tab-btn {
          min-height: 36px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          background: rgba(30, 41, 59, 0.55);
          color: #cbd5e1;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          touch-action: manipulation;
        }
        .tab-btn.active {
          border-color: rgba(56, 189, 248, 0.55);
          background: rgba(56, 189, 248, 0.16);
          color: #f8fafc;
        }
        .tab-panel {
          display: none;
        }
        .tab-panel.active {
          display: block;
        }
        .history-toolbar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 8px;
        }
        .history-privacy {
          font-size: 11px;
          color: #94a3b8;
          margin-bottom: 8px;
          line-height: 1.35;
        }
        .history-actions {
          display: flex;
          gap: 6px;
        }
        .history-ctrl-btn {
          min-height: 30px;
          padding: 0 10px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          background: rgba(30, 41, 59, 0.85);
          color: #e2e8f0;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          touch-action: manipulation;
        }
        .history-ctrl-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .history-empty {
          font-size: 12px;
          color: #94a3b8;
          padding: 16px 0;
          text-align: center;
        }
        .history-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .history-item {
          padding: 10px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(30, 41, 59, 0.72);
        }
        .history-item-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 6px;
          font-size: 11px;
          color: #94a3b8;
        }
        .history-ref {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          color: #cbd5e1;
        }
        .status-pill {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 600;
          background: rgba(148, 163, 184, 0.2);
          color: #e2e8f0;
        }
        .status-pill.resolved {
          background: rgba(16, 185, 129, 0.2);
          color: #6ee7b7;
        }
        .status-pill.duplicate,
        .status-pill.dismissed {
          background: rgba(148, 163, 184, 0.22);
          color: #cbd5e1;
        }
        .status-pill.flagged_injection,
        .status-pill.flagged_harassment,
        .status-pill.flagged_spam {
          background: rgba(244, 63, 94, 0.22);
          color: #fda4af;
        }
        .status-pill.mixed {
          background: rgba(56, 189, 248, 0.2);
          color: #7dd3fc;
        }
        .parts-summary {
          font-size: 11px;
          color: #94a3b8;
          margin: 2px 0 6px;
        }
        .parts-list {
          display: flex;
          flex-direction: column;
          gap: 6px;
          margin: 6px 0 8px;
        }
        .part-row {
          padding: 7px 8px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          background: rgba(15, 23, 42, 0.52);
        }
        .part-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          font-size: 11px;
          color: #cbd5e1;
        }
        .part-label {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          color: #cbd5e1;
        }
        .part-summary {
          font-size: 12px;
          color: #e2e8f0;
          margin: 4px 0 2px;
          line-height: 1.35;
          word-break: break-word;
        }
        .part-foot {
          display: flex;
          align-items: center;
          justify-content: flex-start;
          gap: 6px;
          margin-top: 4px;
        }
        .status-note {
          font-size: 11px;
          color: #cbd5e1;
          margin: 4px 0 6px;
          line-height: 1.35;
        }
        .status-note.flagged {
          color: #fda4af;
        }
        .history-text {
          font-size: 13px;
          color: #f1f5f9;
          white-space: pre-wrap;
          word-break: break-word;
          margin: 6px 0 8px;
          line-height: 1.4;
        }
        .history-item-foot {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          flex-wrap: wrap;
        }
        .dispute-submitted {
          font-size: 11px;
          font-weight: 600;
          color: #38bdf8;
        }
        .history-btn {
          min-height: 28px;
          padding: 0 9px;
          border-radius: 8px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          background: rgba(15, 23, 42, 0.75);
          color: #e2e8f0;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          touch-action: manipulation;
        }
        .history-btn.danger {
          border-color: rgba(248, 113, 113, 0.35);
          color: #fecaca;
        }
        .dispute-box {
          margin-top: 8px;
          padding-top: 8px;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
        }
        .dispute-box textarea {
          min-height: 64px;
          font-size: 12px;
          padding: 8px 10px;
          margin-bottom: 6px;
        }
        .dispute-box-actions {
          display: flex;
          gap: 6px;
          justify-content: flex-end;
        }
        .voice-btn {
          display: none;
          align-items: center;
          gap: 5px;
          min-height: 26px;
          padding: 0 9px;
          border-radius: 999px;
          border: 1px solid rgba(56, 189, 248, 0.38);
          background: rgba(15, 23, 42, 0.72);
          color: #cbd5e1;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          touch-action: manipulation;
        }
        .voice-btn.visible {
          display: inline-flex;
        }
        .voice-btn.listening {
          border-color: rgba(248, 113, 113, 0.75);
          background: rgba(127, 29, 29, 0.45);
          color: #fecaca;
        }
        .voice-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: currentColor;
          flex-shrink: 0;
        }
        .voice-btn.listening .voice-dot {
          background: #f87171;
          animation: fb-voice-pulse 1s ease-in-out infinite;
        }
        @keyframes fb-voice-pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.8); }
        }
        .voice-status {
          display: none;
          font-size: 11px;
          color: #fca5a5;
          margin-top: 4px;
        }
        .voice-status.visible {
          display: block;
        }
        .toast {
          position: fixed;
          left: 50%;
          transform: translateX(-50%);
          bottom: max(16px, env(safe-area-inset-bottom));
          width: max-content;
          max-width: calc(100vw - 24px);
          white-space: normal;
          text-align: center;
          padding: 10px 16px;
          border-radius: 12px;
          background: rgba(15, 23, 42, 0.95);
          -webkit-backdrop-filter: blur(12px);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.16);
          color: #f8fafc;
          font-size: 13px;
          z-index: 10000;
          display: none;
        }
        .toast.visible {
          display: block;
        }
      </style>
      <button class="fab" type="button" aria-label="Send feedback">Feedback<span class="fab-badge" aria-hidden="true"></span></button>
      <button class="restore-tab right" type="button" aria-label="Show feedback button" title="Show feedback button">&lsaquo;</button>
      <div class="panel" role="dialog" aria-label="Send feedback">
        <div class="header">
          <span class="title">Send Feedback</span>
          <div class="header-actions">
            <button class="expand-btn" id="expandBtn" type="button" aria-label="Expand feedback form" aria-pressed="false" title="Expand feedback form">Expand</button>
            <button class="hide-btn" type="button" aria-label="Hide feedback button">Hide</button>
            <button class="close" type="button" aria-label="Close">&times;</button>
          </div>
        </div>
        <div class="tabs" role="tablist">
          <button class="tab-btn active" id="tabNew" type="button" role="tab" aria-selected="true">New Feedback</button>
          <button class="tab-btn" id="tabHistory" type="button" role="tab" aria-selected="false">History (0)</button>
        </div>
        <div class="tab-panel active" id="panelNew" role="tabpanel">
        <form>
          <label for="category">Category</label>
          <select id="category" name="category">
            <option value="bug">Bug</option>
            <option value="polish">Polish</option>
            <option value="idea">Idea</option>
            <option value="form-feedback">Feedback on this form</option>
          </select>

          <label for="rawText">Details</label>
          <textarea id="rawText" name="rawText" maxlength="${MAX_RAW_TEXT}" required placeholder="Describe what happened or what could be better..."></textarea>
          <div class="voice-status" id="voiceStatus" role="status" aria-live="polite"></div>
          <div class="meta">
            <span id="appLabel">${escapeHtml(this.getAttribute("app") || "unknown")}</span>
            <div class="meta-right">
              <button class="voice-btn" id="voiceBtn" type="button" aria-label="Dictate feedback" aria-pressed="false" title="Dictate feedback">
                <span class="voice-dot" aria-hidden="true"></span>
                <span id="voiceBtnLabel">Dictate</span>
              </button>
              <span id="charCount">0 / ${MAX_RAW_TEXT}</span>
            </div>
          </div>

          <div class="name-label-row">
            <label for="authorHint">Name (optional)</label>
            <label class="remember-name-label" for="rememberName">
              <input id="rememberName" type="checkbox" />
              <span>Remember my name</span>
            </label>
          </div>
          <input id="authorHint" name="authorHint" maxlength="32" placeholder="Optional" />

          <div class="snapshot-section" id="snapshotSection">
            <button class="snapshot-btn" id="snapshotBtn" type="button">Attach canvas snapshot</button>
            <div class="snapshot-status" id="snapshotStatus" role="status" aria-live="polite"></div>
            <div class="snapshot-preview" id="snapshotPreview">
              <img class="snapshot-thumb" id="snapshotThumb" alt="Canvas snapshot preview" />
              <span class="snapshot-meta" id="snapshotMeta"></span>
              <div class="snapshot-actions">
                <button class="snapshot-edit" id="snapshotEdit" type="button">Edit</button>
                <button class="snapshot-remove" id="snapshotRemove" type="button">Remove</button>
              </div>
            </div>
          </div>

          <button class="submit" type="submit">Submit Feedback</button>
        </form>
        <div class="confirmation" id="confirmation" role="status" aria-live="polite">
          <div class="confirm-title">Thanks! Feedback received.</div>
          <div class="confirm-ref-row" id="confirmRefRow">
            <span class="confirm-ref-label">Ref</span>
            <code class="confirm-ref-id" id="confirmRefId"></code>
            <button class="copy-ref-btn" id="copyRefBtn" type="button" aria-label="Copy reference ID">Copy</button>
          </div>
          <button class="confirm-done-btn" id="confirmDoneBtn" type="button">Done</button>
        </div>
        </div>
        <div class="tab-panel" id="panelHistory" role="tabpanel">
          <div class="history-privacy">Your feedback history is stored only on this device.</div>
          <div class="history-toolbar">
            <div class="history-actions">
              <button class="history-ctrl-btn" id="historyRefreshBtn" type="button">Refresh</button>
              <button class="history-ctrl-btn" id="historyClearFixedBtn" type="button" style="display:none">Clear Fixed</button>
            </div>
          </div>
          <div class="history-list" id="historyList"></div>
        </div>
      </div>
      <div class="toast" role="status" aria-live="polite"></div>
      <div class="annotator-backdrop" id="annotatorModal" role="dialog" aria-modal="true" aria-label="Annotate snapshot">
        <div class="annotator-dialog">
          <div class="annotator-head">
            <span class="annotator-title">Annotate Snapshot</span>
            <button class="close" id="annotatorClose" type="button" aria-label="Close annotator">&times;</button>
          </div>
          <div class="annotator-toolbar">
            <button class="annotator-btn active" type="button" data-tool="highlight">Highlight</button>
            <button class="annotator-btn" type="button" data-tool="box">Box</button>
            <button class="annotator-btn" type="button" data-tool="crop">Crop</button>
            <button class="annotator-btn" id="annotatorApplyCrop" type="button" disabled>Apply Crop</button>
            <button class="annotator-btn" id="annotatorUndo" type="button" disabled>Undo</button>
            <button class="annotator-btn" id="annotatorReset" type="button">Reset</button>
          </div>
          <div class="annotator-stage">
            <canvas class="annotator-canvas" id="annotatorCanvas"></canvas>
          </div>
          <div class="annotator-foot">
            <span class="annotator-hint" id="annotatorHint">Drag to highlight the problem area.</span>
            <div class="annotator-foot-actions">
              <button class="annotator-btn" id="annotatorCancel" type="button">Cancel</button>
              <button class="annotator-btn primary" id="annotatorDone" type="button">Done</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  _bindEvents() {
    const fab = this.shadowRoot.querySelector(".fab");
    const restoreTab = this.shadowRoot.querySelector(".restore-tab");
    const panel = this.shadowRoot.querySelector(".panel");
    const hideBtn = this.shadowRoot.querySelector(".hide-btn");
    const expandBtn = this.shadowRoot.querySelector("#expandBtn");
    const closeBtn = this.shadowRoot.querySelector(".close");
    const form = this.shadowRoot.querySelector("form");
    const textarea = this.shadowRoot.querySelector("#rawText");
    const categorySelect = this.shadowRoot.querySelector("#category");
    const authorInput = this.shadowRoot.querySelector("#authorHint");
    const rememberName = this.shadowRoot.querySelector("#rememberName");
    const charCount = this.shadowRoot.querySelector("#charCount");

    // Capture all user inputs inside the panel so they never leak to the host app/game.
    const stopEvent = (e) => e.stopPropagation();
    const panelEvents = [
      "keydown",
      "keyup",
      "keypress",
      "pointerdown",
      "pointermove",
      "pointerup",
      "pointercancel",
      "mousedown",
      "mousemove",
      "mouseup",
      "touchstart",
      "touchmove",
      "touchend",
      "wheel",
      "click",
      "dblclick",
      "contextmenu",
    ];
    for (const evt of panelEvents) {
      panel.addEventListener(evt, stopEvent);
    }

    // Also stop pointer/mouse/touch events on the FAB from reaching the host game.
    const fabStopEvents = ["mousedown", "touchstart", "contextmenu"];
    for (const evt of fabStopEvents) {
      fab.addEventListener(evt, stopEvent);
    }

    // Pointer-based dragging for the FAB.
    fab.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
      const rect = this.getBoundingClientRect();
      this._dragState = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originLeft: rect.left,
        originTop: rect.top,
        moved: false,
      };
      this._suppressNextFabClick = false;
      try {
        fab.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported.
      }
    });

    fab.addEventListener("pointermove", (e) => {
      e.stopPropagation();
      if (!this._dragState || e.pointerId !== this._dragState.pointerId) return;
      const dx = e.clientX - this._dragState.startX;
      const dy = e.clientY - this._dragState.startY;
      if (!this._dragState.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      this._dragState.moved = true;
      fab.classList.add("dragging");
      this._customPos = {
        left: this._dragState.originLeft + dx,
        top: this._dragState.originTop + dy,
      };
      this._clampToViewport();
    });

    const endDrag = (e) => {
      e.stopPropagation();
      if (!this._dragState || e.pointerId !== this._dragState.pointerId) return;
      const moved = this._dragState.moved;
      this._dragState = null;
      fab.classList.remove("dragging");
      if (moved) {
        this._suppressNextFabClick = true;
        this._savePreference("pos", this._customPos);
      }
    };
    fab.addEventListener("pointerup", endDrag);
    fab.addEventListener("pointercancel", endDrag);

    fab.addEventListener("click", (e) => {
      e.stopPropagation();
      if (this._suppressNextFabClick) {
        this._suppressNextFabClick = false;
        return;
      }
      this._toggle(true);
    });

    if (restoreTab) {
      for (const evt of fabStopEvents) {
        restoreTab.addEventListener(evt, stopEvent);
      }
      restoreTab.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
        const rect = restoreTab.getBoundingClientRect();
        this._restoreDragState = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          originLeft: this._customPos ? this._customPos.left : rect.left,
          originTop: this._customPos ? this._customPos.top : rect.top,
          moved: false,
        };
        this._suppressNextRestoreClick = false;
        try {
          restoreTab.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer capture is unsupported.
        }
      });
      restoreTab.addEventListener("pointermove", (e) => {
        e.stopPropagation();
        if (!this._restoreDragState || e.pointerId !== this._restoreDragState.pointerId) return;
        const dx = e.clientX - this._restoreDragState.startX;
        const dy = e.clientY - this._restoreDragState.startY;
        if (!this._restoreDragState.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
        this._restoreDragState.moved = true;
        this._customPos = {
          left: this._restoreDragState.originLeft + dx,
          top: this._restoreDragState.originTop + dy,
        };
        this._clampToViewport();
      });
      const endRestoreDrag = (e) => {
        e.stopPropagation();
        if (!this._restoreDragState || e.pointerId !== this._restoreDragState.pointerId) return;
        const moved = this._restoreDragState.moved;
        this._restoreDragState = null;
        if (moved) {
          this._suppressNextRestoreClick = true;
          this._savePreference("pos", this._customPos);
        }
      };
      restoreTab.addEventListener("pointerup", endRestoreDrag);
      restoreTab.addEventListener("pointercancel", endRestoreDrag);
      restoreTab.addEventListener("click", (e) => {
        e.stopPropagation();
        if (this._suppressNextRestoreClick) {
          this._suppressNextRestoreClick = false;
          return;
        }
        this.show();
      });
    }
    const header = this.shadowRoot.querySelector(".header");
    if (header) {
      header.addEventListener("pointerdown", (e) => {
        if (this._isExpanded) return;
        if (e.target && e.target.closest && e.target.closest("button")) return;
        if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
        const rect = panel.getBoundingClientRect();
        this._panelDragState = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          originLeft: rect.left,
          originTop: rect.top,
          moved: false,
        };
        try {
          header.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer capture is unsupported.
        }
      });
      header.addEventListener("pointermove", (e) => {
        if (!this._panelDragState || e.pointerId !== this._panelDragState.pointerId) return;
        const dx = e.clientX - this._panelDragState.startX;
        const dy = e.clientY - this._panelDragState.startY;
        if (!this._panelDragState.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
        this._panelDragState.moved = true;
        header.classList.add("dragging");
        this._customPos = {
          left: this._panelDragState.originLeft + dx,
          top: this._panelDragState.originTop + dy,
        };
        this._clampToViewport();
      });
      const endPanelDrag = (e) => {
        if (!this._panelDragState || e.pointerId !== this._panelDragState.pointerId) return;
        const moved = this._panelDragState.moved;
        this._panelDragState = null;
        header.classList.remove("dragging");
        if (moved) {
          this._savePreference("pos", this._customPos);
        }
      };
      header.addEventListener("pointerup", endPanelDrag);
      header.addEventListener("pointercancel", endPanelDrag);
    }
    if (expandBtn) {
      expandBtn.addEventListener("click", () => this._setExpanded(!this._isExpanded));
    }
    if (hideBtn) {
      hideBtn.addEventListener("click", () => this.hide());
    }
    closeBtn.addEventListener("click", () => this._toggle(false));
    textarea.addEventListener("input", () => {
      charCount.textContent = `${textarea.value.length} / ${MAX_RAW_TEXT}`;
    });
    if (categorySelect) {
      categorySelect.addEventListener("change", () => this._updateSnapshotVisibility());
    }
    if (rememberName) {
      rememberName.addEventListener("change", () => {
        this._saveRememberedName(rememberName.checked, authorInput ? authorInput.value : "");
      });
    }
    if (authorInput) {
      authorInput.addEventListener("input", () => {
        if (rememberName ? rememberName.checked : this._rememberName) {
          this._saveRememberedName(true, authorInput.value);
        }
      });
    }
    const snapshotBtn = this.shadowRoot.querySelector("#snapshotBtn");
    const voiceBtn = this.shadowRoot.querySelector("#voiceBtn");
    if (voiceBtn) {
      voiceBtn.addEventListener("click", () => this._toggleVoiceInput());
    }
    this._updateVoiceVisibility();
    const snapshotEdit = this.shadowRoot.querySelector("#snapshotEdit");
    const snapshotRemove = this.shadowRoot.querySelector("#snapshotRemove");
    if (snapshotBtn) {
      snapshotBtn.addEventListener("click", () => this._captureCanvasSnapshot());
    }
    if (snapshotEdit) {
      snapshotEdit.addEventListener("click", () => this._openAnnotator());
    }
    if (snapshotRemove) {
      snapshotRemove.addEventListener("click", () => this._clearScreenshot());
    }
    const annotatorModal = this.shadowRoot.querySelector("#annotatorModal");
    if (annotatorModal) {
      for (const evt of panelEvents) {
        annotatorModal.addEventListener(evt, stopEvent);
      }
    }
    const annotatorClose = this.shadowRoot.querySelector("#annotatorClose");
    const annotatorCancel = this.shadowRoot.querySelector("#annotatorCancel");
    const annotatorDone = this.shadowRoot.querySelector("#annotatorDone");
    const annotatorUndo = this.shadowRoot.querySelector("#annotatorUndo");
    const annotatorReset = this.shadowRoot.querySelector("#annotatorReset");
    const annotatorApplyCrop = this.shadowRoot.querySelector("#annotatorApplyCrop");
    const annotatorCanvas = this.shadowRoot.querySelector("#annotatorCanvas");
    if (annotatorClose) annotatorClose.addEventListener("click", () => this._closeAnnotator());
    if (annotatorCancel) annotatorCancel.addEventListener("click", () => this._closeAnnotator());
    if (annotatorDone) annotatorDone.addEventListener("click", () => this._applyAnnotation());
    if (annotatorUndo) annotatorUndo.addEventListener("click", () => this._undoAnnotation());
    if (annotatorReset) annotatorReset.addEventListener("click", () => this._resetAnnotation());
    if (annotatorApplyCrop) annotatorApplyCrop.addEventListener("click", () => this._commitCropSelection());
    const toolBtns = this.shadowRoot.querySelectorAll
      ? this.shadowRoot.querySelectorAll("[data-tool]")
      : [];
    for (const btn of toolBtns) {
      btn.addEventListener("click", () => {
        this._setAnnotatorTool(btn.getAttribute("data-tool") || "highlight");
      });
    }
    if (annotatorCanvas) {
      annotatorCanvas.addEventListener("pointerdown", (e) => this._onAnnotatorPointerDown(e));
      annotatorCanvas.addEventListener("pointermove", (e) => this._onAnnotatorPointerMove(e));
      const endStroke = (e) => this._onAnnotatorPointerUp(e);
      annotatorCanvas.addEventListener("pointerup", endStroke);
      annotatorCanvas.addEventListener("pointercancel", endStroke);
    }
    const copyRefBtn = this.shadowRoot.querySelector("#copyRefBtn");
    const confirmDoneBtn = this.shadowRoot.querySelector("#confirmDoneBtn");
    if (copyRefBtn) {
      copyRefBtn.addEventListener("click", () => this._copyRefId());
    }
    if (confirmDoneBtn) {
      confirmDoneBtn.addEventListener("click", () => this._toggle(false));
    }
    const tabNew = this.shadowRoot.querySelector("#tabNew");
    const tabHistory = this.shadowRoot.querySelector("#tabHistory");
    const refreshBtn = this.shadowRoot.querySelector("#historyRefreshBtn");
    const clearFixedBtn = this.shadowRoot.querySelector("#historyClearFixedBtn");
    const historyList = this.shadowRoot.querySelector("#historyList");
    if (tabNew) {
      tabNew.addEventListener("click", () => this._switchTab("new"));
    }
    if (tabHistory) {
      tabHistory.addEventListener("click", () => this._switchTab("history"));
    }
    if (refreshBtn) {
      refreshBtn.addEventListener("click", () => this._pollStatusIfNeeded(true));
    }
    if (clearFixedBtn) {
      clearFixedBtn.addEventListener("click", () => this._clearResolvedHistory());
    }
    if (historyList) {
      historyList.addEventListener("click", (e) => {
        const target = e.target && e.target.closest ? e.target.closest("button[data-action]") : null;
        if (!target) return;
        const action = target.getAttribute("data-action");
        const entryId = target.getAttribute("data-id") || "";
        const partKey = target.getAttribute("data-part") || "";
        const expandKey = partKey ? `${entryId}::${partKey}` : entryId;
        if (action === "delete") {
          this._deleteHistoryEntry(entryId);
        } else if (action === "dispute-toggle") {
          this._expandedDisputeId = this._expandedDisputeId === expandKey ? null : expandKey;
          this._renderHistory();
        } else if (action === "dispute-cancel") {
          this._expandedDisputeId = null;
          this._renderHistory();
        } else if (action === "dispute-submit") {
          const box = target.closest(".dispute-box");
          const noteEl = box && box.querySelector("textarea");
          const note = noteEl ? noteEl.value : "";
          this._handleDisputeSubmit(entryId, note, target, partKey);
        }
      });
    }
    form.addEventListener("submit", (e) => this._handleSubmit(e));
    this._updateSnapshotVisibility();
  }

  _switchTab(tab) {
    this._activeTab = tab === "history" ? "history" : "new";
    const tabNew = this.shadowRoot && this.shadowRoot.querySelector("#tabNew");
    const tabHistory = this.shadowRoot && this.shadowRoot.querySelector("#tabHistory");
    const panelNew = this.shadowRoot && this.shadowRoot.querySelector("#panelNew");
    const panelHistory = this.shadowRoot && this.shadowRoot.querySelector("#panelHistory");
    const isHistory = this._activeTab === "history";
    if (tabNew) {
      tabNew.classList.toggle("active", !isHistory);
      tabNew.setAttribute("aria-selected", String(!isHistory));
    }
    if (tabHistory) {
      tabHistory.classList.toggle("active", isHistory);
      tabHistory.setAttribute("aria-selected", String(isHistory));
    }
    if (panelNew) panelNew.classList.toggle("active", !isHistory);
    if (panelHistory) panelHistory.classList.toggle("active", isHistory);
    if (isHistory) {
      this._markNotificationsSeen();
      this._renderHistory();
    } else {
      this._resetConfirmation();
    }
  }

  _deleteHistoryEntry(entryId) {
    if (
      typeof window !== "undefined" &&
      typeof window.confirm === "function" &&
      !window.confirm("Delete this feedback entry from local history?")
    ) {
      return;
    }
    this._history = this._history.filter((entry) => entry.id !== entryId);
    if (this._expandedDisputeId === entryId) {
      this._expandedDisputeId = null;
    }
    this._saveHistory();
    this._updateBadge();
    this._renderHistory();
  }

  _clearResolvedHistory() {
    if (
      typeof window !== "undefined" &&
      typeof window.confirm === "function" &&
      !window.confirm("Clear all resolved feedback entries from local history?")
    ) {
      return;
    }
    this._history = this._history.filter((entry) => entry.status !== "resolved");
    this._saveHistory();
    this._updateBadge();
    this._renderHistory();
  }

  _renderHistory() {
    const list = this.shadowRoot && this.shadowRoot.querySelector("#historyList");
    const clearFixedBtn = this.shadowRoot && this.shadowRoot.querySelector("#historyClearFixedBtn");
    const refreshBtn = this.shadowRoot && this.shadowRoot.querySelector("#historyRefreshBtn");
    const tabHistory = this.shadowRoot && this.shadowRoot.querySelector("#tabHistory");
    if (tabHistory) {
      tabHistory.textContent = `History (${this._history.length})`;
    }
    if (refreshBtn) {
      refreshBtn.disabled = this._isRefreshingStatus;
      refreshBtn.textContent = this._isRefreshingStatus ? "Refreshing..." : "Refresh";
    }
    if (clearFixedBtn) {
      const hasResolved = this._history.some((entry) => entry.status === "resolved");
      clearFixedBtn.style.display = hasResolved ? "" : "none";
    }
    if (!list) return;
    if (!this._history.length) {
      list.innerHTML = `<div class="history-empty">No feedback submitted on this device yet.</div>`;
      return;
    }

    list.innerHTML = this._history
      .map((entry) => {
        const shortId = entry.id ? entry.id.slice(0, REF_ID_LEN) : "pending";
        const dateStr = formatShortDate(entry.submittedAt);
        const safeId = escapeHtml(entry.id);
        const hasMultipleParts = Array.isArray(entry.parts) && entry.parts.length > 1;

        if (hasMultipleParts) {
          const agg = summarizeParts(entry.parts);
          const partsHtml = entry.parts
            .map((part) => {
              const partStatus = part.status || "submitted";
              const partKey = getPartKey(part);
              const safePartKey = escapeHtml(partKey);
              const partExpandKey = `${entry.id}::${partKey}`;
              const isPartFlagged = partStatus.startsWith("flagged_");
              const partMsg = getStatusMessage(partStatus);
              const showPartNote = partStatus === "duplicate" || isPartFlagged;
              const partDisputeCfg = DISPUTABLE_STATUSES.has(partStatus)
                ? getDisputeConfig(partStatus)
                : null;
              const isPartExpanded = this._expandedDisputeId === partExpandKey;
              const issueTag = part.issueNumber ? ` · #${escapeHtml(String(part.issueNumber))}` : "";

              let partDisputeHtml = "";
              if (partDisputeCfg) {
                if (part.disputed) {
                  partDisputeHtml = `<span class="dispute-submitted">Dispute submitted</span>`;
                } else {
                  partDisputeHtml = `<button class="history-btn" type="button" data-action="dispute-toggle" data-id="${safeId}" data-part="${safePartKey}">${escapeHtml(partDisputeCfg.label)}</button>`;
                }
              }

              const partDisputeBoxHtml =
                partDisputeCfg && !part.disputed && isPartExpanded
                  ? `
              <div class="dispute-box" data-id="${safeId}" data-part="${safePartKey}">
                <textarea maxlength="${MAX_RAW_TEXT}" placeholder="Optional note explaining why you disagree with part ${safePartKey}..."></textarea>
                <div class="dispute-box-actions">
                  <button class="history-btn" type="button" data-action="dispute-cancel" data-id="${safeId}" data-part="${safePartKey}">Cancel</button>
                  <button class="history-btn" type="button" data-action="dispute-submit" data-id="${safeId}" data-part="${safePartKey}">Send for Review</button>
                </div>
              </div>`
                  : "";

              return `
            <div class="part-row" data-part-key="${safePartKey}">
              <div class="part-head">
                <span class="part-label">Part ${safePartKey}${issueTag}</span>
                <span class="status-pill ${escapeHtml(partStatus)}">${escapeHtml(getStatusPillLabel(partStatus))}</span>
              </div>
              ${part.summary ? `<div class="part-summary">${escapeHtml(part.summary)}</div>` : ""}
              ${showPartNote ? `<div class="status-note${isPartFlagged ? " flagged" : ""}">${escapeHtml(partMsg)}</div>` : ""}
              ${partDisputeHtml ? `<div class="part-foot">${partDisputeHtml}</div>` : ""}
              ${partDisputeBoxHtml}
            </div>`;
            })
            .join("");

          return `
        <div class="history-item history-item-grouped" data-entry-id="${safeId}">
          <div class="history-item-head">
            <span>${escapeHtml(dateStr)} · <span class="history-ref">#${escapeHtml(shortId)}</span></span>
            <span class="status-pill ${escapeHtml(agg.status)}">${escapeHtml(agg.pillLabel)}</span>
          </div>
          <div class="parts-summary">Split into ${entry.parts.length} items · ${escapeHtml(agg.summary)}</div>
          <div class="history-text">${escapeHtml(entry.text)}</div>
          <div class="parts-list">${partsHtml}</div>
          <div class="history-item-foot">
            <div></div>
            <button class="history-btn danger" type="button" data-action="delete" data-id="${safeId}">Delete</button>
          </div>
        </div>`;
        }

        const status = entry.status || "submitted";
        const statusMsg = getStatusMessage(status);
        const isFlagged = status.startsWith("flagged_");
        const pillLabel = getStatusPillLabel(status);
        const showStatusNote = status === "duplicate" || isFlagged;
        const disputeCfg = DISPUTABLE_STATUSES.has(status) ? getDisputeConfig(status) : null;
        const isExpanded = this._expandedDisputeId === entry.id;

        let disputeActionHtml = "";
        if (disputeCfg) {
          if (entry.disputed) {
            disputeActionHtml = `<span class="dispute-submitted">Dispute submitted</span>`;
          } else {
            disputeActionHtml = `<button class="history-btn" type="button" data-action="dispute-toggle" data-id="${safeId}">${escapeHtml(disputeCfg.label)}</button>`;
          }
        }

        const disputeBoxHtml =
          disputeCfg && !entry.disputed && isExpanded
            ? `
          <div class="dispute-box" data-id="${safeId}">
            <textarea maxlength="${MAX_RAW_TEXT}" placeholder="Optional note explaining why you disagree..."></textarea>
            <div class="dispute-box-actions">
              <button class="history-btn" type="button" data-action="dispute-cancel" data-id="${safeId}">Cancel</button>
              <button class="history-btn" type="button" data-action="dispute-submit" data-id="${safeId}">Send for Review</button>
            </div>
          </div>`
            : "";

        return `
        <div class="history-item" data-entry-id="${safeId}">
          <div class="history-item-head">
            <span>${escapeHtml(dateStr)} · <span class="history-ref">#${escapeHtml(shortId)}</span></span>
            <span class="status-pill ${escapeHtml(status)}">${escapeHtml(pillLabel)}</span>
          </div>
          ${showStatusNote ? `<div class="status-note${isFlagged ? " flagged" : ""}">${escapeHtml(statusMsg)}</div>` : ""}
          <div class="history-text">${escapeHtml(entry.text)}</div>
          <div class="history-item-foot">
            <div>${disputeActionHtml}</div>
            <button class="history-btn danger" type="button" data-action="delete" data-id="${safeId}">Delete</button>
          </div>
          ${disputeBoxHtml}
        </div>`;
      })
      .join("");
  }

  async _handleDisputeSubmit(entryId, noteRaw, buttonEl, partKey = "") {
    const entry = this._history.find((item) => item.id === entryId);
    if (!entry) return;
    const targetPart =
      partKey && Array.isArray(entry.parts)
        ? entry.parts.find((p) => getPartKey(p) === partKey) || null
        : null;
    if (partKey && !targetPart) return;
    if (targetPart ? targetPart.disputed : entry.disputed) return;

    const targetStatus = targetPart ? targetPart.status : entry.status;
    const cfg = getDisputeConfig(targetStatus);
    if (!cfg) return;

    const appSlug = this._getAppSlug();
    const userNote = String(noteRaw || "").trim();
    const partPrefix = targetPart
      ? `[Part ${getPartKey(targetPart)}${targetPart.issueNumber ? ` · Issue #${targetPart.issueNumber}` : ""}] `
      : "";
    const disputeNote = `${partPrefix}${userNote}`.trim().slice(0, MAX_RAW_TEXT);
    const baseText = targetPart && targetPart.summary ? targetPart.summary : entry.text;
    const combinedText = disputeNote
      ? `${baseText}\n\n[Dispute note: ${disputeNote}]`.slice(0, MAX_RAW_TEXT)
      : baseText.slice(0, MAX_RAW_TEXT);

    if (buttonEl) {
      buttonEl.disabled = true;
      buttonEl.textContent = "Sending...";
    }

    try {
      const { db, firestore } = await this._ensureFirestore();
      const payload = {
        app: appSlug,
        version: "1.0.0",
        status: "raw",
        rawText: combinedText,
        categoryHint: entry.category || "bug",
        parentSubmissionId: entry.id,
        disputeType: cfg.disputeType,
        previousStatus: targetStatus,
        pageUrl: window.location.href.slice(0, 500),
        referrer: (document.referrer || "").slice(0, 500),
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        userAgent: (navigator.userAgent || "").slice(0, 300),
        locale: (navigator.language || "en").slice(0, 16),
        debugState: this._buildDebugState(),
        consoleErrors: this._consoleErrors.length ? [...this._consoleErrors] : null,
        telemetry: this._buildTelemetry(),
        isOwnerVerified: false,
        createdAt: firestore.serverTimestamp(),
      };
      if (disputeNote) {
        payload.disputeNote = disputeNote;
      }

      let docRef;
      try {
        docRef = await firestore.addDoc(firestore.collection(db, "feedback_items"), payload);
      } catch (firstErr) {
        const firstCode = String((firstErr && firstErr.code) || "").toLowerCase();
        const shouldRefreshToken =
          this._appCheck &&
          this._appCheckMod &&
          typeof this._appCheckMod.getToken === "function" &&
          (firstCode.startsWith("app-check/") ||
            firstCode.includes("permission-denied") ||
            firstCode.includes("unauthenticated"));
        if (!shouldRefreshToken) throw firstErr;
        await this._appCheckMod.getToken(this._appCheck, true);
        docRef = await firestore.addDoc(firestore.collection(db, "feedback_items"), payload);
      }
      try {
        localStorage.removeItem(`fb_draft_${hostAppSlug || "default"}`);
      } catch {}
      const rawId = docRef && typeof docRef.id === "string" ? docRef.id.trim() : "";
      if (targetPart) {
        targetPart.disputed = true;
      } else {
        entry.disputed = true;
      }
      this._expandedDisputeId = null;
      this._addHistoryEntry({
        id: rawId || `dispute-${Date.now()}`,
        submittedAt: new Date().toISOString(),
        text: combinedText,
        category: entry.category || "bug",
        hasScreenshot: false,
        status: "submitted",
        disputed: false,
        seenNotification: true,
        parentSubmissionId: entry.id,
        disputeType: cfg.disputeType,
        previousStatus: targetStatus,
      });
      this._showToast("Dispute submitted for review.");
    } catch (err) {
      console.error("[feedback-widget]", err);
      this._showToast("Could not submit dispute. Please try again.");
      if (buttonEl) {
        buttonEl.disabled = false;
        buttonEl.textContent = "Send for Review";
      }
    }
  }

  _showConfirmation(refId) {
    this._lastRefId = refId || "";
    const form = this.shadowRoot && this.shadowRoot.querySelector("form");
    const confirmation = this.shadowRoot && this.shadowRoot.querySelector("#confirmation");
    const refRow = this.shadowRoot && this.shadowRoot.querySelector("#confirmRefRow");
    const refEl = this.shadowRoot && this.shadowRoot.querySelector("#confirmRefId");
    const copyBtn = this.shadowRoot && this.shadowRoot.querySelector("#copyRefBtn");
    if (refEl) refEl.textContent = this._lastRefId;
    if (refRow) refRow.style.display = this._lastRefId ? "flex" : "none";
    if (copyBtn) copyBtn.textContent = "Copy";
    if (form) form.classList.add("hidden");
    if (confirmation) confirmation.classList.add("visible");
  }

  _resetConfirmation() {
    this._lastRefId = "";
    clearTimeout(this._copyResetTimer);
    const form = this.shadowRoot && this.shadowRoot.querySelector("form");
    const confirmation = this.shadowRoot && this.shadowRoot.querySelector("#confirmation");
    const refEl = this.shadowRoot && this.shadowRoot.querySelector("#confirmRefId");
    const copyBtn = this.shadowRoot && this.shadowRoot.querySelector("#copyRefBtn");
    if (refEl) refEl.textContent = "";
    if (copyBtn) copyBtn.textContent = "Copy";
    if (confirmation) confirmation.classList.remove("visible");
    if (form) form.classList.remove("hidden");
  }

  async _copyRefId() {
    if (!this._lastRefId) return;
    const copyBtn = this.shadowRoot && this.shadowRoot.querySelector("#copyRefBtn");
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(this._lastRefId);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      try {
        const tmp = document.createElement("textarea");
        tmp.value = this._lastRefId;
        tmp.setAttribute("readonly", "");
        tmp.style.position = "fixed";
        tmp.style.opacity = "0";
        document.body.appendChild(tmp);
        tmp.select();
        copied = Boolean(document.execCommand && document.execCommand("copy"));
        tmp.remove();
      } catch {
        copied = false;
      }
    }
    if (copied) {
      if (copyBtn) copyBtn.textContent = "Copied";
      clearTimeout(this._copyResetTimer);
      this._copyResetTimer = setTimeout(() => {
        if (copyBtn) copyBtn.textContent = "Copy";
      }, 1800);
    } else {
      this._showToast("Could not copy reference ID.");
    }
  }

  _setExpanded(expanded) {
    this._isExpanded = Boolean(expanded);
    const panel = this.shadowRoot && this.shadowRoot.querySelector(".panel");
    const expandBtn = this.shadowRoot && this.shadowRoot.querySelector("#expandBtn");
    if (panel) {
      panel.classList.toggle("expanded", this._isExpanded);
    }
    if (expandBtn) {
      expandBtn.textContent = this._isExpanded ? "Shrink" : "Expand";
      expandBtn.setAttribute("aria-pressed", this._isExpanded ? "true" : "false");
      expandBtn.setAttribute(
        "aria-label",
        this._isExpanded ? "Collapse feedback form" : "Expand feedback form"
      );
      expandBtn.setAttribute(
        "title",
        this._isExpanded ? "Collapse feedback form" : "Expand feedback form"
      );
    }
    this._positionPanel();
  }

  _toggle(open) {
    this._isOpen = open;
    const panel = this.shadowRoot.querySelector(".panel");
    panel.classList.toggle("open", open);
    if (open) {
      this._updateSnapshotVisibility();
      this._updateVoiceVisibility();
      this._positionPanel();
      this._pollStatusIfNeeded(false);
      if (this._activeTab === "history") {
        this._markNotificationsSeen();
        this._renderHistory();
      }
    } else {
      this._closeAnnotator();
      this._setExpanded(false);
      this._stopVoiceInput();
      this._resetConfirmation();
    }
  }

  _findPrimaryCanvas() {
    try {
      const canvases = Array.from(document.querySelectorAll("canvas"));
      if (!canvases.length) return null;
      const sized = canvases.filter((c) => c.width > 0 && c.height > 0);
      const pool = sized.length ? sized : canvases;
      pool.sort((a, b) => b.width * b.height - a.width * a.height);
      return pool[0];
    } catch {
      return null;
    }
  }

  _getSpeechRecognitionCtor() {
    if (typeof window === "undefined") return null;
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  _updateVoiceVisibility() {
    const btn = this.shadowRoot && this.shadowRoot.querySelector("#voiceBtn");
    if (!btn) return;
    btn.classList.toggle("visible", Boolean(this._getSpeechRecognitionCtor()));
  }

  _setVoiceStatus(message) {
    const el = this.shadowRoot && this.shadowRoot.querySelector("#voiceStatus");
    if (!el) return;
    el.textContent = String(message ?? "");
    el.classList.toggle("visible", Boolean(message));
  }

  _setListeningState(listening) {
    this._isListening = Boolean(listening);
    const btn = this.shadowRoot && this.shadowRoot.querySelector("#voiceBtn");
    const label = this.shadowRoot && this.shadowRoot.querySelector("#voiceBtnLabel");
    if (btn) {
      btn.classList.toggle("listening", this._isListening);
      btn.setAttribute("aria-pressed", this._isListening ? "true" : "false");
      btn.setAttribute("aria-label", this._isListening ? "Stop dictation" : "Dictate feedback");
    }
    if (label) {
      label.textContent = this._isListening ? "Listening..." : "Dictate";
    }
  }

  _stopVoiceInput() {
    if (this._recognition) {
      try {
        this._recognition.stop();
      } catch {
        // Ignore stop errors if already ended.
      }
    }
    this._setListeningState(false);
  }

  _toggleVoiceInput() {
    if (this._isListening) {
      this._stopVoiceInput();
      return;
    }
    const Ctor = this._getSpeechRecognitionCtor();
    if (!Ctor) {
      this._setVoiceStatus("Voice dictation is not supported in this browser.");
      return;
    }
    const textarea = this.shadowRoot && this.shadowRoot.querySelector("#rawText");
    const charCount = this.shadowRoot && this.shadowRoot.querySelector("#charCount");
    if (!textarea) return;

    this._setVoiceStatus("");
    this._voiceBaseText = textarea.value;
    this._voiceFinalText = "";
    this._voiceInterimText = "";

    const updateDictatedValue = (finalText, interimText) => {
      const base = this._voiceBaseText;
      const capStart = !base || /[.!?\n]\s*$/.test(base);
      let spoken = finalText;
      if (interimText) {
        const interimCap = !finalText ? capStart : /[.!?\n]\s*$/.test(finalText);
        const formattedInterim = formatDictatedSegment(interimText, {
          capitalizeStart: interimCap,
          ensureTerminalPeriod: false,
        });
        if (formattedInterim) {
          spoken = spoken ? `${spoken}${/\n$/.test(spoken) ? "" : " "}${formattedInterim}` : formattedInterim;
        }
      }
      const sep = base && spoken && !/\s$/.test(base) ? " " : "";
      const next = `${base}${sep}${spoken}`.slice(0, MAX_RAW_TEXT);
      textarea.value = next;
      if (charCount) {
        charCount.textContent = `${next.length} / ${MAX_RAW_TEXT}`;
      }
    };

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.lang = (typeof navigator !== "undefined" && navigator.language) || "en-US";

    recognition.onresult = (event) => {
      const results = event && event.results ? event.results : [];
      const base = this._voiceBaseText;
      const finals = [];
      let interimRaw = "";
      // Always iterate from 0 to avoid duplicated text on mobile browsers that reset resultIndex.
      for (let i = 0; i < results.length; i += 1) {
        const res = results[i];
        const transcript = (res && res[0] && res[0].transcript) || "";
        if (!transcript) continue;
        if (res.isFinal) {
          const prev = finals.length ? finals[finals.length - 1] : base;
          const capStart = !prev || /[.!?\n]\s*$/.test(prev);
          const formatted = formatDictatedSegment(transcript, {
            capitalizeStart: capStart,
            ensureTerminalPeriod: true,
          });
          if (formatted) finals.push(formatted);
        } else {
          interimRaw += interimRaw ? ` ${transcript.trim()}` : transcript;
        }
      }
      this._voiceFinalText = finals.reduce((acc, part) => {
        if (!acc) return part;
        return /\n$/.test(acc) ? `${acc}${part}` : `${acc} ${part}`;
      }, "");
      this._voiceInterimText = interimRaw.trim();
      updateDictatedValue(this._voiceFinalText, this._voiceInterimText);
    };

    recognition.onerror = (event) => {
      const code = event && event.error;
      if (code === "not-allowed" || code === "service-not-allowed") {
        this._setVoiceStatus("Microphone access denied.");
      } else if (code === "no-speech") {
        this._setVoiceStatus("No speech detected.");
      } else if (code !== "aborted") {
        this._setVoiceStatus("Voice dictation stopped.");
      }
      this._setListeningState(false);
    };

    recognition.onend = () => {
      if (this._voiceInterimText) {
        const prev = this._voiceFinalText || this._voiceBaseText;
        const capStart = !prev || /[.!?\n]\s*$/.test(prev);
        const committed = formatDictatedSegment(this._voiceInterimText, {
          capitalizeStart: capStart,
          ensureTerminalPeriod: true,
        });
        if (committed) {
          this._voiceFinalText = this._voiceFinalText
            ? `${this._voiceFinalText}${/\n$/.test(this._voiceFinalText) ? "" : " "}${committed}`
            : committed;
        }
        this._voiceInterimText = "";
        updateDictatedValue(this._voiceFinalText, "");
      }
      this._setListeningState(false);
      this._recognition = null;
    };

    this._recognition = recognition;
    try {
      recognition.start();
      this._setListeningState(true);
    } catch {
      this._recognition = null;
      this._setListeningState(false);
      this._setVoiceStatus("Could not start voice dictation.");
    }
  }

  _isWidgetFeedbackSelected() {
    const categoryEl = this.shadowRoot && this.shadowRoot.querySelector("#category");
    return Boolean(categoryEl && categoryEl.value === "form-feedback");
  }

  _updateSnapshotVisibility() {
    const section = this.shadowRoot && this.shadowRoot.querySelector("#snapshotSection");
    const btn = this.shadowRoot && this.shadowRoot.querySelector("#snapshotBtn");
    const isForm = this._isWidgetFeedbackSelected();
    if (btn) {
      btn.textContent = isForm ? "Attach form snapshot" : "Attach canvas snapshot";
    }
    if (!section) return;
    const show = this._allowsScreenshots() && (Boolean(this._findPrimaryCanvas()) || isForm);
    section.classList.toggle("visible", show);
  }

  _setSnapshotStatus(message) {
    const el = this.shadowRoot && this.shadowRoot.querySelector("#snapshotStatus");
    if (!el) return;
    el.textContent = String(message ?? "");
    el.classList.toggle("visible", Boolean(message));
  }

  _clearScreenshot() {
    this._closeAnnotator();
    if (this._screenshotPreviewUrl) {
      try {
        URL.revokeObjectURL(this._screenshotPreviewUrl);
      } catch {
        // Ignore revoke errors.
      }
      this._screenshotPreviewUrl = null;
    }
    this._screenshot = null;
    this._screenshotCanvas = null;
    const preview = this.shadowRoot && this.shadowRoot.querySelector("#snapshotPreview");
    const thumb = this.shadowRoot && this.shadowRoot.querySelector("#snapshotThumb");
    const meta = this.shadowRoot && this.shadowRoot.querySelector("#snapshotMeta");
    if (preview) preview.classList.remove("visible");
    if (thumb) thumb.removeAttribute("src");
    if (meta) meta.textContent = "";
    this._setSnapshotStatus("");
  }

  _isCanvasBlank(canvas) {
    const sampleSize = 16;
    const probe = document.createElement("canvas");
    probe.width = sampleSize;
    probe.height = sampleSize;
    const ctx = probe.getContext("2d");
    if (!ctx) return false;
    ctx.drawImage(canvas, 0, 0, sampleSize, sampleSize);
    const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;
    let hasVisiblePixel = false;
    const r0 = data[0];
    const g0 = data[1];
    const b0 = data[2];
    const a0 = data[3];
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] > 0) hasVisiblePixel = true;
      if (data[i] !== r0 || data[i + 1] !== g0 || data[i + 2] !== b0 || data[i + 3] !== a0) {
        return false;
      }
    }
    return !hasVisiblePixel || (r0 === 0 && g0 === 0 && b0 === 0);
  }

  _canvasToBlob(canvas, mimeType, quality) {
    return new Promise((resolve) => {
      try {
        canvas.toBlob((blob) => resolve(blob || null), mimeType, quality);
      } catch {
        resolve(null);
      }
    });
  }

  _blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || "");
        const idx = result.indexOf(",");
        resolve(idx >= 0 ? result.slice(idx + 1) : result);
      };
      reader.onerror = () => reject(reader.error || new Error("Failed to read snapshot blob"));
      reader.readAsDataURL(blob);
    });
  }

  async _encodeCanvasToSnapshot(sourceCanvas) {
    const srcW = Math.max(1, Math.round(sourceCanvas.width || 1));
    const srcH = Math.max(1, Math.round(sourceCanvas.height || 1));
    const scale = Math.min(1, MAX_SNAPSHOT_EDGE / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));
    let workCanvas = sourceCanvas;
    if (targetW !== srcW || targetH !== srcH) {
      workCanvas = document.createElement("canvas");
      workCanvas.width = targetW;
      workCanvas.height = targetH;
      const wctx = workCanvas.getContext("2d");
      if (!wctx) {
        this._setSnapshotStatus("Could not initialize snapshot canvas.");
        return false;
      }
      wctx.drawImage(sourceCanvas, 0, 0, targetW, targetH);
    }

    let blob = null;
    let mimeType = "image/webp";
    for (const quality of SNAPSHOT_QUALITIES) {
      blob = await this._canvasToBlob(workCanvas, "image/webp", quality);
      if (!blob || blob.type !== "image/webp") {
        mimeType = "image/jpeg";
        blob = await this._canvasToBlob(workCanvas, "image/jpeg", quality);
      } else {
        mimeType = "image/webp";
      }
      if (blob && blob.size <= MAX_SNAPSHOT_BYTES) break;
    }

    if (!blob || blob.size === 0) {
      this._setSnapshotStatus("Could not capture canvas snapshot.");
      return false;
    }
    if (blob.size > MAX_SNAPSHOT_BYTES) {
      this._setSnapshotStatus("Snapshot exceeds the 500 KB limit and was not attached.");
      return false;
    }

    const dataBase64 = await this._blobToBase64(blob);
    this._clearScreenshot();
    this._screenshot = {
      mimeType,
      sizeBytes: blob.size,
      dataBase64,
    };
    this._screenshotCanvas = workCanvas;
    this._screenshotPreviewUrl =
      typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
        ? URL.createObjectURL(blob)
        : `data:${mimeType};base64,${dataBase64}`;

    const preview = this.shadowRoot.querySelector("#snapshotPreview");
    const thumb = this.shadowRoot.querySelector("#snapshotThumb");
    const meta = this.shadowRoot.querySelector("#snapshotMeta");
    if (thumb) thumb.src = this._screenshotPreviewUrl;
    if (meta) {
      const kb = Math.max(1, Math.round(blob.size / 1024));
      meta.textContent = `${targetW}x${targetH} · ${kb} KB`;
    }
    if (preview) preview.classList.add("visible");
    return true;
  }

  _drawRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    if (typeof ctx.beginPath !== "function") return;
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    if (typeof ctx.quadraticCurveTo === "function") {
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
    } else {
      ctx.rect(x, y, w, h);
    }
    ctx.closePath();
  }

  _drawPanelFallbackToCanvas(ctx, panel, scale, offsetX, offsetY) {
    const pRect = panel && typeof panel.getBoundingClientRect === "function"
      ? panel.getBoundingClientRect()
      : { left: 16, top: 16, width: 340, height: 420 };
    const px = (pRect.left - offsetX) * scale;
    const py = (pRect.top - offsetY) * scale;
    const pw = Math.max(120, (pRect.width || 340) * scale);
    const ph = Math.max(160, (pRect.height || 420) * scale);

    ctx.save && ctx.save();
    this._drawRoundedRect(ctx, px, py, pw, ph, 14 * scale);
    ctx.fillStyle = "rgba(15, 23, 42, 0.96)";
    ctx.fill && ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = Math.max(1, scale);
    ctx.stroke && ctx.stroke();

    const pad = 14 * scale;
    let cursorY = py + pad + 16 * scale;
    const fontPx = (n) => `${Math.max(9, Math.round(n * scale))}px system-ui, sans-serif`;

    ctx.fillStyle = "#f8fafc";
    ctx.font = `700 ${fontPx(15)}`;
    ctx.fillText && ctx.fillText("Send Feedback", px + pad, cursorY);
    cursorY += 24 * scale;

    const categoryEl = this.shadowRoot && this.shadowRoot.querySelector("#category");
    const catValue = categoryEl ? String(categoryEl.value || "") : "form-feedback";
    ctx.fillStyle = "#cbd5e1";
    ctx.font = `600 ${fontPx(12)}`;
    ctx.fillText && ctx.fillText(`Category: ${catValue}`, px + pad, cursorY);
    cursorY += 22 * scale;

    const textareaEl = this.shadowRoot && this.shadowRoot.querySelector("#rawText");
    const detailsText = textareaEl ? String(textareaEl.value || "").slice(0, 140) : "";
    const boxH = Math.max(54 * scale, ph - 190 * scale);
    this._drawRoundedRect(ctx, px + pad, cursorY, pw - pad * 2, boxH, 8 * scale);
    ctx.fillStyle = "rgba(30, 41, 59, 0.95)";
    ctx.fill && ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.stroke && ctx.stroke();

    ctx.fillStyle = detailsText ? "#f8fafc" : "#64748b";
    ctx.font = fontPx(12);
    const previewLine = detailsText || "Describe what happened or what could be better...";
    const chunkSize = Math.max(20, Math.floor((pw - pad * 3) / Math.max(6, 6.8 * scale)));
    let lineY = cursorY + 18 * scale;
    for (let i = 0; i < previewLine.length && lineY < cursorY + boxH - 8 * scale; i += chunkSize) {
      ctx.fillText && ctx.fillText(previewLine.slice(i, i + chunkSize), px + pad + 8 * scale, lineY);
      lineY += 16 * scale;
    }
    cursorY += boxH + 14 * scale;

    const authorEl = this.shadowRoot && this.shadowRoot.querySelector("#authorHint");
    const authorVal = authorEl && authorEl.value ? String(authorEl.value) : "(optional)";
    ctx.fillStyle = "#cbd5e1";
    ctx.font = fontPx(11);
    ctx.fillText && ctx.fillText(`Name: ${authorVal}`, px + pad, cursorY);
    cursorY += 18 * scale;

    const btnY = Math.min(py + ph - 48 * scale, cursorY + 8 * scale);
    this._drawRoundedRect(ctx, px + pad, btnY, pw - pad * 2, 34 * scale, 8 * scale);
    ctx.fillStyle = "#38bdf8";
    ctx.fill && ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.font = `700 ${fontPx(13)}`;
    ctx.fillText && ctx.fillText("Submit Feedback", px + pad + 12 * scale, btnY + 21 * scale);
    ctx.restore && ctx.restore();
  }

  async _renderPanelSvgToCanvas(ctx, panel, scale, offsetX, offsetY) {
    if (!panel || typeof panel.cloneNode !== "function" || typeof Image !== "function") {
      return false;
    }
    const pRect = panel.getBoundingClientRect();
    const w = Math.max(1, Math.round(pRect.width || 340));
    const h = Math.max(1, Math.round(pRect.height || 420));
    const styleEl = this.shadowRoot && this.shadowRoot.querySelector("style");
    const clone = panel.cloneNode(true);

    // Sync live form control values into cloned DOM attributes/text.
    const liveInputs = panel.querySelectorAll ? panel.querySelectorAll("input, textarea, select") : [];
    const cloneInputs = clone.querySelectorAll ? clone.querySelectorAll("input, textarea, select") : [];
    for (let i = 0; i < Math.min(liveInputs.length, cloneInputs.length); i += 1) {
      const live = liveInputs[i];
      const dup = cloneInputs[i];
      if (live.tagName === "TEXTAREA") {
        dup.textContent = live.value || "";
      } else if (live.tagName === "SELECT") {
        const opts = dup.querySelectorAll("option");
        for (const opt of opts) {
          if (opt.value === live.value) opt.setAttribute("selected", "selected");
          else opt.removeAttribute("selected");
        }
      } else if (live.type === "checkbox") {
        if (live.checked) dup.setAttribute("checked", "checked");
        else dup.removeAttribute("checked");
      } else {
        dup.setAttribute("value", live.value || "");
      }
    }
    const cloneImgs = clone.querySelectorAll ? clone.querySelectorAll("img") : [];
    for (const img of cloneImgs) {
      const src = img.getAttribute("src") || "";
      if (src.startsWith("blob:")) img.removeAttribute("src");
    }

    const cssText = styleEl ? styleEl.textContent || "" : "";
    const wrappedHtml = `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${w}px;height:${h}px;position:relative;margin:0;padding:0;"><style>${cssText}</style>${clone.outerHTML}</div>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${`<foreignObject width="100%" height="100%">${wrappedHtml}</foreignObject>`}</svg>`;
    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

    const loaded = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = dataUrl;
    });
    if (!loaded) return false;
    ctx.drawImage(
      loaded,
      (pRect.left - offsetX) * scale,
      (pRect.top - offsetY) * scale,
      w * scale,
      h * scale
    );
    // Probe whether canvas became tainted by SVG foreignObject.
    ctx.getImageData(0, 0, 1, 1);
    return true;
  }

  async _captureFormSnapshot() {
    const panel = this.shadowRoot && this.shadowRoot.querySelector(".panel");
    const hostCanvas = this._findPrimaryCanvas();
    const vw = Math.max(320, Math.round(Number(window.innerWidth) || 390));
    const vh = Math.max(320, Math.round(Number(window.innerHeight) || 844));
    const pRect = panel && typeof panel.getBoundingClientRect === "function"
      ? panel.getBoundingClientRect()
      : { left: 16, top: 16, width: 340, height: 420 };

    let offsetX = 0;
    let offsetY = 0;
    let sceneW = vw;
    let sceneH = vh;
    if (!hostCanvas) {
      offsetX = Math.max(0, Math.round(pRect.left - 16));
      offsetY = Math.max(0, Math.round(pRect.top - 16));
      sceneW = Math.max(120, Math.round((pRect.width || 340) + 32));
      sceneH = Math.max(160, Math.round((pRect.height || 420) + 32));
    }
    const scale = Math.min(1, MAX_SNAPSHOT_EDGE / Math.max(sceneW, sceneH));
    const targetW = Math.max(1, Math.round(sceneW * scale));
    const targetH = Math.max(1, Math.round(sceneH * scale));

    const drawBackground = (canvasCtx) => {
      canvasCtx.fillStyle = "#0b1120";
      canvasCtx.fillRect(0, 0, targetW, targetH);
      if (hostCanvas && hostCanvas.width > 0 && hostCanvas.height > 0) {
        const cRect = typeof hostCanvas.getBoundingClientRect === "function"
          ? hostCanvas.getBoundingClientRect()
          : { left: 0, top: 0, width: vw, height: vh };
        const dx = ((cRect.left || 0) - offsetX) * scale;
        const dy = ((cRect.top || 0) - offsetY) * scale;
        const dw = Math.max(1, (cRect.width || vw) * scale);
        const dh = Math.max(1, (cRect.height || vh) * scale);
        canvasCtx.drawImage(hostCanvas, dx, dy, dw, dh);
      }
    };

    const makeCanvas = () => {
      const c = document.createElement("canvas");
      c.width = targetW;
      c.height = targetH;
      return c;
    };

    let offscreen = makeCanvas();
    let ctx = offscreen.getContext("2d");
    if (!ctx) {
      this._setSnapshotStatus("Could not initialize snapshot canvas.");
      return;
    }

    let panelDrawn = false;
    try {
      drawBackground(ctx);
      panelDrawn = await this._renderPanelSvgToCanvas(ctx, panel, scale, offsetX, offsetY);
    } catch {
      panelDrawn = false;
    }

    if (!panelDrawn) {
      offscreen = makeCanvas();
      ctx = offscreen.getContext("2d");
      if (!ctx) {
        this._setSnapshotStatus("Could not initialize snapshot canvas.");
        return;
      }
      drawBackground(ctx);
      this._drawPanelFallbackToCanvas(ctx, panel, scale, offsetX, offsetY);
    }

    await this._encodeCanvasToSnapshot(offscreen);
  }

  async _captureCanvasSnapshot() {
    if (!this._allowsScreenshots()) return;
    this._setSnapshotStatus("");
    if (this._isWidgetFeedbackSelected()) {
      try {
        await this._captureFormSnapshot();
      } catch {
        this._clearScreenshot();
        this._setSnapshotStatus("Unable to capture form UI snapshot.");
      }
      return;
    }

    const source = this._findPrimaryCanvas();
    if (!source || !source.width || !source.height) {
      this._setSnapshotStatus("No active canvas found to capture.");
      return;
    }

    try {
      const scale = Math.min(1, MAX_SNAPSHOT_EDGE / Math.max(source.width, source.height));
      const targetW = Math.max(1, Math.round(source.width * scale));
      const targetH = Math.max(1, Math.round(source.height * scale));
      const offscreen = document.createElement("canvas");
      offscreen.width = targetW;
      offscreen.height = targetH;
      const ctx = offscreen.getContext("2d");
      if (!ctx) {
        this._setSnapshotStatus("Could not initialize snapshot canvas.");
        return;
      }
      ctx.drawImage(source, 0, 0, targetW, targetH);

      if (this._isCanvasBlank(offscreen)) {
        this._clearScreenshot();
        this._setSnapshotStatus(
          "Captured canvas appears blank. WebGL apps with preserveDrawingBuffer: false clear their buffer after each frame."
        );
        return;
      }

      await this._encodeCanvasToSnapshot(offscreen);
    } catch {
      this._clearScreenshot();
      this._setSnapshotStatus(
        "Unable to capture canvas snapshot (it may contain cross-origin content)."
      );
    }
  }

  _cloneCanvas(source) {
    const copy = document.createElement("canvas");
    copy.width = Math.max(1, Math.round(source.width || 1));
    copy.height = Math.max(1, Math.round(source.height || 1));
    const ctx = copy.getContext("2d");
    if (ctx && typeof ctx.drawImage === "function") {
      ctx.drawImage(source, 0, 0, copy.width, copy.height);
    }
    return copy;
  }

  _setAnnotatorTool(tool) {
    const next = tool === "box" || tool === "crop" ? tool : "highlight";
    this._annotatorTool = next;
    this._annotatorCropRect = null;
    this._annotatorDrag = null;
    const toolBtns = this.shadowRoot && this.shadowRoot.querySelectorAll
      ? this.shadowRoot.querySelectorAll("[data-tool]")
      : [];
    for (const btn of toolBtns) {
      btn.classList.toggle("active", btn.getAttribute("data-tool") === next);
    }
    const hint = this.shadowRoot && this.shadowRoot.querySelector("#annotatorHint");
    if (hint) {
      hint.textContent =
        next === "crop"
          ? "Drag to select crop area, then tap Apply Crop or Done."
          : next === "box"
            ? "Drag to draw a callout box around the issue."
            : "Drag to highlight the problem area.";
    }
    this._updateAnnotatorControls();
    this._redrawAnnotatorCanvas();
  }

  _updateAnnotatorControls() {
    const undoBtn = this.shadowRoot && this.shadowRoot.querySelector("#annotatorUndo");
    const cropBtn = this.shadowRoot && this.shadowRoot.querySelector("#annotatorApplyCrop");
    if (undoBtn) {
      undoBtn.disabled = this._annotatorUndoStack.length === 0;
    }
    if (cropBtn) {
      cropBtn.disabled = !this._annotatorCropRect;
    }
  }

  _pushAnnotatorUndo() {
    if (!this._annotatorWorkCanvas) return;
    this._annotatorUndoStack.push(this._cloneCanvas(this._annotatorWorkCanvas));
    if (this._annotatorUndoStack.length > 15) {
      this._annotatorUndoStack.shift();
    }
    this._updateAnnotatorControls();
  }

  _undoAnnotation() {
    const prev = this._annotatorUndoStack.pop();
    if (!prev) return;
    this._annotatorWorkCanvas = prev;
    this._annotatorCropRect = null;
    this._updateAnnotatorControls();
    this._redrawAnnotatorCanvas();
  }

  _resetAnnotation() {
    if (!this._annotatorOriginalCanvas) return;
    this._annotatorWorkCanvas = this._cloneCanvas(this._annotatorOriginalCanvas);
    this._annotatorUndoStack = [];
    this._annotatorCropRect = null;
    this._annotatorDrag = null;
    this._updateAnnotatorControls();
    this._redrawAnnotatorCanvas();
  }

  _commitCropSelection() {
    if (!this._annotatorWorkCanvas || !this._annotatorCropRect) return false;
    const rect = this._annotatorCropRect;
    this._pushAnnotatorUndo();
    const cropped = document.createElement("canvas");
    cropped.width = rect.width;
    cropped.height = rect.height;
    const ctx = cropped.getContext("2d");
    if (ctx && typeof ctx.drawImage === "function") {
      ctx.drawImage(
        this._annotatorWorkCanvas,
        rect.x,
        rect.y,
        rect.width,
        rect.height,
        0,
        0,
        rect.width,
        rect.height
      );
    }
    this._annotatorWorkCanvas = cropped;
    this._annotatorCropRect = null;
    this._updateAnnotatorControls();
    this._redrawAnnotatorCanvas();
    return true;
  }

  async _openAnnotator() {
    let source = this._screenshotCanvas;
    if (!source && this._screenshotPreviewUrl && typeof Image === "function") {
      const img = await new Promise((resolve) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => resolve(null);
        el.src = this._screenshotPreviewUrl;
      });
      if (img) {
        source = document.createElement("canvas");
        source.width = Math.max(1, img.naturalWidth || img.width || 320);
        source.height = Math.max(1, img.naturalHeight || img.height || 240);
        const sctx = source.getContext("2d");
        if (sctx) sctx.drawImage(img, 0, 0, source.width, source.height);
      }
    }
    if (!source) {
      this._setSnapshotStatus("Capture a snapshot first to annotate it.");
      return;
    }
    this._annotatorOriginalCanvas = this._cloneCanvas(source);
    this._annotatorWorkCanvas = this._cloneCanvas(source);
    this._annotatorUndoStack = [];
    this._annotatorCropRect = null;
    this._annotatorDrag = null;
    this._annotatorOpen = true;
    this._setAnnotatorTool("highlight");
    const modal = this.shadowRoot && this.shadowRoot.querySelector("#annotatorModal");
    if (modal) modal.classList.add("open");
    this._updateAnnotatorControls();
    this._redrawAnnotatorCanvas();
  }

  _closeAnnotator() {
    this._annotatorOpen = false;
    this._annotatorOriginalCanvas = null;
    this._annotatorWorkCanvas = null;
    this._annotatorUndoStack = [];
    this._annotatorCropRect = null;
    this._annotatorDrag = null;
    const modal = this.shadowRoot && this.shadowRoot.querySelector("#annotatorModal");
    if (modal) modal.classList.remove("open");
  }

  _getAnnotatorPoint(event) {
    const canvas = this.shadowRoot && this.shadowRoot.querySelector("#annotatorCanvas");
    if (!canvas || !this._annotatorWorkCanvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? this._annotatorWorkCanvas.width / rect.width : 1;
    const scaleY = rect.height > 0 ? this._annotatorWorkCanvas.height / rect.height : 1;
    return {
      x: Math.max(0, Math.min(this._annotatorWorkCanvas.width, (event.clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(this._annotatorWorkCanvas.height, (event.clientY - rect.top) * scaleY)),
    };
  }

  _redrawAnnotatorCanvas(previewBox = null) {
    const canvas = this.shadowRoot && this.shadowRoot.querySelector("#annotatorCanvas");
    const work = this._annotatorWorkCanvas;
    if (!canvas || !work) return;
    canvas.width = work.width;
    canvas.height = work.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect && ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage && ctx.drawImage(work, 0, 0);

    if (previewBox) {
      ctx.save && ctx.save();
      ctx.fillStyle = "rgba(244, 63, 94, 0.14)";
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = Math.max(3, Math.round(Math.max(work.width, work.height) * 0.006));
      ctx.fillRect && ctx.fillRect(previewBox.x, previewBox.y, previewBox.width, previewBox.height);
      ctx.strokeRect && ctx.strokeRect(previewBox.x, previewBox.y, previewBox.width, previewBox.height);
      ctx.restore && ctx.restore();
    }

    if (this._annotatorCropRect) {
      const r = this._annotatorCropRect;
      ctx.save && ctx.save();
      ctx.fillStyle = "rgba(2, 6, 23, 0.52)";
      ctx.fillRect && ctx.fillRect(0, 0, work.width, r.y);
      ctx.fillRect && ctx.fillRect(0, r.y + r.height, work.width, work.height - (r.y + r.height));
      ctx.fillRect && ctx.fillRect(0, r.y, r.x, r.height);
      ctx.fillRect && ctx.fillRect(r.x + r.width, r.y, work.width - (r.x + r.width), r.height);
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = Math.max(2, Math.round(Math.max(work.width, work.height) * 0.004));
      ctx.setLineDash && ctx.setLineDash([8, 6]);
      ctx.strokeRect && ctx.strokeRect(r.x, r.y, r.width, r.height);
      ctx.restore && ctx.restore();
    }
  }

  _onAnnotatorPointerDown(event) {
    if (!this._annotatorOpen || !this._annotatorWorkCanvas) return;
    if (event.button !== undefined && event.button !== 0 && event.pointerType === "mouse") return;
    const pt = this._getAnnotatorPoint(event);
    const canvas = this.shadowRoot && this.shadowRoot.querySelector("#annotatorCanvas");
    try {
      canvas && canvas.setPointerCapture && canvas.setPointerCapture(event.pointerId);
    } catch {
      // Ignore synthetic events without pointer capture.
    }
    this._annotatorDrag = {
      pointerId: event.pointerId,
      startX: pt.x,
      startY: pt.y,
      lastX: pt.x,
      lastY: pt.y,
    };
    if (this._annotatorTool === "highlight") {
      this._pushAnnotatorUndo();
      const ctx = this._annotatorWorkCanvas.getContext("2d");
      if (ctx && typeof ctx.beginPath === "function") {
        ctx.save && ctx.save();
        ctx.strokeStyle = "rgba(250, 204, 21, 0.45)";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(
          10,
          Math.round(Math.max(this._annotatorWorkCanvas.width, this._annotatorWorkCanvas.height) * 0.022)
        );
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
        ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
        ctx.stroke && ctx.stroke();
        ctx.restore && ctx.restore();
      }
      this._redrawAnnotatorCanvas();
    }
  }

  _onAnnotatorPointerMove(event) {
    if (!this._annotatorDrag || event.pointerId !== this._annotatorDrag.pointerId || !this._annotatorWorkCanvas) {
      return;
    }
    const pt = this._getAnnotatorPoint(event);
    if (this._annotatorTool === "highlight") {
      const ctx = this._annotatorWorkCanvas.getContext("2d");
      if (ctx && typeof ctx.beginPath === "function") {
        ctx.save && ctx.save();
        ctx.strokeStyle = "rgba(250, 204, 21, 0.45)";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(
          10,
          Math.round(Math.max(this._annotatorWorkCanvas.width, this._annotatorWorkCanvas.height) * 0.022)
        );
        ctx.beginPath();
        ctx.moveTo(this._annotatorDrag.lastX, this._annotatorDrag.lastY);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke && ctx.stroke();
        ctx.restore && ctx.restore();
      }
      this._annotatorDrag.lastX = pt.x;
      this._annotatorDrag.lastY = pt.y;
      this._redrawAnnotatorCanvas();
    } else if (this._annotatorTool === "box") {
      const box = normalizeCropRect(
        this._annotatorDrag.startX,
        this._annotatorDrag.startY,
        pt.x,
        pt.y,
        this._annotatorWorkCanvas.width,
        this._annotatorWorkCanvas.height,
        4
      );
      this._redrawAnnotatorCanvas(box);
    } else if (this._annotatorTool === "crop") {
      this._annotatorCropRect = normalizeCropRect(
        this._annotatorDrag.startX,
        this._annotatorDrag.startY,
        pt.x,
        pt.y,
        this._annotatorWorkCanvas.width,
        this._annotatorWorkCanvas.height,
        16
      );
      this._updateAnnotatorControls();
      this._redrawAnnotatorCanvas();
    }
  }

  _onAnnotatorPointerUp(event) {
    if (!this._annotatorDrag || event.pointerId !== this._annotatorDrag.pointerId || !this._annotatorWorkCanvas) {
      return;
    }
    const drag = this._annotatorDrag;
    this._annotatorDrag = null;
    const pt = this._getAnnotatorPoint(event);
    if (this._annotatorTool === "box") {
      const box = normalizeCropRect(
        drag.startX,
        drag.startY,
        pt.x,
        pt.y,
        this._annotatorWorkCanvas.width,
        this._annotatorWorkCanvas.height,
        8
      );
      if (box) {
        this._pushAnnotatorUndo();
        const ctx = this._annotatorWorkCanvas.getContext("2d");
        if (ctx) {
          ctx.save && ctx.save();
          ctx.fillStyle = "rgba(244, 63, 94, 0.14)";
          ctx.strokeStyle = "#f43f5e";
          ctx.lineWidth = Math.max(
            3,
            Math.round(Math.max(this._annotatorWorkCanvas.width, this._annotatorWorkCanvas.height) * 0.006)
          );
          ctx.fillRect && ctx.fillRect(box.x, box.y, box.width, box.height);
          ctx.strokeRect && ctx.strokeRect(box.x, box.y, box.width, box.height);
          ctx.restore && ctx.restore();
        }
      }
      this._redrawAnnotatorCanvas();
    } else if (this._annotatorTool === "crop") {
      this._annotatorCropRect = normalizeCropRect(
        drag.startX,
        drag.startY,
        pt.x,
        pt.y,
        this._annotatorWorkCanvas.width,
        this._annotatorWorkCanvas.height,
        16
      );
      this._updateAnnotatorControls();
      this._redrawAnnotatorCanvas();
    }
  }

  async _applyAnnotation() {
    if (!this._annotatorWorkCanvas) {
      this._closeAnnotator();
      return;
    }
    if (this._annotatorCropRect) {
      this._commitCropSelection();
    }
    const finalCanvas = this._cloneCanvas(this._annotatorWorkCanvas);
    this._closeAnnotator();
    await this._encodeCanvasToSnapshot(finalCanvas);
  }

  _showToast(message) {
    const toast = this.shadowRoot.querySelector(".toast");
    toast.textContent = String(message ?? "");
    toast.classList.add("visible");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => toast.classList.remove("visible"), 3200);
  }

  async _ensureFirestore() {
    if (this._db && this._firestoreMod) {
      return { db: this._db, firestore: this._firestoreMod };
    }
    const configRaw = this.getAttribute("firebase-config");
    const firebaseConfig = configRaw ? JSON.parse(configRaw) : DEFAULT_FIREBASE_CONFIG;
    const appMod = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js");
    const firestoreMod = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js");

    const app = appMod.getApps().length ? appMod.getApp() : appMod.initializeApp(firebaseConfig);
    const recaptchaKey = (this.getAttribute("recaptcha-key") || "").trim();
    if (recaptchaKey) {
      try {
        const appCheckMod = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app-check.js");
        this._appCheckMod = appCheckMod;
        this._appCheck = appCheckMod.initializeAppCheck(app, {
          provider: new appCheckMod.ReCaptchaEnterpriseProvider(recaptchaKey),
          isTokenAutoRefreshEnabled: true,
        });
      } catch (err) {
        const code = String((err && err.code) || "");
        const msg = String((err && err.message) || "");
        if (!code.includes("already-initialized") && !msg.toLowerCase().includes("already initialized")) {
          const wrapped = new Error("App Check initialization failed.");
          wrapped.code = code || "app-check/init-failed";
          wrapped.cause = err;
          throw wrapped;
        }
      }
    }

    this._db = firestoreMod.getFirestore(app);
    this._firestoreMod = firestoreMod;
    return { db: this._db, firestore: this._firestoreMod };
  }

  _buildDebugState() {
    if (!this._getDebugState) return null;
    try {
      const raw = this._getDebugState();
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
      const entries = Object.entries(raw).slice(0, MAX_DEBUG_KEYS);
      const out = {};
      for (const [k, v] of entries) {
        if (typeof v === "number") {
          out[k] = Number.isFinite(v) ? v : null;
        } else if (v === null || typeof v === "string" || typeof v === "boolean") {
          out[k] = v;
        } else {
          try {
            out[k] = JSON.parse(JSON.stringify(v, (_key, val) => (typeof val === "number" && !Number.isFinite(val) ? null : val)));
          } catch {
            out[k] = null;
          }
        }
      }
      return out;
    } catch {
      return null;
    }
  }

  async _handleSubmit(event) {
    event.preventDefault();
    if (this._isSubmitting) return;

    const hostAppSlug = (this.getAttribute("app") || "").trim();
    const selectedCategory = this.shadowRoot.querySelector("#category").value;
    const isWidgetFeedback = selectedCategory === "form-feedback";
    const appSlug = isWidgetFeedback ? "feedback-system" : hostAppSlug;
    const globalBuild =
      typeof window !== "undefined" && window.__APP_BUILD__ !== undefined
        ? window.__APP_BUILD__
        : null;
    const globalVersion =
      globalBuild && typeof globalBuild === "object"
        ? globalBuild.appVersion || globalBuild.version || ""
        : "";
    const globalBuildSha =
      typeof globalBuild === "string"
        ? globalBuild
        : globalBuild && typeof globalBuild === "object"
          ? globalBuild.buildSha || globalBuild.sha || ""
          : "";
    const versionAttr = this.hasAttribute("data-app-version")
      ? this.getAttribute("data-app-version")
      : this.hasAttribute("version")
        ? this.getAttribute("version")
        : globalVersion;
    const version = (versionAttr || "1.0.0").trim().slice(0, 32);
    const buildShaRaw = (
      this.hasAttribute("data-build-sha")
        ? this.getAttribute("data-build-sha")
        : globalBuildSha
    || "").trim();
    const buildSha = BUILD_SHA_RE.test(buildShaRaw) ? buildShaRaw : "";
    const categoryHint = isWidgetFeedback ? "polish" : selectedCategory;
    this._stopVoiceInput();
    const rawText = this.shadowRoot.querySelector("#rawText").value.trim().slice(0, MAX_RAW_TEXT);
    const authorHint = this.shadowRoot.querySelector("#authorHint").value.trim().slice(0, 32);

    if (!appSlug || !rawText) {
      this._showToast("Please enter feedback details.");
      return;
    }

    const submitBtn = this.shadowRoot.querySelector(".submit");
    this._isSubmitting = true;
    submitBtn.disabled = true;

    try {
      const { db, firestore } = await this._ensureFirestore();
      const payload = {
        app: appSlug,
        version,
        status: "raw",
        rawText,
        categoryHint,
        pageUrl: window.location.href.slice(0, 500),
        referrer: (document.referrer || "").slice(0, 500),
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        userAgent: (navigator.userAgent || "").slice(0, 300),
        locale: (navigator.language || "en").slice(0, 16),
        debugState: this._buildDebugState(),
        consoleErrors: this._consoleErrors.length ? [...this._consoleErrors] : null,
        telemetry: this._buildTelemetry(),
        isOwnerVerified: false,
        createdAt: firestore.serverTimestamp(),
      };
      if (buildSha) {
        payload.buildSha = buildSha;
      }
      if (authorHint) {
        payload.authorHint = authorHint;
      }
      if (this._screenshot) {
        payload.screenshot = { ...this._screenshot };
      }

      let docRef;
      try {
        docRef = await firestore.addDoc(firestore.collection(db, "feedback_items"), payload);
      } catch (firstErr) {
        const firstCode = String((firstErr && firstErr.code) || "").toLowerCase();
        const shouldRefreshToken =
          this._appCheck &&
          this._appCheckMod &&
          typeof this._appCheckMod.getToken === "function" &&
          (firstCode.startsWith("app-check/") ||
            firstCode.includes("permission-denied") ||
            firstCode.includes("unauthenticated"));
        if (!shouldRefreshToken) throw firstErr;
        await this._appCheckMod.getToken(this._appCheck, true);
        docRef = await firestore.addDoc(firestore.collection(db, "feedback_items"), payload);
      }
      try {
        localStorage.removeItem(`fb_draft_${hostAppSlug || "default"}`);
      } catch {}
      const rawId = docRef && typeof docRef.id === "string" ? docRef.id.trim() : "";
      const refId = rawId ? rawId.slice(0, REF_ID_LEN) : "";
      this._addHistoryEntry({
        id: rawId || `local-${Date.now()}`,
        submittedAt: new Date().toISOString(),
        text: rawText,
        category: categoryHint || "",
        hasScreenshot: Boolean(this._screenshot),
        status: "submitted",
        disputed: false,
        seenNotification: true,
      });
      const rememberEl = this.shadowRoot.querySelector("#rememberName");
      const shouldRemember = Boolean(rememberEl ? rememberEl.checked : this._rememberName);
      this._saveRememberedName(shouldRemember, authorHint);
      this.shadowRoot.querySelector("form").reset();
      if (shouldRemember) {
        this._applyRememberedName();
      }
      this._clearScreenshot();
      this.shadowRoot.querySelector("#charCount").textContent = `0 / ${MAX_RAW_TEXT}`;
      this._showConfirmation(refId);
    } catch (err) {
      const code = String((err && err.code) || "").toLowerCase();
      const msg = String((err && err.message) || "").toLowerCase();
      console.error("[feedback-widget]", code || "(no code)", err);
      const isAppCheckError =
        code.startsWith("app-check/") ||
        msg.includes("app check") ||
        msg.includes("app-check") ||
        msg.includes("recaptcha");
      const isPermissionError =
        code.includes("permission-denied") ||
        code.includes("unauthenticated");
      try {
        localStorage.setItem(`fb_draft_${hostAppSlug || "default"}`, rawText);
      } catch {}
      this._showToast(
        isAppCheckError
          ? "Verification failed. Draft saved — please reload and try again."
          : isPermissionError
            ? "Submission blocked (permission denied). Draft saved — please reload and try again."
            : "Could not submit feedback. Draft saved — please try again."
      );
    } finally {
      this._isSubmitting = false;
      submitBtn.disabled = false;
    }
  }
}

if (!customElements.get("feedback-widget")) {
  customElements.define("feedback-widget", FeedbackWidget);
}
