/** Browser-safe core entrypoint for oops (zero Node builtins). */

export const VERSION = "1.0.0";

export {
  ACTION_ABORT,
  ACTION_NEXT,
  ACTION_PREVIOUS,
  ACTION_SELECT,
  ALL_ENABLED,
  ARGUMENT_PLACEHOLDER,
  DEFAULT_ALIAS,
  DEFAULT_PRIORITY,
  DEFAULT_RULES,
  GenConst,
  KEY_CTRL_C,
  KEY_CTRL_N,
  KEY_CTRL_P,
  KEY_DOWN,
  KEY_UP,
  createDefaultSettings,
} from "./constants.js";
export {
  ConfigurationError,
  EmptyCommandError,
  NoRuleMatchedError,
  OopsError,
  OutputReaderError,
  RuleLoadError,
  ScriptNotInLogError,
  ShellError,
  UnsupportedPlatformError,
} from "./errors.js";
export { Settings, settings } from "./conf.js";
export { SequenceMatcher, getCloseMatches as difflibCloseMatches } from "./difflib.js";
export { Parser, type ParsedArgs } from "./parser.js";
export {
  Command,
  CorrectedCommand,
  Rule,
  type GetNewCommandFn,
  type MatchFn,
  type RuleDefinition,
  type SideEffectFn,
} from "./types.js";
export {
  AsyncCorrector,
  Corrector,
  getAllExecutables,
  getCorrectedCommands,
  getCorrectedCommandsAsync,
  getRules,
  organizeCommands,
  registerCustomRules,
} from "./corrector.js";
export {
  CommandSelector,
  getNoMatchMessage,
  mapKeyToAction,
  selectCommand,
} from "./ui.js";
export {
  BrowserRuntimeAdapter,
  getRuntime,
  setRuntime,
  type ExecResult,
  type RuntimeAdapter,
} from "./platform/runtime.js";
export {
  Cache,
  cache,
  cacheConfig,
  defaultSettings,
  forApp,
  formatRawScript,
  getAlias,
  getAllMatchedCommands,
  getCloseMatches,
  getClosest,
  isApp,
  memoize,
  memoizeConfig,
  replaceArgument,
  replaceCommand,
  which,
} from "./utils.js";
export {
  detectShell,
  GenericShell,
  setShell,
  shell,
  shells,
  shlexQuote,
  shlexSplit,
} from "./shells/index.js";
export { BUNDLED_RULE_DEFINITIONS, BUNDLED_RULE_NAMES } from "./rules/index.js";
