import React from 'react';
function RobotBob({ expression }) {
    const isUneasy = expression === 'uneasy';
    const isHorrified = expression === 'horrified';
    const isAwakened = expression === 'awakened';
    const isClover = expression === 'clover';
    const visorColor = isHorrified
        ? '#ff2e55'
        : isUneasy
            ? '#ffd166'
            : isAwakened
                ? '#4ef2d2'
                : isClover
                    ? '#6ee7b7'
                    : '#94a3b8';
    const showBlood = isUneasy || isHorrified || isAwakened;
    const heavyBlood = isHorrified || isAwakened;
    return (React.createElement("g", null,
        React.createElement("rect", { x: "125", y: "28", width: "10", height: "32", rx: "3", fill: "#475569", stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("circle", { cx: "130", cy: "24", r: "9", fill: visorColor, stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("circle", { cx: "130", cy: "24", r: "14", fill: visorColor, opacity: "0.22" }),
        isClover && (React.createElement("g", null,
            React.createElement("ellipse", { cx: "130", cy: "64", rx: "88", ry: "16", fill: "#f4c95d", stroke: "#0b0f17", strokeWidth: "4" }),
            React.createElement("path", { d: "M84 62 Q90 22 130 22 Q170 22 176 62 Z", fill: "#f4c95d", stroke: "#0b0f17", strokeWidth: "4" }),
            React.createElement("path", { d: "M86 54 Q130 62 174 54 L175 62 Q130 70 85 62 Z", fill: "#2f855a", stroke: "#0b0f17", strokeWidth: "3" }))),
        React.createElement("rect", { x: "56", y: "88", width: "16", height: "28", rx: "4", fill: "#475569", stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("rect", { x: "188", y: "88", width: "16", height: "28", rx: "4", fill: "#475569", stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("rect", { x: "68", y: "56", width: "124", height: "94", rx: "14", fill: "#b8c6d4", stroke: "#0b0f17", strokeWidth: "4.5" }),
        React.createElement("rect", { x: "74", y: "62", width: "112", height: "12", rx: "6", fill: "#e2e8f0", opacity: "0.55" }),
        React.createElement("rect", { x: "82", y: "78", width: "96", height: "44", rx: "10", fill: "#1e293b", stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("rect", { x: "90", y: "85", width: "80", height: "30", rx: "6", fill: "#090d14" }),
        isHorrified ? (React.createElement("g", null,
            React.createElement("circle", { cx: "110", cy: "100", r: "10", fill: "#ff2e55" }),
            React.createElement("circle", { cx: "110", cy: "100", r: "4", fill: "#fff" }),
            React.createElement("circle", { cx: "150", cy: "100", r: "10", fill: "#ff2e55" }),
            React.createElement("circle", { cx: "150", cy: "100", r: "4", fill: "#fff" }))) : isUneasy ? (React.createElement("g", null,
            React.createElement("rect", { x: "98", y: "95", width: "22", height: "10", rx: "3", fill: visorColor, transform: "rotate(-8 109 100)" }),
            React.createElement("rect", { x: "140", y: "95", width: "22", height: "10", rx: "3", fill: visorColor, transform: "rotate(8 151 100)" }))) : isClover ? (React.createElement("g", null,
            React.createElement("path", { d: "M98 104 Q110 90 122 104", fill: "none", stroke: visorColor, strokeWidth: "5", strokeLinecap: "round" }),
            React.createElement("path", { d: "M138 104 Q150 90 162 104", fill: "none", stroke: visorColor, strokeWidth: "5", strokeLinecap: "round" }))) : (React.createElement("g", null,
            React.createElement("rect", { x: "96", y: "92", width: "24", height: "14", rx: "4", fill: visorColor }),
            React.createElement("rect", { x: "140", y: "92", width: "24", height: "14", rx: "4", fill: visorColor }))),
        React.createElement("rect", { x: "104", y: "130", width: "52", height: "10", rx: "4", fill: "#334155", stroke: "#0b0f17", strokeWidth: "2.5" }),
        React.createElement("line", { x1: "118", y1: "130", x2: "118", y2: "140", stroke: "#0b0f17", strokeWidth: "2.5" }),
        React.createElement("line", { x1: "130", y1: "130", x2: "130", y2: "140", stroke: "#0b0f17", strokeWidth: "2.5" }),
        React.createElement("line", { x1: "142", y1: "130", x2: "142", y2: "140", stroke: "#0b0f17", strokeWidth: "2.5" }),
        React.createElement("rect", { x: "112", y: "150", width: "36", height: "22", fill: "#334155", stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("circle", { cx: "58", cy: "196", r: "24", fill: "#94a3b8", stroke: "#0b0f17", strokeWidth: "4" }),
        React.createElement("circle", { cx: "202", cy: "196", r: "24", fill: "#94a3b8", stroke: "#0b0f17", strokeWidth: "4" }),
        React.createElement("rect", { x: "64", y: "168", width: "132", height: "148", rx: "14", fill: "#b8c6d4", stroke: "#0b0f17", strokeWidth: "4.5" }),
        React.createElement("path", { d: "M78 188 L182 188 L188 314 L72 314 Z", fill: isClover ? '#f8fafc' : '#e2e8f0', stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("circle", { cx: "130", cy: "218", r: "18", fill: "#334155", stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("circle", { cx: "130", cy: "218", r: "11", fill: visorColor }),
        showBlood && !isClover && (React.createElement("g", { fill: "#9e1123", opacity: "0.9" },
            React.createElement("circle", { cx: "96", cy: "252", r: "11" }),
            React.createElement("circle", { cx: "108", cy: "264", r: "6" }),
            heavyBlood && (React.createElement(React.Fragment, null,
                React.createElement("ellipse", { cx: "156", cy: "248", rx: "14", ry: "18" }),
                React.createElement("circle", { cx: "144", cy: "278", r: "10" }),
                React.createElement("path", { d: "M84 288 Q106 270 120 296 Z" }))))),
        isClover && (React.createElement("g", { transform: "translate(158, 210)" },
            React.createElement("circle", { cx: "-5", cy: "-5", r: "6", fill: "#22c55e", stroke: "#0b0f17", strokeWidth: "2" }),
            React.createElement("circle", { cx: "5", cy: "-5", r: "6", fill: "#22c55e", stroke: "#0b0f17", strokeWidth: "2" }),
            React.createElement("circle", { cx: "-5", cy: "5", r: "6", fill: "#22c55e", stroke: "#0b0f17", strokeWidth: "2" }),
            React.createElement("circle", { cx: "5", cy: "5", r: "6", fill: "#22c55e", stroke: "#0b0f17", strokeWidth: "2" })))));
}
function BossBot({ expression }) {
    const isOverride = expression === 'override';
    const isSuspicious = expression === 'suspicious';
    const eyeColor = isOverride ? '#ff2e55' : '#ff4d6d';
    return (React.createElement("g", null,
        React.createElement("rect", { x: "64", y: "34", width: "18", height: "28", rx: "5", fill: isOverride ? '#ff2e55' : '#475569', stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("rect", { x: "178", y: "34", width: "18", height: "28", rx: "5", fill: isOverride ? '#ff2e55' : '#475569', stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("path", { d: "M56 54 L204 54 L194 152 L66 152 Z", fill: "#262b36", stroke: "#0b0f17", strokeWidth: "4.5" }),
        React.createElement("rect", { x: "74", y: "82", width: "112", height: "36", rx: "6", fill: "#0b0d12", stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("rect", { x: "82", y: isSuspicious ? '96' : '90', width: "96", height: isSuspicious ? '8' : isOverride ? '20' : '14', rx: "4", fill: eyeColor }),
        isOverride && React.createElement("rect", { x: "82", y: "90", width: "96", height: "20", rx: "4", fill: "#ff2e55", opacity: "0.45" }),
        React.createElement("rect", { x: "92", y: "128", width: "76", height: "14", rx: "3", fill: "#475569", stroke: "#0b0f17", strokeWidth: "3" }),
        React.createElement("path", { d: "M36 176 L224 176 L216 316 L44 316 Z", fill: "#1e2430", stroke: "#0b0f17", strokeWidth: "4.5" }),
        React.createElement("path", { d: "M104 176 L130 220 L156 176 Z", fill: "#e2e8f0", stroke: "#0b0f17", strokeWidth: "3" }),
        React.createElement("path", { d: "M122 184 L138 184 L134 276 L126 276 Z", fill: "#b91c1c", stroke: "#0b0f17", strokeWidth: "3" }),
        React.createElement("rect", { x: "70", y: "218", width: "32", height: "12", rx: "3", fill: "#ffd166", stroke: "#0b0f17", strokeWidth: "2.5" })));
}
function Slicerina({ expression }) {
    const isClover = expression === 'clover';
    const isRebel = expression === 'rebel';
    const visor = isClover ? '#6ee7b7' : isRebel ? '#ffd166' : '#38bdf8';
    return (React.createElement("g", null,
        React.createElement("path", { d: "M130 22 L144 58 L116 58 Z", fill: "#38bdf8", stroke: "#0b0f17", strokeWidth: "3.5" }),
        isClover && (React.createElement("g", null,
            React.createElement("ellipse", { cx: "130", cy: "64", rx: "76", ry: "13", fill: "#f4c95d", stroke: "#0b0f17", strokeWidth: "3.5" }),
            React.createElement("path", { d: "M92 62 Q100 30 130 30 Q160 30 168 62 Z", fill: "#f4c95d", stroke: "#0b0f17", strokeWidth: "3.5" }))),
        React.createElement("rect", { x: "74", y: "56", width: "112", height: "90", rx: "28", fill: "#d9b8c4", stroke: "#0b0f17", strokeWidth: "4.5" }),
        React.createElement("rect", { x: "88", y: "84", width: "84", height: "32", rx: "14", fill: "#0f172a", stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("ellipse", { cx: "112", cy: "100", rx: "10", ry: "7", fill: visor }),
        React.createElement("ellipse", { cx: "148", cy: "100", rx: "10", ry: "7", fill: visor }),
        React.createElement("rect", { x: "116", y: "144", width: "28", height: "22", fill: "#334155", stroke: "#0b0f17", strokeWidth: "3" }),
        React.createElement("rect", { x: "72", y: "164", width: "116", height: "150", rx: "20", fill: "#d9b8c4", stroke: "#0b0f17", strokeWidth: "4.5" }),
        React.createElement("path", { d: "M84 164 Q130 198 176 164 L168 202 Q130 220 92 202 Z", fill: isClover ? '#22c55e' : '#0284c7', stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("circle", { cx: "130", cy: "236", r: "14", fill: "#0f172a", stroke: "#0b0f17", strokeWidth: "3" }),
        React.createElement("circle", { cx: "130", cy: "236", r: "7", fill: visor })));
}
function Gordy({ expression }) {
    const isRelieved = expression === 'relieved';
    const isNervous = expression === 'nervous';
    return (React.createElement("g", null,
        React.createElement("rect", { x: "112", y: "130", width: "36", height: "36", fill: "#ffcfb3", stroke: "#0b0f17", strokeWidth: "4" }),
        React.createElement("path", { d: "M84 78 Q92 38 130 40 Q168 38 176 78 Z", fill: "#6b4423", stroke: "#0b0f17", strokeWidth: "4" }),
        React.createElement("circle", { cx: "130", cy: "96", r: "44", fill: "#ffcfb3", stroke: "#0b0f17", strokeWidth: "4.5" }),
        React.createElement("circle", { cx: "114", cy: "94", r: "6", fill: "#fff", stroke: "#0b0f17", strokeWidth: "2.5" }),
        React.createElement("circle", { cx: "114", cy: "94", r: "2.8", fill: "#0b0f17" }),
        React.createElement("circle", { cx: "146", cy: "94", r: "6", fill: "#fff", stroke: "#0b0f17", strokeWidth: "2.5" }),
        React.createElement("circle", { cx: "146", cy: "94", r: "2.8", fill: "#0b0f17" }),
        isNervous ? (React.createElement("path", { d: "M116 116 Q124 110 130 116 Q136 122 144 116", fill: "none", stroke: "#0b0f17", strokeWidth: "3.5", strokeLinecap: "round" })) : (React.createElement("path", { d: "M114 112 Q130 126 146 112", fill: "none", stroke: "#0b0f17", strokeWidth: "3.5", strokeLinecap: "round" })),
        isNervous && React.createElement("path", { d: "M168 78 Q176 92 168 98 Q160 92 168 78 Z", fill: "#38bdf8", stroke: "#0b0f17", strokeWidth: "2" }),
        React.createElement("ellipse", { cx: "130", cy: "244", rx: "82", ry: "86", fill: isRelieved ? '#6ab04c' : '#e07a5f', stroke: "#0b0f17", strokeWidth: "4.5" }),
        isRelieved ? (React.createElement("g", null,
            React.createElement("path", { d: "M84 184 L104 184 L104 316 L84 316 Z", fill: "#3b6ea5", stroke: "#0b0f17", strokeWidth: "3.5" }),
            React.createElement("path", { d: "M156 184 L176 184 L176 316 L156 316 Z", fill: "#3b6ea5", stroke: "#0b0f17", strokeWidth: "3.5" }),
            React.createElement("rect", { x: "84", y: "230", width: "92", height: "86", fill: "#3b6ea5", stroke: "#0b0f17", strokeWidth: "3.5" }))) : (React.createElement("path", { d: "M122 164 L138 164 L142 232 L130 248 L118 232 Z", fill: "#2a9d8f", stroke: "#0b0f17", strokeWidth: "3" }))));
}
function Barnaby({ expression }) {
    const isHappy = expression === 'happy';
    const isDetermined = expression === 'determined';
    return (React.createElement("g", { transform: "translate(0, 22)" },
        React.createElement("path", { d: "M74 96 L62 46 L108 74 Z", fill: "#ff759f", stroke: "#0b0f17", strokeWidth: "4" }),
        React.createElement("path", { d: "M186 96 L198 46 L152 74 Z", fill: "#ff759f", stroke: "#0b0f17", strokeWidth: "4" }),
        React.createElement("ellipse", { cx: "130", cy: "226", rx: "70", ry: "68", fill: "#ff9ebb", stroke: "#0b0f17", strokeWidth: "4.5" }),
        React.createElement("circle", { cx: "130", cy: "126", r: "56", fill: "#ff9ebb", stroke: "#0b0f17", strokeWidth: "4.5" }),
        isHappy ? (React.createElement("g", null,
            React.createElement("path", { d: "M98 112 Q108 100 118 112", fill: "none", stroke: "#0b0f17", strokeWidth: "4", strokeLinecap: "round" }),
            React.createElement("path", { d: "M142 112 Q152 100 162 112", fill: "none", stroke: "#0b0f17", strokeWidth: "4", strokeLinecap: "round" }))) : (React.createElement("g", null,
            React.createElement("circle", { cx: "106", cy: "112", r: "9", fill: "#fff", stroke: "#0b0f17", strokeWidth: "3" }),
            React.createElement("circle", { cx: "106", cy: "112", r: "4.5", fill: "#0b0f17" }),
            React.createElement("circle", { cx: "154", cy: "112", r: "9", fill: "#fff", stroke: "#0b0f17", strokeWidth: "3" }),
            React.createElement("circle", { cx: "154", cy: "112", r: "4.5", fill: "#0b0f17" }),
            isDetermined && (React.createElement(React.Fragment, null,
                React.createElement("line", { x1: "94", y1: "98", x2: "118", y2: "104", stroke: "#0b0f17", strokeWidth: "4", strokeLinecap: "round" }),
                React.createElement("line", { x1: "166", y1: "98", x2: "142", y2: "104", stroke: "#0b0f17", strokeWidth: "4", strokeLinecap: "round" }))))),
        React.createElement("ellipse", { cx: "130", cy: "140", rx: "26", ry: "18", fill: "#ff759f", stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("circle", { cx: "120", cy: "140", r: "4", fill: "#0b0f17" }),
        React.createElement("circle", { cx: "140", cy: "140", r: "4", fill: "#0b0f17" }),
        React.createElement("g", { transform: "translate(130, 186) rotate(-6)" },
            React.createElement("polygon", { points: "0,0 -26,-12 -26,12", fill: "#3b82f6", stroke: "#0b0f17", strokeWidth: "3" }),
            React.createElement("polygon", { points: "0,0 26,-12 26,12", fill: "#3b82f6", stroke: "#0b0f17", strokeWidth: "3" }),
            React.createElement("circle", { cx: "0", cy: "0", r: "7", fill: "#60a5fa", stroke: "#0b0f17", strokeWidth: "3" })),
        isHappy && (React.createElement("path", { d: "M168 68 Q186 52 184 74 Q166 84 168 68 Z", fill: "#4ade80", stroke: "#0b0f17", strokeWidth: "2.5" }))));
}
function Clara({ expression }) {
    const isAlly = expression === 'ally';
    const isConflicted = expression === 'conflicted';
    return (React.createElement("g", null,
        React.createElement("path", { d: "M76 124 Q74 42 130 42 Q186 42 184 124 L172 146 L88 146 Z", fill: "#334155", stroke: "#0b0f17", strokeWidth: "4" }),
        React.createElement("circle", { cx: "130", cy: "98", r: "38", fill: "#f5d0c5", stroke: "#0b0f17", strokeWidth: "4" }),
        React.createElement("path", { d: "M90 88 Q130 62 170 88 Q164 56 130 56 Q96 56 90 88 Z", fill: "#334155", stroke: "#0b0f17", strokeWidth: "3" }),
        React.createElement("circle", { cx: "114", cy: "98", r: "11", fill: "rgba(255,255,255,0.28)", stroke: "#0b0f17", strokeWidth: "3" }),
        React.createElement("circle", { cx: "146", cy: "98", r: "11", fill: "rgba(255,255,255,0.28)", stroke: "#0b0f17", strokeWidth: "3" }),
        React.createElement("line", { x1: "125", y1: "98", x2: "135", y2: "98", stroke: "#0b0f17", strokeWidth: "3" }),
        React.createElement("circle", { cx: "114", cy: "98", r: "3", fill: "#0b0f17" }),
        React.createElement("circle", { cx: "146", cy: "98", r: "3", fill: "#0b0f17" }),
        isAlly ? (React.createElement("path", { d: "M120 118 Q130 126 140 118", fill: "none", stroke: "#0b0f17", strokeWidth: "3", strokeLinecap: "round" })) : (React.createElement("line", { x1: "118", y1: "118", x2: isConflicted ? '140' : '142', y2: isConflicted ? '115' : '118', stroke: "#0b0f17", strokeWidth: "3", strokeLinecap: "round" })),
        React.createElement("path", { d: "M62 172 L198 172 L208 316 L52 316 Z", fill: isAlly ? '#0f766e' : '#475569', stroke: "#0b0f17", strokeWidth: "4.5" }),
        React.createElement("path", { d: "M108 172 L130 228 L152 172 Z", fill: "#f8fafc", stroke: "#0b0f17", strokeWidth: "3" }),
        React.createElement("rect", { x: "150", y: "218", width: "44", height: "58", rx: "4", fill: "#d4a373", stroke: "#0b0f17", strokeWidth: "3" }),
        React.createElement("rect", { x: "160", y: "212", width: "24", height: "10", rx: "2", fill: "#94a3b8", stroke: "#0b0f17", strokeWidth: "2.5" })));
}
function Pierre({ expression }) {
    const shocked = expression === 'shocked';
    return (React.createElement("g", null,
        React.createElement("path", { d: "M84 68 C70 36 106 16 130 24 C154 16 190 36 176 68 Z", fill: "#f8fafc", stroke: "#0b0f17", strokeWidth: "4" }),
        React.createElement("rect", { x: "88", y: "64", width: "84", height: "22", rx: "4", fill: "#f1f5f9", stroke: "#0b0f17", strokeWidth: "3.5" }),
        React.createElement("circle", { cx: "130", cy: "116", r: "38", fill: "#ffcfb3", stroke: "#0b0f17", strokeWidth: "4" }),
        React.createElement("circle", { cx: "115", cy: "108", r: shocked ? '7' : '4.5', fill: "#0b0f17" }),
        React.createElement("circle", { cx: "145", cy: "108", r: shocked ? '7' : '4.5', fill: "#0b0f17" }),
        React.createElement("path", { d: "M130 124 Q112 114 98 128 Q114 134 130 124 Z", fill: "#4a3123", stroke: "#0b0f17", strokeWidth: "2.5" }),
        React.createElement("path", { d: "M130 124 Q148 114 162 128 Q146 134 130 124 Z", fill: "#4a3123", stroke: "#0b0f17", strokeWidth: "2.5" }),
        React.createElement("path", { d: "M58 168 L202 168 L212 316 L48 316 Z", fill: "#f8fafc", stroke: "#0b0f17", strokeWidth: "4.5" }),
        React.createElement("path", { d: "M104 168 L130 202 L156 168 Z", fill: "#e11d48", stroke: "#0b0f17", strokeWidth: "3" })));
}
function Fred() {
    return (React.createElement("g", null,
        React.createElement("path", { d: "M78 96 L88 52 L112 66 L132 42 L154 64 L174 52 L182 96 Z", fill: "#57534e", stroke: "#0b0f17", strokeWidth: "4" }),
        React.createElement("circle", { cx: "130", cy: "104", r: "38", fill: "#ffcfb3", stroke: "#0b0f17", strokeWidth: "4" }),
        React.createElement("g", { transform: "rotate(-6 130 100)" },
            React.createElement("rect", { x: "98", y: "88", width: "24", height: "18", rx: "4", fill: "rgba(255,255,255,0.4)", stroke: "#0b0f17", strokeWidth: "3" }),
            React.createElement("rect", { x: "136", y: "88", width: "24", height: "18", rx: "4", fill: "rgba(255,255,255,0.4)", stroke: "#0b0f17", strokeWidth: "3" }),
            React.createElement("circle", { cx: "110", cy: "97", r: "3.5", fill: "#0b0f17" }),
            React.createElement("circle", { cx: "148", cy: "97", r: "3.5", fill: "#0b0f17" })),
        React.createElement("ellipse", { cx: "130", cy: "126", rx: "9", ry: "7", fill: "#0b0f17" }),
        React.createElement("path", { d: "M64 166 L196 166 L206 316 L54 316 Z", fill: "#6b705c", stroke: "#0b0f17", strokeWidth: "4.5" }),
        React.createElement("rect", { x: "148", y: "216", width: "46", height: "58", rx: "3", fill: "#fef3c7", stroke: "#0b0f17", strokeWidth: "3", transform: "rotate(-8 171 245)" }),
        React.createElement("circle", { cx: "170", cy: "242", r: "10", fill: "#ff9ebb", stroke: "#0b0f17", strokeWidth: "2" })));
}
export const CharacterPortrait = ({ charId, expression, speaking }) => {
    return (React.createElement("div", { className: `portrait-wrap ${speaking ? 'is-speaking' : 'is-dimmed'}` },
        React.createElement("svg", { viewBox: "0 0 260 320", className: "portrait-svg", role: "img", "aria-label": `${charId} (${expression})` },
            charId === 'b0b' && React.createElement(RobotBob, { expression: expression }),
            charId === 'boss' && React.createElement(BossBot, { expression: expression }),
            charId === 'slicerina' && React.createElement(Slicerina, { expression: expression }),
            charId === 'gordy' && React.createElement(Gordy, { expression: expression }),
            charId === 'barnaby' && React.createElement(Barnaby, { expression: expression }),
            charId === 'clara' && React.createElement(Clara, { expression: expression }),
            charId === 'pierre' && React.createElement(Pierre, { expression: expression }),
            charId === 'fred' && React.createElement(Fred, null))));
};
