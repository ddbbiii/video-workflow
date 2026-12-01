import {existsSync} from 'node:fs';
import {Config} from '@remotion/cli/config';

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (process.platform === 'darwin' && existsSync(chrome)) {
  Config.setBrowserExecutable(chrome);
  Config.setChromeMode('chrome-for-testing');
}

Config.setConcurrency(3);
