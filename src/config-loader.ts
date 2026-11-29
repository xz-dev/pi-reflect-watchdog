import { CONFIG_DIR_NAME, getAgentDir } from "@earendil-works/pi-coding-agent";
import { type ConfigFileIO, loadWatchdogConfig } from "./config-files.js";

export type { ConfigFileIO, LoadedConfig } from "./config-files.js";

export function loadRuntimeConfig(
	cwd: string,
	trusted: boolean,
	io?: ConfigFileIO,
	agentDir = getAgentDir(),
) {
	return loadWatchdogConfig(cwd, trusted, agentDir, CONFIG_DIR_NAME, io);
}
