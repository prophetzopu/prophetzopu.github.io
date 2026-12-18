import React from 'react';
import { CLUE_ORDER, ENDING_ORDER, ENDINGS } from '../data/gameData.js';
export const EndingScreen = ({ endingId, vars, unlockedEndings, canRollback, onRollback, onNewGame, onReturnTitle }) => {
    const def = ENDINGS[endingId];
    const cluesFound = CLUE_ORDER.filter((cid) => Boolean(vars[cid])).length;
    return (React.createElement("div", { className: "ending-overlay", role: "dialog", "aria-modal": "true", "aria-label": def.title },
        React.createElement("div", { className: "ending-card", style: { borderColor: def.accent } },
            React.createElement("div", { className: "ending-badge", style: { color: def.accent } }, def.badge),
            React.createElement("h2", { className: "ending-title" }, def.title),
            React.createElement("div", { className: "ending-subtitle" }, def.subtitle),
            React.createElement("p", { className: "ending-desc" }, def.description),
            React.createElement("div", { className: "ending-stats tabular-nums" },
                React.createElement("div", null,
                    React.createElement("span", null, "Awareness"),
                    React.createElement("strong", null,
                        Math.min(100, vars.awareness),
                        "%")),
                React.createElement("div", null,
                    React.createElement("span", null, "Clues Found"),
                    React.createElement("strong", null,
                        cluesFound,
                        " / ",
                        CLUE_ORDER.length)),
                React.createElement("div", null,
                    React.createElement("span", null, "Creed"),
                    React.createElement("strong", null, vars.b0b_creed.toUpperCase())),
                React.createElement("div", null,
                    React.createElement("span", null, "Gallery"),
                    React.createElement("strong", null,
                        unlockedEndings.length,
                        " / ",
                        ENDING_ORDER.length))),
            React.createElement("div", { className: "ending-actions" },
                canRollback && (React.createElement("button", { type: "button", className: "secondary-btn", onClick: onRollback }, "\u23EA ROLLBACK TO EXPLORE OTHER BRANCHES")),
                React.createElement("button", { type: "button", className: "primary-btn", onClick: onNewGame }, "\uD83C\uDF31 PLAY NEW SHIFT"),
                React.createElement("button", { type: "button", className: "secondary-btn", onClick: onReturnTitle }, "\uD83C\uDFE0 TITLE & GALLERY")))));
};
