import React from 'react';
import { BottomSheet } from './BottomSheet.js';
const SLOT_IDS = ['quicksave', 'slot1', 'slot2', 'slot3', 'slot4', 'slot5', 'slot6'];
export const SaveLoadModal = ({ saves, canSave, onSaveToSlot, onLoadFromSlot, onDeleteSlot, onClose }) => {
    return (React.createElement(BottomSheet, { title: "\uD83D\uDCBE SAVE & LOAD ARCHIVES", ariaLabel: "Save and Load", onClose: onClose },
        React.createElement("div", { className: "save-grid" }, SLOT_IDS.map((slotId) => {
            const data = saves[slotId];
            const label = slotId === 'quicksave'
                ? '⚡ QUICK SAVE'
                : `SLOT 0${slotId.replace('slot', '')}`;
            return (React.createElement("div", { key: slotId, className: `save-slot ${data ? 'filled' : 'empty'}` },
                React.createElement("div", { className: "save-slot-top" },
                    React.createElement("span", { className: "save-slot-name" }, label),
                    data && (React.createElement("span", { className: "save-meta-chip tabular-nums" },
                        data.palette.toUpperCase(),
                        " \u00B7 ",
                        Math.min(100, data.awareness),
                        "%"))),
                data ? (React.createElement(React.Fragment, null,
                    React.createElement("div", { className: "save-chapter" }, data.chapter),
                    React.createElement("div", { className: "save-snippet" },
                        "\"",
                        data.snippet,
                        "\""),
                    React.createElement("div", { className: "save-time tabular-nums" }, data.savedAt))) : (React.createElement("div", { className: "save-empty-msg" }, "Empty memory slot")),
                React.createElement("div", { className: "save-actions" },
                    canSave && (React.createElement("button", { type: "button", className: "hud-btn", onClick: () => onSaveToSlot(slotId) }, data ? 'OVERWRITE' : 'SAVE HERE')),
                    data && (React.createElement(React.Fragment, null,
                        React.createElement("button", { type: "button", className: "hud-btn active", onClick: () => onLoadFromSlot(slotId) }, "LOAD"),
                        React.createElement("button", { type: "button", className: "hud-btn danger destructive-sep", onClick: () => onDeleteSlot(slotId) }, "\u2715 DEL"))))));
        }))));
};
