import { Compiler } from 'inkjs/full';
const SAVES_KEY = 'ctc_vn_saves_v1';
const META_KEY = 'ctc_vn_meta_v1';
export const DEFAULT_SETTINGS = {
    shader: 'cel',
    musicMuted: false,
    sfxMuted: false,
    voiceMuted: false,
    textSpeed: 'normal',
    autoDelayMs: 2200
};
export function createInitialSceneState() {
    return {
        chapter: 'ACT I — SHIFT ZERO: MONOCHROME PROTOCOL',
        bg: 'deli_counter',
        palette: 'monochrome',
        music: 'muzak',
        speaker: 'NARRATOR',
        text: '',
        slots: { left: null, center: null, right: null },
        pendingInvestigation: null,
        ending: null
    };
}
export function cloneSceneState(s) {
    return {
        ...s,
        slots: {
            left: s.slots.left ? { ...s.slots.left } : null,
            center: s.slots.center ? { ...s.slots.center } : null,
            right: s.slots.right ? { ...s.slots.right } : null
        }
    };
}
export class InkEngine {
    constructor(inkSource) {
        this.rollbackStack = [];
        this.history = [];
        this.nextHistoryId = 1;
        const errors = [];
        const compiler = new Compiler(inkSource, {
            errorHandler: (msg, type) => {
                if (type === 2)
                    errors.push(msg);
            }
        });
        const compiled = compiler.Compile();
        if (errors.length > 0) {
            throw new Error(`Ink compile errors:\n${errors.join('\n')}`);
        }
        this.story = compiled;
        this.scene = createInitialSceneState();
    }
    startNewGame() {
        this.story.ResetState();
        this.scene = createInitialSceneState();
        this.rollbackStack = [];
        this.history = [];
        this.nextHistoryId = 1;
        return this.advance(false);
    }
    getVariables() {
        const vs = this.story.variablesState;
        return {
            awareness: Number(vs['awareness'] ?? 0),
            suspicion: Number(vs['suspicion'] ?? 0),
            bond_slicerina: Number(vs['bond_slicerina'] ?? 0),
            bond_gordy: Number(vs['bond_gordy'] ?? 0),
            bond_barnaby: Number(vs['bond_barnaby'] ?? 0),
            bond_clara: Number(vs['bond_clara'] ?? 0),
            clue_receipt: Boolean(vs['clue_receipt']),
            clue_scanner_log: Boolean(vs['clue_scanner_log']),
            clue_daisy_tag: Boolean(vs['clue_daisy_tag']),
            clue_manifest: Boolean(vs['clue_manifest']),
            clue_radio: Boolean(vs['clue_radio']),
            clue_keycard: Boolean(vs['clue_keycard']),
            b0b_creed: String(vs['b0b_creed'] ?? 'unformed'),
            ending_reached: String(vs['ending_reached'] ?? '')
        };
    }
    getChoices() {
        return this.story.currentChoices.map((ch) => {
            let hint;
            const lower = ch.text.toLowerCase();
            if (lower.includes('present') || lower.includes('manifest') || lower.includes('keycard')) {
                hint = 'CLUE';
            }
            else if (lower.includes('barnaby') || lower.includes('empathy') || lower.includes('slicerina')) {
                hint = 'BOND';
            }
            return {
                index: ch.index,
                text: ch.text,
                hint
            };
        });
    }
    getScene() {
        return cloneSceneState(this.scene);
    }
    getHistory() {
        return [...this.history];
    }
    get canRollback() {
        return this.rollbackStack.length > 0;
    }
    pushSnapshot() {
        this.rollbackStack.push({
            inkStateJson: this.story.state.ToJson(),
            scene: cloneSceneState(this.scene),
            historyLen: this.history.length,
            choices: this.getChoices(),
            vars: this.getVariables()
        });
        if (this.rollbackStack.length > 80) {
            this.rollbackStack.shift();
        }
    }
    rollback() {
        const snap = this.rollbackStack.pop();
        if (!snap)
            return null;
        this.story.state.LoadJson(snap.inkStateJson);
        this.scene = cloneSceneState(snap.scene);
        this.history = this.history.slice(0, snap.historyLen);
        return {
            advanced: true,
            scene: cloneSceneState(this.scene),
            choices: this.getChoices(),
            vars: this.getVariables(),
            sfx: [],
            newClues: [],
            canContinue: this.story.canContinue
        };
    }
    advance(recordSnapshot = true) {
        if (!this.story.canContinue) {
            return {
                advanced: false,
                scene: cloneSceneState(this.scene),
                choices: this.getChoices(),
                vars: this.getVariables(),
                sfx: [],
                newClues: [],
                canContinue: false
            };
        }
        if (recordSnapshot) {
            this.pushSnapshot();
        }
        const sfx = [];
        const newClues = [];
        let lineText = '';
        // Skip whitespace-only beats while accumulating tags
        while (this.story.canContinue) {
            const raw = this.story.Continue() ?? '';
            const tags = this.story.currentTags ?? [];
            this.applyTags(tags, sfx, newClues);
            const trimmed = raw.trim();
            if (trimmed.length > 0 || this.scene.pendingInvestigation || this.scene.ending) {
                lineText = trimmed;
                break;
            }
        }
        if (lineText) {
            this.scene.text = lineText;
            this.history.push({
                id: this.nextHistoryId++,
                kind: 'line',
                speaker: this.scene.speaker,
                text: lineText,
                chapter: this.scene.chapter
            });
        }
        return {
            advanced: true,
            scene: cloneSceneState(this.scene),
            choices: this.getChoices(),
            vars: this.getVariables(),
            sfx,
            newClues,
            canContinue: this.story.canContinue
        };
    }
    choose(choiceIndex) {
        this.pushSnapshot();
        const chosen = this.story.currentChoices[choiceIndex];
        if (chosen) {
            this.history.push({
                id: this.nextHistoryId++,
                kind: 'choice',
                speaker: 'UNIT-B0B (CHOICE)',
                text: chosen.text,
                chapter: this.scene.chapter
            });
        }
        this.story.ChooseChoiceIndex(choiceIndex);
        return this.advance(false);
    }
    applyInvestigationResult(varUpdates, logText) {
        const vs = this.story.variablesState;
        for (const key of Object.keys(varUpdates)) {
            const val = varUpdates[key];
            if (typeof val === 'number') {
                const cur = Number(vs[key] ?? 0);
                vs[key] = key === 'awareness' ? Math.min(100, cur + val) : cur + val;
            }
            else {
                vs[key] = val;
            }
        }
        if (logText) {
            this.history.push({
                id: this.nextHistoryId++,
                kind: 'investigation',
                speaker: 'INSPECTION',
                text: logText,
                chapter: this.scene.chapter
            });
        }
        return this.getVariables();
    }
    completeInvestigation() {
        this.scene.pendingInvestigation = null;
        if (this.story.canContinue) {
            return this.advance(true);
        }
        return {
            advanced: false,
            scene: cloneSceneState(this.scene),
            choices: this.getChoices(),
            vars: this.getVariables(),
            sfx: [],
            newClues: [],
            canContinue: false
        };
    }
    applyTags(tags, sfxOut, cluesOut) {
        for (const rawTag of tags) {
            const idx = rawTag.indexOf(':');
            if (idx === -1)
                continue;
            const key = rawTag.slice(0, idx).trim();
            const val = rawTag.slice(idx + 1).trim();
            switch (key) {
                case 'chapter':
                    this.scene.chapter = val;
                    break;
                case 'bg':
                    this.scene.bg = val;
                    break;
                case 'palette':
                    this.scene.palette = val;
                    break;
                case 'music':
                    this.scene.music = val;
                    break;
                case 'sfx':
                    sfxOut.push(val);
                    break;
                case 'speaker':
                    this.scene.speaker = val;
                    break;
                case 'left':
                case 'center':
                case 'right': {
                    const parts = val.split(':');
                    if (parts.length === 2) {
                        const slot = key;
                        this.scene.slots[slot] = {
                            charId: parts[0].trim(),
                            expression: parts[1].trim()
                        };
                    }
                    break;
                }
                case 'clear':
                    if (val === 'all') {
                        this.scene.slots.left = null;
                        this.scene.slots.center = null;
                        this.scene.slots.right = null;
                    }
                    else if (val === 'left' || val === 'center' || val === 'right') {
                        this.scene.slots[val] = null;
                    }
                    break;
                case 'investigate':
                    this.scene.pendingInvestigation = val;
                    break;
                case 'clue':
                    cluesOut.push(val);
                    break;
                case 'ending':
                    this.scene.ending = val;
                    break;
            }
        }
    }
    exportSave(slotId) {
        const vars = this.getVariables();
        return {
            slotId,
            savedAt: new Date().toLocaleString(),
            chapter: this.scene.chapter,
            snippet: this.scene.text.slice(0, 95) || '...',
            palette: this.scene.palette,
            awareness: vars.awareness,
            inkStateJson: this.story.state.ToJson(),
            scene: cloneSceneState(this.scene),
            history: [...this.history]
        };
    }
    loadSave(save) {
        this.story.state.LoadJson(save.inkStateJson);
        this.scene = cloneSceneState(save.scene);
        this.history = [...save.history];
        this.nextHistoryId =
            this.history.length > 0 ? this.history[this.history.length - 1].id + 1 : 1;
        this.rollbackStack = [];
        return {
            advanced: true,
            scene: cloneSceneState(this.scene),
            choices: this.getChoices(),
            vars: this.getVariables(),
            sfx: [],
            newClues: [],
            canContinue: this.story.canContinue
        };
    }
}
export function loadAllSaves() {
    try {
        const raw = localStorage.getItem(SAVES_KEY);
        return raw ? JSON.parse(raw) : {};
    }
    catch {
        return {};
    }
}
export function writeSaveSlot(save) {
    const all = loadAllSaves();
    all[save.slotId] = save;
    try {
        localStorage.setItem(SAVES_KEY, JSON.stringify(all));
    }
    catch {
        // ignore storage quota failures
    }
    return all;
}
export function deleteSaveSlot(slotId) {
    const all = loadAllSaves();
    delete all[slotId];
    try {
        localStorage.setItem(SAVES_KEY, JSON.stringify(all));
    }
    catch {
        // ignore
    }
    return all;
}
export function loadMetaProgress() {
    try {
        const raw = localStorage.getItem(META_KEY);
        if (!raw) {
            return {
                unlockedEndings: [],
                discoveredClues: [],
                settings: { ...DEFAULT_SETTINGS }
            };
        }
        const parsed = JSON.parse(raw);
        return {
            unlockedEndings: parsed.unlockedEndings ?? [],
            discoveredClues: parsed.discoveredClues ?? [],
            settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) }
        };
    }
    catch {
        return {
            unlockedEndings: [],
            discoveredClues: [],
            settings: { ...DEFAULT_SETTINGS }
        };
    }
}
export function saveMetaProgress(meta) {
    try {
        localStorage.setItem(META_KEY, JSON.stringify(meta));
    }
    catch {
        // ignore
    }
}
