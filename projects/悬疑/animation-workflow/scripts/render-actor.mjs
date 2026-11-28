import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const actors = {
  'island-visitor': {scene: 'visitor-full-body', output: 'visitor-review'},
  'harbor-clerk': {scene: 'clerk-full-body', output: 'clerk-review'},
};
const actor = actors[process.argv[2]];
if (!actor) throw new Error('Choose island-visitor or harbor-clerk');
const result = spawnSync(process.execPath, [fileURLToPath(new URL('./render-motion-story.mjs', import.meta.url))], {
  stdio: 'inherit',
  env: {...process.env, MOTION_SCENE: actor.scene, MOTION_DURATION: '5', MOTION_OUTPUT_DIRECTORY: actor.output},
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
