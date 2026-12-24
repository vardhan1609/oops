#!/usr/bin/env node
import { runNotConfigured } from "./entrypoints/notConfigured.js";
import { NodeRuntimeAdapter } from "./platform/node.js";
import { setRuntime } from "./platform/runtime.js";
import { detectShell, setShell } from "./shells/index.js";
setRuntime(new NodeRuntimeAdapter());
setShell(detectShell());
runNotConfigured();
//# sourceMappingURL=firstuseCli.js.map