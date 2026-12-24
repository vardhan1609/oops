"use strict";
/** Node.js & full public entrypoint for oops. */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runNotConfigured = exports.fixCommand = exports.printAlias = exports.runCli = exports.listZipEntries = exports.listTarEntries = exports.NodeRuntimeAdapter = void 0;
const node_js_1 = require("./platform/node.cjs");
const runtime_js_1 = require("./platform/runtime.cjs");
const index_js_1 = require("./shells/index.cjs");
(0, runtime_js_1.setRuntime)(new node_js_1.NodeRuntimeAdapter());
(0, index_js_1.setShell)((0, index_js_1.detectShell)());
__exportStar(require("./browser.cjs"), exports);
var node_js_2 = require("./platform/node.cjs");
Object.defineProperty(exports, "NodeRuntimeAdapter", { enumerable: true, get: function () { return node_js_2.NodeRuntimeAdapter; } });
var archive_js_1 = require("./archive.cjs");
Object.defineProperty(exports, "listTarEntries", { enumerable: true, get: function () { return archive_js_1.listTarEntries; } });
Object.defineProperty(exports, "listZipEntries", { enumerable: true, get: function () { return archive_js_1.listZipEntries; } });
var main_js_1 = require("./entrypoints/main.cjs");
Object.defineProperty(exports, "runCli", { enumerable: true, get: function () { return main_js_1.main; } });
var alias_js_1 = require("./entrypoints/alias.cjs");
Object.defineProperty(exports, "printAlias", { enumerable: true, get: function () { return alias_js_1.printAlias; } });
var fixCommand_js_1 = require("./entrypoints/fixCommand.cjs");
Object.defineProperty(exports, "fixCommand", { enumerable: true, get: function () { return fixCommand_js_1.fixCommand; } });
var notConfigured_js_1 = require("./entrypoints/notConfigured.cjs");
Object.defineProperty(exports, "runNotConfigured", { enumerable: true, get: function () { return notConfigured_js_1.runNotConfigured; } });
//# sourceMappingURL=index.js.map