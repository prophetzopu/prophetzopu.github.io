import React from 'react';
import { triggerHaptic } from '../ui/uiTheme.js';
export const BottomSheet = ({ title, ariaLabel, onClose, children, wide = true, detent = 'expanded' }) => {
    const sheetRef = React.useRef(null);
    const [dragY, setDragY] = React.useState(0);
    const [dragging, setDragging] = React.useState(false);
    const dragState = React.useRef(null);
    React.useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape')
                onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);
    const handlePointerDown = (e) => {
        const target = e.target;
        if (target.closest('button'))
            return;
        dragState.current = {
            pointerId: e.pointerId,
            startY: e.clientY,
            startTime: performance.now()
        };
        setDragging(true);
        try {
            e.currentTarget.setPointerCapture(e.pointerId);
        }
        catch {
            // Ignore if pointer capture is unavailable
        }
    };
    const handlePointerMove = (e) => {
        if (!dragState.current || dragState.current.pointerId !== e.pointerId)
            return;
        const dy = e.clientY - dragState.current.startY;
        // Rubber-band overscroll damping when pulling upward
        setDragY(dy < 0 ? dy * 0.18 : dy);
    };
    const handlePointerUp = (e) => {
        if (!dragState.current || dragState.current.pointerId !== e.pointerId)
            return;
        const dy = e.clientY - dragState.current.startY;
        const dt = Math.max(1, performance.now() - dragState.current.startTime);
        const velocity = dy / dt; // px/ms
        const sheetH = sheetRef.current ? sheetRef.current.getBoundingClientRect().height : 400;
        dragState.current = null;
        setDragging(false);
        if (dy >= sheetH * 0.3 || velocity >= 0.55) {
            triggerHaptic('tap');
            onClose();
        }
        else {
            setDragY(0);
        }
    };
    return (React.createElement("div", { className: `modal-backdrop ${detent === 'peek' ? 'is-peek' : ''}`, role: "dialog", "aria-modal": "true", "aria-label": ariaLabel, onClick: (e) => {
            if (e.target === e.currentTarget)
                onClose();
        } },
        React.createElement("div", { ref: sheetRef, className: `modal-card bottom-sheet detent-${detent} ${wide ? 'modal-wide' : ''} ${dragging ? 'is-dragging' : ''}`, style: dragY !== 0 ? { transform: `translateY(${dragY}px)` } : undefined },
            React.createElement("div", { className: "sheet-drag-zone", onPointerDown: handlePointerDown, onPointerMove: handlePointerMove, onPointerUp: handlePointerUp, onPointerCancel: handlePointerUp },
                React.createElement("div", { className: "sheet-handle", "aria-hidden": "true" }),
                React.createElement("div", { className: "modal-header" },
                    React.createElement("h2", null, title),
                    React.createElement("button", { type: "button", className: "close-btn", onClick: onClose, "aria-label": `Close ${ariaLabel}` }, "\u2715"))),
            children)));
};
