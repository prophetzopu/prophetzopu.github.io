import React from 'react';
import { BottomSheet } from './BottomSheet.js';
import { CHARACTERS, CLUE_ORDER, CLUES } from '../data/gameData.js';
export const CaseboardModal = ({ vars, onClose }) => {
    const bonds = [
        { name: 'Slicerina', role: 'Prep Ally', val: vars.bond_slicerina, color: CHARACTERS.SLICERINA.color },
        { name: 'Gordy', role: 'Deli Regular', val: vars.bond_gordy, color: CHARACTERS.GORDY.color },
        { name: 'Barnaby', role: 'Escaped Piglet', val: vars.bond_barnaby, color: CHARACTERS.BARNABY.color },
        { name: 'Clerk Clara', role: 'Intake Auditor', val: vars.bond_clara, color: CHARACTERS['CLERK CLARA'].color }
    ];
    return (React.createElement(BottomSheet, { title: "\uD83D\uDDC2\uFE0F CASEBOARD & ALLIANCES", ariaLabel: "Caseboard", onClose: onClose },
        React.createElement("div", { className: "caseboard-section" },
            React.createElement("h3", null, "UNIT-B0B TELEMETRY"),
            React.createElement("div", { className: "telemetry-summary" },
                React.createElement("div", { className: "tele-box tabular-nums" },
                    React.createElement("span", null, "AWARENESS"),
                    React.createElement("strong", null,
                        Math.min(100, vars.awareness),
                        "%")),
                React.createElement("div", { className: "tele-box tabular-nums" },
                    React.createElement("span", null, "SUSPICION"),
                    React.createElement("strong", null, vars.suspicion)),
                React.createElement("div", { className: "tele-box" },
                    React.createElement("span", null, "PERSONAL CREED"),
                    React.createElement("strong", null, vars.b0b_creed.toUpperCase())))),
        React.createElement("div", { className: "caseboard-section" },
            React.createElement("h3", null, "RELATIONSHIP BONDS"),
            React.createElement("div", { className: "bond-grid" }, bonds.map((b) => (React.createElement("div", { key: b.name, className: "bond-card", style: { borderColor: b.color } },
                React.createElement("div", { className: "bond-name", style: { color: b.color } }, b.name),
                React.createElement("div", { className: "bond-role" }, b.role),
                React.createElement("div", { className: "bond-score tabular-nums" },
                    "Trust: ",
                    React.createElement("strong", null, b.val > 0 ? `+${b.val}` : b.val))))))),
        React.createElement("div", { className: "caseboard-section" },
            React.createElement("h3", null, "COLLECTED EVIDENCE"),
            React.createElement("div", { className: "clue-grid" }, CLUE_ORDER.map((cid) => {
                const def = CLUES[cid];
                const found = Boolean(vars[cid]);
                return (React.createElement("div", { key: cid, className: `clue-card ${found ? 'found' : 'missing'}` },
                    React.createElement("div", { className: "clue-card-title" },
                        React.createElement("span", null, found ? def.icon : '🔒'),
                        React.createElement("span", null, found ? def.title : 'UNDISCOVERED CLUE')),
                    React.createElement("div", { className: "clue-card-desc" }, found ? def.description : `Hint: ${def.actHint}`)));
            })))));
};
