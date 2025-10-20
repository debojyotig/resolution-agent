/**
 * Legacy config for backward compatibility
 * Use config/settings.ts for comprehensive configuration
 */
import { getSettings } from "./config/settings";

const settings = getSettings();

type Config = {
  includeLeftSidebar: boolean;
  includeRightSidebar: boolean;
};

const config: Config = {
  includeLeftSidebar: settings.includeLeftSidebar,
  includeRightSidebar: settings.includeRightSidebar,
};

export default config;
