#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const notConfigured_js_1 = require("./entrypoints/notConfigured.cjs");
const node_js_1 = require("./platform/node.cjs");
const runtime_js_1 = require("./platform/runtime.cjs");
const index_js_1 = require("./shells/index.cjs");
(0, runtime_js_1.setRuntime)(new node_js_1.NodeRuntimeAdapter());
(0, index_js_1.setShell)((0, index_js_1.detectShell)());
(0, notConfigured_js_1.runNotConfigured)();
//# sourceMappingURL=firstuseCli.js.map