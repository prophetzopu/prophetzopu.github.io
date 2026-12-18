import React from 'react';
import { ENDING_ORDER, ENDINGS } from '../data/gameData.js';
const SHADERS = [
    { id: 'cel', label: '✒️ CEL-INK' },
    { id: 'crt', label: '📺 CRT NOIR' },
    { id: 'halftone', label: '🗞️ HALFTONE' }
];
export const TitleScreen = ({ hasSaves, mostRecentSave, unlockedEndings, shader, onSelectShader, onNewGame, onContinueLatest, onOpenLoadModal }) => {
    const [showGallery, setShowGallery] = React.useState(false);
    return (React.createElement("div", { className: "title-screen" },
        React.createElement("div", { className: "title-backdrop", "aria-hidden": "true" },
            React.createElement("div", { className: "title-half title-half-noir" }),
            React.createElement("div", { className: "title-half title-half-clover" })),
        React.createElement("div", { className: "title-card" },
            React.createElement("div", { className: "title-eyebrow" }, "SIBLING VISUAL NOVEL & NARRATIVE ADVENTURE"),
            React.createElement("h1", { className: "title-logo" },
                "CLEAVER ",
                React.createElement("span", { className: "title-to" }, "TO"),
                " CLOVER"),
            React.createElement("div", { className: "title-sub" }, "AFTERHOURS"),
            React.createElement("p", { className: "title-blurb" },
                "A branching noir-to-pastoral mystery starring ",
                React.createElement("strong", null, "UNIT-B0B"),
                ". Inspect counter evidence, build fragile alliances, decrypt your own conscience, and decide what becomes of Happy Cleaver Deli across ",
                React.createElement("strong", null, "4 distinct endings"),
                "."),
            React.createElement("div", { className: "title-filter-row", role: "group", "aria-label": "Visual Shader Filter" }, SHADERS.map((s) => (React.createElement("button", { key: s.id, type: "button", className: `chip-btn ${shader === s.id ? 'active' : ''}`, onClick: () => onSelectShader(s.id) }, s.label)))),
            React.createElement("div", { className: "title-actions" },
                React.createElement("button", { type: "button", className: "primary-btn", onClick: onNewGame }, "\uD83E\uDD69 CLOCK IN \u2014 NEW SHIFT"),
                mostRecentSave && (React.createElement("button", { type: "button", className: "secondary-btn", onClick: onContinueLatest },
                    "\u25B6 CONTINUE (",
                    mostRecentSave.chapter.split('—')[0].trim(),
                    ")")),
                hasSaves && (React.createElement("button", { type: "button", className: "secondary-btn", onClick: onOpenLoadModal }, "\uD83D\uDCBE LOAD SAVE SLOT")),
                React.createElement("button", { type: "button", className: "secondary-btn", onClick: () => setShowGallery((prev) => !prev) },
                    "\uD83C\uDFC6 ENDING GALLERY (",
                    unlockedEndings.length,
                    " / ",
                    ENDING_ORDER.length,
                    ")")),
            showGallery && (React.createElement("div", { className: "gallery-grid" }, ENDING_ORDER.map((eid) => {
                const def = ENDINGS[eid];
                const unlocked = unlockedEndings.includes(eid);
                return (React.createElement("div", { key: eid, className: `gallery-card ${unlocked ? 'unlocked' : 'locked'}`, style: unlocked ? { borderColor: def.accent } : undefined },
                    React.createElement("div", { className: "gallery-badge", style: unlocked ? { color: def.accent } : undefined }, unlocked ? def.badge : '🔒 UNDISCOVERED'),
                    React.createElement("div", { className: "gallery-title" }, unlocked ? def.title : '???'),
                    React.createElement("div", { className: "gallery-desc" }, unlocked ? def.description : 'Reach this branch in Afterhours to unlock.')));
            }))),
            React.createElement("div", { className: "title-footnote" },
                React.createElement("span", { className: "desktop-only" },
                    "Shortcuts: ",
                    React.createElement("code", null, "Space"),
                    " Advance \u00B7 ",
                    React.createElement("code", null, "1-4"),
                    " Choose \u00B7 ",
                    React.createElement("code", null, "Z"),
                    ' ',
                    "Rollback \u00B7 ",
                    React.createElement("code", null, "C"),
                    " Caseboard \u00B7 ",
                    React.createElement("code", null, "S"),
                    " Save/Load \u00B7 ",
                    React.createElement("code", null, "H"),
                    " Log"),
                React.createElement("span", { className: "mobile-only" }, "Touch: Tap anywhere to advance \u00B7 Swipe right to roll back \u00B7 Tap \u2630 MENU for log & filters")))));
};
