/** Node.js & full public entrypoint for oops. */
import { NodeRuntimeAdapter } from "./platform/node.js";
import { setRuntime } from "./platform/runtime.js";
import { detectShell, setShell } from "./shells/index.js";
setRuntime(new NodeRuntimeAdapter());
setShell(detectShell());
export * from "./browser.js";
export { NodeRuntimeAdapter } from "./platform/node.js";
export { listTarEntries, listZipEntries } from "./archive.js";
export { main as runCli } from "./entrypoints/main.js";
export { printAlias } from "./entrypoints/alias.js";
export { fixCommand } from "./entrypoints/fixCommand.js";
export { runNotConfigured } from "./entrypoints/notConfigured.js";
//# sourceMappingURL=index.js.map