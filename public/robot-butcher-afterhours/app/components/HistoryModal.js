import React from 'react';
import { BottomSheet } from './BottomSheet.js';
export const HistoryModal = ({ entries, onClose }) => {
    const listRef = React.useRef(null);
    React.useEffect(() => {
        if (listRef.current) {
            listRef.current.scrollTop = listRef.current.scrollHeight;
        }
    }, [entries.length]);
    return (React.createElement(BottomSheet, { title: "\uD83D\uDCDC DIALOGUE & EVENT LOG", ariaLabel: "Dialogue Log", onClose: onClose },
        React.createElement("div", { className: "history-list", ref: listRef }, entries.length === 0 ? (React.createElement("div", { className: "history-empty" }, "No lines recorded yet.")) : (entries.map((item) => (React.createElement("div", { key: item.id, className: `history-item kind-${item.kind}` },
            React.createElement("div", { className: "history-speaker" }, item.speaker === 'NARRATOR' ? 'NARRATION' : item.speaker),
            React.createElement("div", { className: "history-text" }, item.text))))))));
};
