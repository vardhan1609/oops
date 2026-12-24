"use strict";
/** Pure-TypeScript ANSI/VT escape and line-editing renderer. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderTerminalLines = renderTerminalLines;
const ANSI_OSC_RE = /\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g;
const ANSI_CSI_RE = /\x1b\[[0-?]*[ -/]*[@-~]/g;
const ANSI_SINGLE_RE = /\x1b[@-Z\\-_]/g;
function renderTerminalLines(lines) {
    return lines.map((raw) => {
        let text = raw
            .replace(ANSI_OSC_RE, "")
            .replace(ANSI_CSI_RE, "")
            .replace(ANSI_SINGLE_RE, "")
            .replace(/\r?\n$/, "");
        if (text.includes("\r")) {
            text = text.split("\r").at(-1) ?? "";
        }
        const chars = [];
        for (const ch of text) {
            if (ch === "\b") {
                chars.pop();
            }
            else {
                chars.push(ch);
            }
        }
        return chars.join("");
    });
}
//# sourceMappingURL=ansi.js.map