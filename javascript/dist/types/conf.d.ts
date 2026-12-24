/** Runtime configuration manager supporting defaults, JSON/JS config, env vars, and CLI overrides. */
import { ALL_ENABLED, DEFAULT_RULES, type OopsSettingsData } from "./constants.js";
export interface CliArgOverrides {
    yes?: boolean;
    debug?: boolean;
    repeat?: boolean;
}
export declare class Settings {
    data: OopsSettingsData;
    userDir: string;
    reset(): void;
    init(args?: CliArgOverrides): this;
    getUserDirPath(): string;
    private setupUserDir;
    private initSettingsFile;
    private settingsFromFile;
    private rulesFromEnv;
    private priorityFromEnv;
    private valFromEnv;
    private settingsFromEnv;
    private settingsFromArgs;
}
export declare const settings: Settings;
export { ALL_ENABLED, DEFAULT_RULES };
