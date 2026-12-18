import React from 'react';
import { soundEngine } from './audio/soundEngine.js';
import { BottomSheet } from './components/BottomSheet.js';
import { CaseboardModal } from './components/CaseboardModal.js';
import { DialogueBox } from './components/DialogueBox.js';
import { EndingScreen } from './components/EndingScreen.js';
import { HistoryModal } from './components/HistoryModal.js';
import { SaveLoadModal } from './components/SaveLoadModal.js';
import { Stage } from './components/Stage.js';
import { TitleScreen } from './components/TitleScreen.js';
import { TopBar } from './components/TopBar.js';
import { CLUE_ORDER } from './data/gameData.js';
import { applyUiThemeVars, installTactileFeedback, installUiDebug, triggerHaptic, UI_THEME } from './ui/uiTheme.js';
import { createInitialSceneState, deleteSaveSlot, InkEngine, loadAllSaves, loadMetaProgress, saveMetaProgress, writeSaveSlot } from './engine/inkRuntime.js';
const HANDEDNESS_KEY = 'ctc_ui_handedness';
const SHADER_NAMES = {
    cel: '✒️ CEL-INK',
    crt: '📺 CRT NOIR',
    halftone: '🗞️ HALFTONE'
};
const INITIAL_VARS = {
    awareness: 0,
    suspicion: 0,
    bond_slicerina: 0,
    bond_gordy: 0,
    bond_barnaby: 0,
    bond_clara: 0,
    clue_receipt: false,
    clue_scanner_log: false,
    clue_daisy_tag: false,
    clue_manifest: false,
    clue_radio: false,
    clue_keycard: false,
    b0b_creed: 'unformed',
    ending_reached: ''
};
export const App = () => {
    const engineRef = React.useRef(null);
    const [loadError, setLoadError] = React.useState(null);
    const [ready, setReady] = React.useState(false);
    const [inGame, setInGame] = React.useState(false);
    const [scene, setScene] = React.useState(createInitialSceneState);
    const [choices, setChoices] = React.useState([]);
    const [vars, setVars] = React.useState(INITIAL_VARS);
    const [canContinue, setCanContinue] = React.useState(false);
    const [canRollback, setCanRollback] = React.useState(false);
    const [history, setHistory] = React.useState([]);
    const [activeModal, setActiveModal] = React.useState('none');
    const [sheetDetent, setSheetDetent] = React.useState('expanded');
    const [autoPlay, setAutoPlay] = React.useState(false);
    const [isTyping, setIsTyping] = React.useState(false);
    const [revealNonce, setRevealNonce] = React.useState(0);
    const [toastClue, setToastClue] = React.useState(null);
    const [statusBanner, setStatusBanner] = React.useState(null);
    const [saves, setSaves] = React.useState(() => loadAllSaves());
    const [meta, setMeta] = React.useState(() => loadMetaProgress());
    const [handedness, setHandedness] = React.useState(() => {
        try {
            return localStorage.getItem(HANDEDNESS_KEY) === 'left' ? 'left' : 'right';
        }
        catch {
            return 'right';
        }
    });
    // Initialize centralized theme variables, tactile feedback, and debug hooks
    React.useEffect(() => {
        applyUiThemeVars();
        installTactileFeedback();
        installUiDebug((h) => {
            setHandedness(h);
            try {
                localStorage.setItem(HANDEDNESS_KEY, h);
            }
            catch {
                // Ignore storage quota errors
            }
        });
    }, []);
    React.useEffect(() => {
        document.documentElement.dataset.handedness = handedness;
    }, [handedness]);
    // Debug panel state listener (collapsed / peek / expanded)
    React.useEffect(() => {
        const onPanelState = (e) => {
            const state = e.detail;
            if (state === 'collapsed') {
                setActiveModal('none');
            }
            else if (state === 'peek' || state === 'expanded') {
                setSheetDetent(state);
                setActiveModal((prev) => (prev === 'none' ? 'menu' : prev));
            }
        };
        window.addEventListener('ui-debug-panel-state', onPanelState);
        return () => window.removeEventListener('ui-debug-panel-state', onPanelState);
    }, []);
    // Idle Auto-Recede / Quiet Mode for non-essential chrome
    React.useEffect(() => {
        const clearIdle = () => {
            if (document.documentElement.dataset.idleRecedeForced !== 'true') {
                delete document.documentElement.dataset.idleRecede;
            }
        };
        if (!inGame || activeModal !== 'none' || choices.length > 0 || scene.pendingInvestigation || scene.ending) {
            clearIdle();
            return;
        }
        let timer = window.setTimeout(() => {
            document.documentElement.dataset.idleRecede = 'true';
        }, UI_THEME.idle.fadeMs);
        const wake = () => {
            clearIdle();
            window.clearTimeout(timer);
            timer = window.setTimeout(() => {
                document.documentElement.dataset.idleRecede = 'true';
            }, UI_THEME.idle.fadeMs);
        };
        window.addEventListener('pointerdown', wake, { passive: true });
        window.addEventListener('keydown', wake, { passive: true });
        return () => {
            window.clearTimeout(timer);
            window.removeEventListener('pointerdown', wake);
            window.removeEventListener('keydown', wake);
        };
    }, [inGame, activeModal, choices.length, scene.pendingInvestigation, scene.ending, scene.text]);
    const toggleHandedness = React.useCallback(() => {
        triggerHaptic('toggle');
        setHandedness((prev) => {
            const next = prev === 'right' ? 'left' : 'right';
            try {
                localStorage.setItem(HANDEDNESS_KEY, next);
            }
            catch {
                // Ignore storage errors
            }
            return next;
        });
    }, []);
    // Sync audio settings on mount / update
    React.useEffect(() => {
        soundEngine.musicMuted = meta.settings.musicMuted;
        soundEngine.sfxMuted = meta.settings.sfxMuted;
        soundEngine.voiceMuted = meta.settings.voiceMuted;
    }, [meta.settings]);
    // Compile Ink story on startup
    React.useEffect(() => {
        let alive = true;
        fetch(new URL('../story/cleaver_to_clover.ink', import.meta.url).href)
            .then((res) => {
            if (!res.ok)
                throw new Error(`HTTP ${res.status} loading Ink script`);
            return res.text();
        })
            .then((inkText) => {
            if (!alive)
                return;
            engineRef.current = new InkEngine(inkText);
            setReady(true);
        })
            .catch((err) => {
            if (!alive)
                return;
            setLoadError(err instanceof Error ? err.message : String(err));
        });
        return () => {
            alive = false;
        };
    }, []);
    const flashBanner = React.useCallback((msg) => {
        setStatusBanner(msg);
        window.setTimeout(() => {
            setStatusBanner((cur) => (cur === msg ? null : cur));
        }, 1900);
    }, []);
    const showClueToast = React.useCallback((cid) => {
        setToastClue(cid);
        window.setTimeout(() => {
            setToastClue((cur) => (cur === cid ? null : cur));
        }, 3200);
    }, []);
    const unlockMeta = React.useCallback((newClues, ending) => {
        if (newClues.length === 0 && !ending)
            return;
        setMeta((prev) => {
            const nextEndings = ending && !prev.unlockedEndings.includes(ending)
                ? [...prev.unlockedEndings, ending]
                : prev.unlockedEndings;
            const nextClues = [...prev.discoveredClues];
            for (const c of newClues) {
                if (!nextClues.includes(c))
                    nextClues.push(c);
            }
            const updated = {
                ...prev,
                unlockedEndings: nextEndings,
                discoveredClues: nextClues
            };
            saveMetaProgress(updated);
            return updated;
        });
    }, []);
    const syncBeat = React.useCallback((res) => {
        const eng = engineRef.current;
        setScene(res.scene);
        setChoices(res.choices);
        setVars(res.vars);
        setCanContinue(res.canContinue);
        setCanRollback(eng ? eng.canRollback : false);
        setHistory(eng ? eng.getHistory() : []);
        soundEngine.setMood(inGame ? res.scene.music : 'silent');
        res.sfx.forEach((s) => soundEngine.playSfx(s));
        if (res.newClues.length > 0) {
            showClueToast(res.newClues[res.newClues.length - 1]);
        }
        unlockMeta(res.newClues, res.scene.ending);
        if (res.choices.length > 0 || res.scene.pendingInvestigation || res.scene.ending) {
            setAutoPlay(false);
        }
    }, [inGame, showClueToast, unlockMeta]);
    React.useEffect(() => {
        if (!inGame) {
            soundEngine.setMood('silent');
        }
        else {
            soundEngine.setMood(scene.music);
        }
    }, [inGame, scene.music]);
    const handleNewGame = React.useCallback(() => {
        if (!engineRef.current)
            return;
        soundEngine.unlock();
        soundEngine.playSfx('choice');
        const res = engineRef.current.startNewGame();
        setInGame(true);
        setActiveModal('none');
        setAutoPlay(false);
        syncBeat(res);
    }, [syncBeat]);
    const handleAdvance = React.useCallback(() => {
        if (!engineRef.current || scene.pendingInvestigation || scene.ending)
            return;
        const res = engineRef.current.advance(true);
        if (res.advanced)
            syncBeat(res);
    }, [scene.pendingInvestigation, scene.ending, syncBeat]);
    const handleChoose = React.useCallback((idx) => {
        if (!engineRef.current)
            return;
        const res = engineRef.current.choose(idx);
        syncBeat(res);
    }, [syncBeat]);
    const handleRollback = React.useCallback(() => {
        if (!engineRef.current)
            return;
        soundEngine.unlock();
        const res = engineRef.current.rollback();
        if (res) {
            soundEngine.playSfx('click');
            setAutoPlay(false);
            syncBeat(res);
        }
    }, [syncBeat]);
    const handleApplyInvestigation = React.useCallback((updates, logText, clueId) => {
        if (!engineRef.current)
            return;
        const updatedVars = engineRef.current.applyInvestigationResult(updates, logText);
        setVars(updatedVars);
        setHistory(engineRef.current.getHistory());
        if (clueId) {
            showClueToast(clueId);
            unlockMeta([clueId], null);
        }
    }, [showClueToast, unlockMeta]);
    const handleFinishInvestigation = React.useCallback(() => {
        if (!engineRef.current)
            return;
        const res = engineRef.current.completeInvestigation();
        syncBeat(res);
    }, [syncBeat]);
    const handleSaveSlot = React.useCallback((slotId) => {
        if (!engineRef.current)
            return;
        soundEngine.unlock();
        soundEngine.playSfx('spark');
        const data = engineRef.current.exportSave(slotId);
        setSaves(writeSaveSlot(data));
        flashBanner(slotId === 'quicksave' ? '⚡ Quick Saved!' : `💾 Saved to ${slotId.toUpperCase()}`);
    }, [flashBanner]);
    const handleLoadSlot = React.useCallback((slotId) => {
        if (!engineRef.current)
            return;
        const slot = saves[slotId];
        if (!slot)
            return;
        soundEngine.unlock();
        soundEngine.playSfx('unlock');
        const res = engineRef.current.loadSave(slot);
        setInGame(true);
        setActiveModal('none');
        setAutoPlay(false);
        syncBeat(res);
        flashBanner(`📂 Loaded ${slotId === 'quicksave' ? 'Quick Save' : slotId.toUpperCase()}`);
    }, [saves, syncBeat, flashBanner]);
    const handleDeleteSlot = React.useCallback((slotId) => {
        soundEngine.playSfx('click');
        setSaves(deleteSaveSlot(slotId));
    }, []);
    const setShader = React.useCallback((shader) => {
        soundEngine.unlock();
        soundEngine.playSfx('click');
        setMeta((prev) => {
            const updated = {
                ...prev,
                settings: { ...prev.settings, shader }
            };
            saveMetaProgress(updated);
            return updated;
        });
    }, []);
    const cycleShader = React.useCallback(() => {
        const order = ['cel', 'crt', 'halftone'];
        const idx = order.indexOf(meta.settings.shader);
        setShader(order[(idx + 1) % order.length]);
    }, [meta.settings.shader, setShader]);
    const toggleMusic = React.useCallback(() => {
        soundEngine.unlock();
        setMeta((prev) => {
            const muted = !prev.settings.musicMuted;
            const updated = {
                ...prev,
                settings: { ...prev.settings, musicMuted: muted, sfxMuted: muted }
            };
            saveMetaProgress(updated);
            return updated;
        });
    }, []);
    // Auto-play progression
    React.useEffect(() => {
        if (!inGame ||
            !autoPlay ||
            isTyping ||
            activeModal !== 'none' ||
            scene.pendingInvestigation ||
            scene.ending ||
            choices.length > 0 ||
            !canContinue) {
            return;
        }
        const timer = window.setTimeout(() => {
            handleAdvance();
        }, meta.settings.autoDelayMs);
        return () => window.clearTimeout(timer);
    }, [
        inGame,
        autoPlay,
        isTyping,
        activeModal,
        scene.pendingInvestigation,
        scene.ending,
        choices.length,
        canContinue,
        meta.settings.autoDelayMs,
        handleAdvance
    ]);
    // Global keyboard shortcuts
    React.useEffect(() => {
        const onKeyDown = (e) => {
            if (!inGame)
                return;
            if (e.key === 'Escape') {
                if (activeModal !== 'none') {
                    setActiveModal('none');
                }
                return;
            }
            if (activeModal !== 'none')
                return;
            if (e.key === 'z' || e.key === 'Z') {
                if (canRollback) {
                    e.preventDefault();
                    handleRollback();
                }
                return;
            }
            if (e.key === 'h' || e.key === 'H') {
                e.preventDefault();
                setActiveModal('history');
                return;
            }
            if (e.key === 'c' || e.key === 'C') {
                e.preventDefault();
                setActiveModal('caseboard');
                return;
            }
            if (e.key === 's' || e.key === 'S') {
                e.preventDefault();
                setActiveModal('save');
                return;
            }
            if (e.key === 'a' || e.key === 'A') {
                e.preventDefault();
                setAutoPlay((prev) => !prev);
                return;
            }
            if (scene.pendingInvestigation || scene.ending)
                return;
            if (e.code === 'Space' || e.code === 'Enter') {
                e.preventDefault();
                soundEngine.unlock();
                if (isTyping) {
                    setRevealNonce((n) => n + 1);
                }
                else if (choices.length === 0 && canContinue) {
                    soundEngine.playSfx('click');
                    handleAdvance();
                }
                return;
            }
            if (!isTyping && choices.length > 0) {
                const num = Number(e.key);
                if (num >= 1 && num <= choices.length) {
                    e.preventDefault();
                    soundEngine.unlock();
                    soundEngine.playSfx('choice');
                    handleChoose(choices[num - 1].index);
                }
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [
        inGame,
        activeModal,
        canRollback,
        scene.pendingInvestigation,
        scene.ending,
        isTyping,
        choices,
        canContinue,
        handleRollback,
        handleAdvance,
        handleChoose
    ]);
    const handleStageTap = React.useCallback(() => {
        if (scene.pendingInvestigation || scene.ending)
            return;
        soundEngine.unlock();
        if (isTyping) {
            setRevealNonce((n) => n + 1);
        }
        else if (choices.length === 0 && canContinue) {
            soundEngine.playSfx('click');
            handleAdvance();
        }
    }, [scene.pendingInvestigation, scene.ending, isTyping, choices.length, canContinue, handleAdvance]);
    const clueCount = CLUE_ORDER.filter((cid) => Boolean(vars[cid])).length;
    const saveValues = Object.values(saves);
    const mostRecentSave = saveValues.length > 0
        ? saveValues[saveValues.length - 1]
        : null;
    if (loadError) {
        return (React.createElement("div", { className: "boot-screen" },
            React.createElement("div", { className: "boot-card" },
                React.createElement("h2", null, "\u26A0 Failed to Boot Ink Engine"),
                React.createElement("p", null, loadError),
                React.createElement("p", null, "Ensure you are serving this folder via HTTP (run play.bat or npm start)."))));
    }
    if (!ready) {
        return (React.createElement("div", { className: "boot-screen" },
            React.createElement("div", { className: "boot-card" },
                React.createElement("h2", null, "CALIBRATING OPTICAL SENSORS..."),
                React.createElement("p", null, "Compiling Ink branching narrative..."))));
    }
    const effectivePalette = inGame ? scene.palette : 'awakening';
    return (React.createElement("div", { className: "vn-root", "data-palette": effectivePalette, "data-shader": meta.settings.shader },
        !inGame ? (React.createElement(TitleScreen, { hasSaves: saveValues.length > 0, mostRecentSave: mostRecentSave, unlockedEndings: meta.unlockedEndings, shader: meta.settings.shader, onSelectShader: setShader, onNewGame: handleNewGame, onContinueLatest: () => {
                if (mostRecentSave)
                    handleLoadSlot(mostRecentSave.slotId);
            }, onOpenLoadModal: () => setActiveModal('save') })) : (React.createElement("div", { className: "vn-shell" },
            React.createElement(Stage, { scene: scene, onApplyInvestigation: handleApplyInvestigation, onFinishInvestigation: handleFinishInvestigation, onStageTap: handleStageTap, onSwipeRollback: canRollback ? handleRollback : undefined }),
            React.createElement("div", { className: "vn-hud-layer" },
                React.createElement(TopBar, { chapter: scene.chapter, palette: scene.palette, vars: vars, canRollback: canRollback, autoPlay: autoPlay, settings: meta.settings, clueCount: clueCount, onRollback: handleRollback, onToggleAuto: () => setAutoPlay((p) => !p), onCycleShader: cycleShader, onToggleMusic: toggleMusic, onOpenCaseboard: () => setActiveModal('caseboard'), onOpenHistory: () => setActiveModal('history'), onOpenSaveLoad: () => setActiveModal('save'), onReturnTitle: () => {
                        setAutoPlay(false);
                        setInGame(false);
                    } }),
                React.createElement("div", { className: "vn-bottom-chrome" },
                    React.createElement(DialogueBox, { speaker: scene.speaker, text: scene.text, choices: choices, canContinue: canContinue, investigationActive: Boolean(scene.pendingInvestigation), settings: meta.settings, toastClue: toastClue, revealNonce: revealNonce, onTypingChange: setIsTyping, onAdvance: handleAdvance, onChoose: handleChoose, onQuickSave: () => handleSaveSlot('quicksave'), onQuickLoad: () => handleLoadSlot('quicksave'), hasQuickSave: Boolean(saves['quicksave']) }),
                    React.createElement("nav", { className: "vn-bottom-dock", "aria-label": "Thumb Controls" },
                        React.createElement("button", { type: "button", className: "hud-btn dock-btn", onClick: handleRollback, disabled: !canRollback, "aria-label": "Rollback" }, "\u23EA BACK"),
                        React.createElement("button", { type: "button", className: "hud-btn dock-btn", onClick: () => setActiveModal('caseboard'), "aria-label": "Caseboard" },
                            "\uD83D\uDDC2\uFE0F ",
                            clueCount,
                            "/6"),
                        React.createElement("button", { type: "button", className: "hud-btn dock-btn", onClick: () => setActiveModal('save'), "aria-label": "Save or Load" }, "\uD83D\uDCBE SAVE"),
                        React.createElement("button", { type: "button", className: `hud-btn dock-btn dock-menu-btn ${activeModal === 'menu' ? 'active' : ''}`, onClick: () => {
                                setSheetDetent('expanded');
                                setActiveModal((m) => (m === 'menu' ? 'none' : 'menu'));
                            }, "aria-expanded": activeModal === 'menu', "aria-label": "Open menu" }, "\u2630 MENU")))),
            scene.ending && (React.createElement(EndingScreen, { endingId: scene.ending, vars: vars, unlockedEndings: meta.unlockedEndings, canRollback: canRollback, onRollback: handleRollback, onNewGame: handleNewGame, onReturnTitle: () => setInGame(false) })))),
        statusBanner && React.createElement("div", { className: "status-banner" }, statusBanner),
        activeModal === 'save' && (React.createElement(SaveLoadModal, { saves: saves, canSave: inGame && !scene.ending, onSaveToSlot: handleSaveSlot, onLoadFromSlot: handleLoadSlot, onDeleteSlot: handleDeleteSlot, onClose: () => setActiveModal('none') })),
        activeModal === 'history' && (React.createElement(HistoryModal, { entries: history, onClose: () => setActiveModal('none') })),
        activeModal === 'caseboard' && (React.createElement(CaseboardModal, { vars: vars, onClose: () => setActiveModal('none') })),
        activeModal === 'menu' && (React.createElement(BottomSheet, { title: "\u2630 FIELD CONTROLS", ariaLabel: "Field Controls Menu", onClose: () => setActiveModal('none'), wide: false, detent: sheetDetent },
            React.createElement("div", { className: "menu-sheet-list" },
                React.createElement("button", { type: "button", className: "hud-btn sheet-action-btn", onClick: () => {
                        setActiveModal('none');
                        handleSaveSlot('quicksave');
                    } }, "\u26A1 Quick Save"),
                React.createElement("button", { type: "button", className: "hud-btn sheet-action-btn", disabled: !saves['quicksave'], onClick: () => {
                        setActiveModal('none');
                        handleLoadSlot('quicksave');
                    } }, "\uD83D\uDCC2 Quick Load"),
                React.createElement("button", { type: "button", className: "hud-btn sheet-action-btn", onClick: () => setActiveModal('history') }, "\uD83D\uDCDC Dialogue Log"),
                React.createElement("button", { type: "button", className: `hud-btn sheet-action-btn ${autoPlay ? 'active' : ''}`, onClick: () => {
                        setAutoPlay((p) => !p);
                        setActiveModal('none');
                    } }, autoPlay ? '⏸ Auto-Play: ON' : '▶ Auto-Play: OFF'),
                React.createElement("button", { type: "button", className: "hud-btn sheet-action-btn", onClick: cycleShader },
                    SHADER_NAMES[meta.settings.shader],
                    " Filter"),
                React.createElement("button", { type: "button", className: "hud-btn sheet-action-btn", onClick: toggleMusic }, meta.settings.musicMuted ? '🔇 Audio: MUTED' : '🎵 Audio: ON'),
                React.createElement("button", { type: "button", className: "hud-btn sheet-action-btn", onClick: toggleHandedness },
                    "\uD83E\uDD1A Handedness: ",
                    handedness === 'right' ? 'RIGHT' : 'LEFT'),
                React.createElement("button", { type: "button", className: "hud-btn danger sheet-action-btn destructive-sep", onClick: () => {
                        setActiveModal('none');
                        setAutoPlay(false);
                        setInGame(false);
                    } }, "\u26A0 Return to Title")))),
        React.createElement("div", { className: "shader-overlay", "aria-hidden": "true" })));
};
