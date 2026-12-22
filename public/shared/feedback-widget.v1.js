/**
 * Drop-in cross-project feedback Web Component (<feedback-widget>).
 *
 * Attributes:
 *   app               (required) Registered app slug in app-registry.json
 *   version           (optional) App version string (default: "1.0.0", max 32 chars)
 *   firebase-config   (optional) JSON override for Firebase web config (defaults to cross-project-feedback)
 *   recaptcha-key     (optional) reCAPTCHA Enterprise site key for Firebase App Check
 *   position          (optional) "bottom-right" | "bottom-left" (default: "bottom-right")
 *
 * Optional JS property:
 *   el.getDebugState = () => ({ ... }); // max 50 keys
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
    this._isOpen = false;
    this._isSubmitting = false;
    this._getDebugState = null;
    this._db = null;
    this._firestoreMod = null;
    this._initConsoleCapture();
  }

  set getDebugState(fn) {
    this._getDebugState = typeof fn === "function" ? fn : null;
  }

  get getDebugState() {
    return this._getDebugState;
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
    form.addEventListener("submit", (e) => this._handleSubmit(e));
  }

  _toggle(open) {
    this._isOpen = open;
    const panel = this.shadowRoot.querySelector(".panel");
    panel.classList.toggle("open", open);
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
    const version = (this.getAttribute("version") || "1.0.0").trim().slice(0, 32);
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
        isOwnerVerified: false,
        createdAt: firestore.serverTimestamp(),
      };
      if (authorHint) {
        payload.authorHint = authorHint;
      }

      await firestore.addDoc(firestore.collection(db, "feedback_items"), payload);
      this.shadowRoot.querySelector("form").reset();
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
