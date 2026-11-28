import { existsSync } from 'node:fs';
import { Config } from '@remotion/cli/config';

const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (process.platform === 'darwin' && existsSync(macChrome)) {
  Config.setBrowserExecutable(macChrome);
  Config.setChromeMode('chrome-for-testing');
}
Config.setConcurrency(3);
