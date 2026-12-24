#!/usr/bin/env node
import { main } from "./entrypoints/main.js";
import { NodeRuntimeAdapter } from "./platform/node.js";
import { setRuntime } from "./platform/runtime.js";
import { detectShell, setShell } from "./shells/index.js";
setRuntime(new NodeRuntimeAdapter());
setShell(detectShell());
main(process.argv.slice(1))
    .then((code) => {
    process.exitCode = code;
})
    .catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
});
//# sourceMappingURL=cli.js.map