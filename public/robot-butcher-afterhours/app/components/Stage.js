import React from 'react';
import { SceneBackground } from '../art/backgrounds.js';
import { CharacterPortrait } from '../art/portraits.js';
import { CHARACTERS } from '../data/gameData.js';
import { InvestigationLayer } from './InvestigationLayer.js';
export const Stage = ({ scene, onApplyInvestigation, onFinishInvestigation, onStageTap, onSwipeRollback }) => {
    const speakerMeta = CHARACTERS[scene.speaker];
    const activeSpeakerCharId = scene.speaker !== 'NARRATOR' && speakerMeta ? speakerMeta.id : null;
    const swipeStartRef = React.useRef(null);
    const swipedRef = React.useRef(false);
    const handleTouchStart = (e) => {
        if (scene.pendingInvestigation || scene.ending || e.touches.length !== 1)
            return;
        swipeStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        swipedRef.current = false;
    };
    const handleTouchEnd = (e) => {
        if (!swipeStartRef.current || scene.pendingInvestigation || scene.ending)
            return;
        const touch = e.changedTouches[0];
        if (!touch)
            return;
        const dx = touch.clientX - swipeStartRef.current.x;
        const dy = touch.clientY - swipeStartRef.current.y;
        swipeStartRef.current = null;
        if (dx > 75 && Math.abs(dy) < 50 && onSwipeRollback) {
            swipedRef.current = true;
            onSwipeRollback();
        }
    };
    const handleClick = () => {
        if (swipedRef.current) {
            swipedRef.current = false;
            return;
        }
        if (!scene.pendingInvestigation && !scene.ending && onStageTap) {
            onStageTap();
        }
    };
    return (React.createElement("main", { className: "vn-stage", onClick: handleClick, onTouchStart: handleTouchStart, onTouchEnd: handleTouchEnd },
        React.createElement("div", { className: "stage-bg-layer" },
            React.createElement(SceneBackground, { bg: scene.bg, palette: scene.palette })),
        React.createElement("div", { className: "stage-vignette", "aria-hidden": "true" }),
        !scene.pendingInvestigation && (React.createElement("div", { className: "stage-portraits" },
            React.createElement("div", { className: "portrait-slot slot-left" }, scene.slots.left && (React.createElement(CharacterPortrait, { charId: scene.slots.left.charId, expression: scene.slots.left.expression, speaking: activeSpeakerCharId === scene.slots.left.charId }))),
            React.createElement("div", { className: "portrait-slot slot-center" }, scene.slots.center && (React.createElement(CharacterPortrait, { charId: scene.slots.center.charId, expression: scene.slots.center.expression, speaking: activeSpeakerCharId === scene.slots.center.charId }))),
            React.createElement("div", { className: "portrait-slot slot-right" }, scene.slots.right && (React.createElement(CharacterPortrait, { charId: scene.slots.right.charId, expression: scene.slots.right.expression, speaking: activeSpeakerCharId === scene.slots.right.charId }))))),
        scene.pendingInvestigation && (React.createElement(InvestigationLayer, { sceneId: scene.pendingInvestigation, onApplyUpdates: onApplyInvestigation, onFinish: onFinishInvestigation }))));
};
