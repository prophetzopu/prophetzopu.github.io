import React from 'react';
const SHADER_LABELS = {
    cel: '✒️ CEL',
    crt: '📺 CRT',
    halftone: '🗞️ COMIC'
};
export const TopBar = ({ chapter, palette, vars, canRollback, autoPlay, settings, clueCount, onRollback, onToggleAuto, onCycleShader, onToggleMusic, onOpenCaseboard, onOpenHistory, onOpenSaveLoad, onReturnTitle }) => {
    const suspicionClamped = Math.max(0, Math.min(5, vars.suspicion));
    return (React.createElement("header", { className: "vn-topbar" },
        React.createElement("div", { className: "topbar-left" },
            React.createElement("div", { className: "chapter-pill" }, chapter),
            React.createElement("div", { className: "telemetry-row" },
                React.createElement("span", { className: "stat-chip tabular-nums" },
                    "AWARENESS ",
                    React.createElement("strong", null,
                        Math.min(100, vars.awareness),
                        "%")),
                React.createElement("span", { className: "stat-chip tabular-nums", title: "Corporate Suspicion" },
                    "SUSPICION",
                    ' ',
                    React.createElement("span", { className: "pip-row" }, [0, 1, 2, 3, 4].map((idx) => (React.createElement("span", { key: idx, className: `pip ${idx < suspicionClamped ? 'hot' : ''}` }))))),
                React.createElement("span", { className: "palette-chip" }, palette.toUpperCase()))),
        React.createElement("div", { className: "topbar-actions topbar-actions-desktop" },
            React.createElement("button", { type: "button", className: "hud-btn", onClick: onOpenCaseboard, title: "Caseboard & Bonds (C)" },
                "\uD83D\uDDC2\uFE0F CLUES (",
                clueCount,
                "/6)"),
            React.createElement("button", { type: "button", className: "hud-btn", onClick: onOpenHistory, title: "Dialogue Log (H)" }, "\uD83D\uDCDC LOG"),
            React.createElement("button", { type: "button", className: "hud-btn", onClick: onRollback, disabled: !canRollback, title: "Rollback (Z)" }, "\u23EA BACK"),
            React.createElement("button", { type: "button", className: "hud-btn", onClick: onOpenSaveLoad, title: "Save / Load (S)" }, "\uD83D\uDCBE SAVE"),
            React.createElement("button", { type: "button", className: `hud-btn ${autoPlay ? 'active' : ''}`, onClick: onToggleAuto, title: "Toggle Auto-Play (A)" }, autoPlay ? '⏸ AUTO' : '▶ AUTO'),
            React.createElement("button", { type: "button", className: "hud-btn", onClick: onCycleShader, title: "Switch Visual Filter" }, SHADER_LABELS[settings.shader]),
            React.createElement("button", { type: "button", className: "hud-btn", onClick: onToggleMusic, title: "Toggle Music & Audio" }, settings.musicMuted ? '🔇' : '🎵'),
            React.createElement("button", { type: "button", className: "hud-btn danger", onClick: onReturnTitle, title: "Return to Title" }, "\uD83C\uDFE0"))));
};
