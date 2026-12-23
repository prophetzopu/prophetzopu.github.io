/**
 * Drop-in cross-project feedback Web Component (<feedback-widget>).
 *
 * Attributes:
 *   app               (required) Registered app slug in app-registry.json
 *   version           (optional) App version string (default: "1.0.0", max 32 chars)
 *   data-app-version  (optional) Same as version; takes precedence when both are set (max 32 chars)
 *   data-build-sha    (optional) Rolling build ID / git commit SHA (7-40 hex chars)
 *   firebase-config   (optional) JSON override for Firebase web config (defaults to cross-project-feedback)
 *   recaptcha-key     (optional) reCAPTCHA Enterprise site key for Firebase App Check
 *   position          (optional) "bottom-right" | "bottom-left" (default: "bottom-right")
 *   allow-screenshots      (optional) "true" | "false" (default: "true"). Hides canvas snapshot when "false".
 *   data-allow-screenshots (optional) Same as allow-screenshots; takes precedence when both are set.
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

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

class FeedbackWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._consoleErrors = [];
    this._webglContextLost = false;
    this._isOpen = false;
    this._isSubmitting = false;
    this._getDebugState = null;
    this._allowScreenshots = null;
    this._screenshot = null;
    this._screenshotPreviewUrl = null;
    this._db = null;
    this._firestoreMod = null;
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
    this._render();
    this._bindEvents();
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
          cursor: pointer;
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
          touch-action: manipulation;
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
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }
        .title {
          font-size: 15px;
          font-weight: 700;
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
          justify-content: space-between;
          font-size: 11px;
          color: #94a3b8;
          margin-top: 4px;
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
      <button class="fab" type="button" aria-label="Send feedback">Feedback</button>
      <div class="panel" role="dialog" aria-label="Send feedback">
        <div class="header">
          <span class="title">Send Feedback</span>
          <button class="close" type="button" aria-label="Close">&times;</button>
        </div>
        <form>
          <label for="category">Category</label>
          <select id="category" name="category">
            <option value="bug">Bug</option>
            <option value="polish">Polish</option>
            <option value="idea">Idea</option>
          </select>

          <label for="rawText">Details</label>
          <textarea id="rawText" name="rawText" maxlength="${MAX_RAW_TEXT}" required placeholder="Describe what happened or what could be better..."></textarea>
          <div class="meta">
            <span id="appLabel">${escapeHtml(this.getAttribute("app") || "unknown")}</span>
            <span id="charCount">0 / ${MAX_RAW_TEXT}</span>
          </div>

          <label for="authorHint">Name (optional)</label>
          <input id="authorHint" name="authorHint" maxlength="32" placeholder="Optional" />

          <div class="snapshot-section" id="snapshotSection">
            <button class="snapshot-btn" id="snapshotBtn" type="button">Attach canvas snapshot</button>
            <div class="snapshot-status" id="snapshotStatus" role="status" aria-live="polite"></div>
            <div class="snapshot-preview" id="snapshotPreview">
              <img class="snapshot-thumb" id="snapshotThumb" alt="Canvas snapshot preview" />
              <span class="snapshot-meta" id="snapshotMeta"></span>
              <button class="snapshot-remove" id="snapshotRemove" type="button">Remove</button>
            </div>
          </div>

          <button class="submit" type="submit">Submit Feedback</button>
        </form>
      </div>
      <div class="toast" role="status" aria-live="polite"></div>
    `;
  }

  _bindEvents() {
    const fab = this.shadowRoot.querySelector(".fab");
    const closeBtn = this.shadowRoot.querySelector(".close");
    const form = this.shadowRoot.querySelector("form");
    const textarea = this.shadowRoot.querySelector("#rawText");
    const charCount = this.shadowRoot.querySelector("#charCount");

    fab.addEventListener("click", () => this._toggle(true));
    closeBtn.addEventListener("click", () => this._toggle(false));
    textarea.addEventListener("input", () => {
      charCount.textContent = `${textarea.value.length} / ${MAX_RAW_TEXT}`;
    });
    const snapshotBtn = this.shadowRoot.querySelector("#snapshotBtn");
    const snapshotRemove = this.shadowRoot.querySelector("#snapshotRemove");
    if (snapshotBtn) {
      snapshotBtn.addEventListener("click", () => this._captureCanvasSnapshot());
    }
    if (snapshotRemove) {
      snapshotRemove.addEventListener("click", () => this._clearScreenshot());
    }
    form.addEventListener("submit", (e) => this._handleSubmit(e));
    this._updateSnapshotVisibility();
  }

  _toggle(open) {
    this._isOpen = open;
    const panel = this.shadowRoot.querySelector(".panel");
    panel.classList.toggle("open", open);
    if (open) {
      this._updateSnapshotVisibility();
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

  _updateSnapshotVisibility() {
    const section = this.shadowRoot && this.shadowRoot.querySelector("#snapshotSection");
    if (!section) return;
    const show = this._allowsScreenshots() && Boolean(this._findPrimaryCanvas());
    section.classList.toggle("visible", show);
  }

  _setSnapshotStatus(message) {
    const el = this.shadowRoot && this.shadowRoot.querySelector("#snapshotStatus");
    if (!el) return;
    el.textContent = String(message ?? "");
    el.classList.toggle("visible", Boolean(message));
  }

  _clearScreenshot() {
    if (this._screenshotPreviewUrl) {
      try {
        URL.revokeObjectURL(this._screenshotPreviewUrl);
      } catch {
        // Ignore revoke errors.
      }
      this._screenshotPreviewUrl = null;
    }
    this._screenshot = null;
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

  async _captureCanvasSnapshot() {
    if (!this._allowsScreenshots()) return;
    const source = this._findPrimaryCanvas();
    if (!source || !source.width || !source.height) {
      this._setSnapshotStatus("No active canvas found to capture.");
      return;
    }

    this._setSnapshotStatus("");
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

      let blob = null;
      let mimeType = "image/webp";
      for (const quality of SNAPSHOT_QUALITIES) {
        blob = await this._canvasToBlob(offscreen, "image/webp", quality);
        if (!blob || blob.type !== "image/webp") {
          mimeType = "image/jpeg";
          blob = await this._canvasToBlob(offscreen, "image/jpeg", quality);
        } else {
          mimeType = "image/webp";
        }
        if (blob && blob.size <= MAX_SNAPSHOT_BYTES) break;
      }

      if (!blob || blob.size === 0) {
        this._setSnapshotStatus("Could not capture canvas snapshot.");
        return;
      }
      if (blob.size > MAX_IMAGE_BYTES) {
        this._setSnapshotStatus("Snapshot exceeds the 5 MiB limit and was not attached.");
        return;
      }

      const dataBase64 = await this._blobToBase64(blob);
      this._clearScreenshot();
      this._screenshot = {
        mimeType,
        sizeBytes: blob.size,
        dataBase64,
      };
      this._screenshotPreviewUrl = URL.createObjectURL(blob);

      const preview = this.shadowRoot.querySelector("#snapshotPreview");
      const thumb = this.shadowRoot.querySelector("#snapshotThumb");
      const meta = this.shadowRoot.querySelector("#snapshotMeta");
      if (thumb) thumb.src = this._screenshotPreviewUrl;
      if (meta) {
        const kb = Math.max(1, Math.round(blob.size / 1024));
        meta.textContent = `${targetW}x${targetH} · ${kb} KB`;
      }
      if (preview) preview.classList.add("visible");
    } catch {
      this._clearScreenshot();
      this._setSnapshotStatus(
        "Unable to capture canvas snapshot (it may contain cross-origin content)."
      );
    }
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
    const recaptchaKey = this.getAttribute("recaptcha-key");
    if (recaptchaKey) {
      const appCheckMod = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app-check.js");
      appCheckMod.initializeAppCheck(app, {
        provider: new appCheckMod.ReCaptchaEnterpriseProvider(recaptchaKey),
        isTokenAutoRefreshEnabled: true,
      });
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
      return Object.fromEntries(entries);
    } catch {
      return null;
    }
  }

  async _handleSubmit(event) {
    event.preventDefault();
    if (this._isSubmitting) return;

    const appSlug = (this.getAttribute("app") || "").trim();
    const versionAttr = this.hasAttribute("data-app-version")
      ? this.getAttribute("data-app-version")
      : this.getAttribute("version");
    const version = (versionAttr || "1.0.0").trim().slice(0, 32);
    const buildShaRaw = (this.getAttribute("data-build-sha") || "").trim();
    const buildSha = BUILD_SHA_RE.test(buildShaRaw) ? buildShaRaw : "";
    const categoryHint = this.shadowRoot.querySelector("#category").value;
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

      await firestore.addDoc(firestore.collection(db, "feedback_items"), payload);
      this.shadowRoot.querySelector("form").reset();
      this._clearScreenshot();
      this.shadowRoot.querySelector("#charCount").textContent = `0 / ${MAX_RAW_TEXT}`;
      this._toggle(false);
      this._showToast("Thanks! Feedback submitted.");
    } catch (err) {
      console.error("[feedback-widget]", err);
      this._showToast("Could not submit feedback. Please try again.");
    } finally {
      this._isSubmitting = false;
      submitBtn.disabled = false;
    }
  }
}

if (!customElements.get("feedback-widget")) {
  customElements.define("feedback-widget", FeedbackWidget);
}
