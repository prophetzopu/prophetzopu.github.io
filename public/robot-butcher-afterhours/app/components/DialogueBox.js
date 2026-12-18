import React from 'react';
import { soundEngine } from '../audio/soundEngine.js';
import { CHARACTERS, CLUES } from '../data/gameData.js';
export const DialogueBox = ({ speaker, text, choices, canContinue, investigationActive, settings, toastClue, revealNonce, onTypingChange, onAdvance, onChoose, onQuickSave, onQuickLoad, hasQuickSave }) => {
    const [revealedCount, setRevealedCount] = React.useState(0);
    const fullLength = text.length;
    const isTyping = revealedCount < fullLength;
    React.useEffect(() => {
        onTypingChange(isTyping);
    }, [isTyping, onTypingChange]);
    React.useEffect(() => {
        if (revealNonce > 0) {
            setRevealedCount(fullLength);
        }
    }, [revealNonce, fullLength]);
    React.useEffect(() => {
        if (settings.textSpeed === 'instant') {
            setRevealedCount(fullLength);
            return;
        }
        setRevealedCount(0);
        if (fullLength === 0)
            return;
        const stepMs = settings.textSpeed === 'fast' ? 10 : 18;
        const timer = window.setInterval(() => {
            setRevealedCount((prev) => {
                const next = Math.min(fullLength, prev + 2);
                if (next < fullLength) {
                    soundEngine.playVoiceBlip(speaker);
                }
                return next;
            });
        }, stepMs);
        return () => window.clearInterval(timer);
    }, [text, speaker, fullLength, settings.textSpeed]);
    const handleBoxClick = () => {
        if (investigationActive)
            return;
        soundEngine.unlock();
        if (isTyping) {
            setRevealedCount(fullLength);
            return;
        }
        if (choices.length === 0 && canContinue) {
            soundEngine.playSfx('click');
            onAdvance();
        }
    };
    const speakerMeta = CHARACTERS[speaker];
    const isNarrator = speaker === 'NARRATOR' || !speaker;
    const displayText = text.slice(0, revealedCount);
    const isCoarsePointer = typeof window !== 'undefined' &&
        window.matchMedia('(pointer: coarse)').matches;
    return (React.createElement("section", { className: "vn-dialogue-dock" },
        toastClue && (React.createElement("div", { className: "clue-toast", role: "status" },
            CLUES[toastClue].icon,
            " ",
            React.createElement("strong", null, "CLUE UNLOCKED:"),
            " ",
            CLUES[toastClue].title)),
        choices.length > 0 && !isTyping && !investigationActive && (React.createElement("div", { className: "choices-stack", role: "list", "aria-label": "Dialogue Choices" }, choices.map((ch, idx) => (React.createElement("button", { key: ch.index, type: "button", className: "vn-choice-btn", onClick: () => {
                soundEngine.unlock();
                soundEngine.playSfx('choice');
                onChoose(ch.index);
            } },
            React.createElement("span", { className: "choice-key" }, idx + 1),
            React.createElement("span", { className: "choice-label" }, ch.text),
            ch.hint && React.createElement("span", { className: "choice-hint" }, ch.hint)))))),
        React.createElement("div", { className: `dialogue-panel ${isNarrator ? 'is-narrator' : ''}`, onClick: handleBoxClick },
            !isNarrator && (React.createElement("div", { className: "speaker-tag", style: {
                    borderColor: speakerMeta ? speakerMeta.color : 'var(--ui-accent-hover)',
                    color: speakerMeta ? speakerMeta.color : 'var(--ui-accent-hover)'
                } }, speaker)),
            React.createElement("div", { className: "dialogue-text" },
                investigationActive
                    ? 'Inspect the highlighted objects in the scene above to uncover clues.'
                    : displayText,
                !isTyping && choices.length === 0 && canContinue && !investigationActive && (React.createElement("span", { className: "continue-caret", "aria-hidden": "true" }, "\u25BC"))),
            React.createElement("div", { className: "dialogue-footer", onClick: (e) => e.stopPropagation() },
                React.createElement("span", { className: "footer-hint" }, investigationActive
                    ? 'Investigation Mode'
                    : isTyping
                        ? isCoarsePointer
                            ? 'Tap to reveal'
                            : 'Click or [Space] to reveal'
                        : choices.length > 0
                            ? isCoarsePointer
                                ? 'Tap a choice'
                                : 'Choose a path [1-4]'
                            : isCoarsePointer
                                ? 'Tap anywhere to continue'
                                : 'Click or [Space] to continue'),
                React.createElement("div", { className: "quick-btns" },
                    React.createElement("button", { type: "button", className: "mini-link-btn", onClick: onQuickSave }, "Q.SAVE"),
                    React.createElement("button", { type: "button", className: "mini-link-btn", disabled: !hasQuickSave, onClick: onQuickLoad }, "Q.LOAD"))))));
};
