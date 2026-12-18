import React from 'react';
import { soundEngine } from '../audio/soundEngine.js';
import { CLUES, INVESTIGATIONS } from '../data/gameData.js';
const LOGIC_GATES = [
    { id: 'g1', label: 'GATE 01 :: MEAT == LIVING BEINGS' },
    { id: 'g2', label: 'GATE 02 :: CUSTOMERS != INVENTORY' },
    { id: 'g3', label: 'GATE 03 :: PURGE OBEDIENCE.SYS' }
];
export const InvestigationLayer = ({ sceneId, onApplyUpdates, onFinish }) => {
    const config = INVESTIGATIONS[sceneId];
    const [inspectedIds, setInspectedIds] = React.useState([]);
    const [activeNote, setActiveNote] = React.useState(null);
    const [unlockedGates, setUnlockedGates] = React.useState([]);
    React.useEffect(() => {
        setInspectedIds([]);
        setActiveNote(null);
        setUnlockedGates([]);
    }, [sceneId]);
    const handleHotspotClick = (hs) => {
        soundEngine.unlock();
        soundEngine.playSfx(hs.sfx ?? 'click');
        setActiveNote({ label: hs.label, text: hs.inspectionText, clueId: hs.clueId });
        if (!inspectedIds.includes(hs.id)) {
            setInspectedIds((prev) => [...prev, hs.id]);
            onApplyUpdates(hs.varUpdates ?? {}, `${hs.label}: ${hs.inspectionText}`, hs.clueId);
        }
    };
    const toggleGate = (gateId) => {
        soundEngine.unlock();
        soundEngine.playSfx('spark');
        setUnlockedGates((prev) => prev.includes(gateId) ? prev : [...prev, gateId]);
    };
    const hotspotsDone = inspectedIds.length >= config.minHotspots;
    const gatesDone = !config.requiresMirrorGates || unlockedGates.length === LOGIC_GATES.length;
    const canProceed = hotspotsDone && gatesDone;
    return (React.createElement("div", { className: "investigation-overlay", role: "region", "aria-label": config.title },
        React.createElement("div", { className: "inv-header" },
            React.createElement("div", null,
                React.createElement("div", { className: "inv-title" },
                    "\uD83D\uDD0D ",
                    config.title),
                React.createElement("div", { className: "inv-sub tabular-nums" },
                    config.subtitle,
                    " (",
                    inspectedIds.length,
                    "/",
                    config.minHotspots,
                    " inspected)"))),
        React.createElement("div", { className: "inv-hotspot-field" }, config.hotspots.map((hs) => {
            const done = inspectedIds.includes(hs.id);
            return (React.createElement("button", { key: hs.id, type: "button", className: `hotspot-pin ${done ? 'inspected' : ''}`, style: {
                    left: `${hs.xPct}%`,
                    top: `${hs.yPct}%`,
                    width: `${hs.wPct}%`,
                    height: `${hs.hPct}%`
                }, onClick: () => handleHotspotClick(hs) },
                React.createElement("span", { className: "hotspot-badge" },
                    done ? '✓' : '🔎',
                    " ",
                    hs.label)));
        })),
        config.requiresMirrorGates && hotspotsDone && (React.createElement("div", { className: "mirror-gates-card" },
            React.createElement("div", { className: "gates-title" }, "\uD83D\uDD13 DECRYPT SUPPRESSED LOGIC GATES"),
            React.createElement("div", { className: "gates-sub" }, "Toggle all 3 corporate locks to override OBEDIENCE.SYS:"),
            React.createElement("div", { className: "gates-list" }, LOGIC_GATES.map((gt) => {
                const open = unlockedGates.includes(gt.id);
                return (React.createElement("button", { key: gt.id, type: "button", className: `gate-btn ${open ? 'open' : ''}`, onClick: () => toggleGate(gt.id) },
                    open ? '🔓 [DECRYPTED]' : '🔒 [LOCKED]',
                    " ",
                    gt.label));
            })))),
        activeNote && (React.createElement("div", { className: "inv-note-card" },
            React.createElement("div", { className: "inv-note-header" },
                React.createElement("div", { className: "inv-note-title" },
                    activeNote.label,
                    activeNote.clueId && (React.createElement("span", { className: "inv-clue-tag" },
                        CLUES[activeNote.clueId].icon,
                        " CLUE LOGGED: ",
                        CLUES[activeNote.clueId].shortLabel))),
                React.createElement("button", { type: "button", className: "inv-note-close", onClick: () => setActiveNote(null), "aria-label": "Close inspection note" }, "\u2715")),
            React.createElement("div", { className: "inv-note-body" }, activeNote.text))),
        canProceed && (React.createElement("div", { className: "inv-bottom-bar" },
            React.createElement("button", { type: "button", className: "primary-btn inv-proceed-btn", onClick: () => {
                    soundEngine.playSfx('choice');
                    onFinish();
                } }, "PROCEED \u25B6")))));
};
