import {spawn} from 'node:child_process';
import {dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const inputDirectory = process.argv[2];
if (!inputDirectory) {
  throw new Error('Usage: pnpm render:character-set <characters-directory> [scene] [duration-seconds]');
}

const charactersDirectory = resolve(projectRoot, inputDirectory);
const testsRoot = join(projectRoot, 'tests');
const episodesRoot = resolve(projectRoot, '..', 'episodes');
const relativeToTests = relative(testsRoot, charactersDirectory);
const relativeToEpisodes = relative(episodesRoot, charactersDirectory);
const insideTests = !isAbsolute(relativeToTests) && !relativeToTests.startsWith(`..${sep}`);
const insideEpisodes = !isAbsolute(relativeToEpisodes) && !relativeToEpisodes.startsWith(`..${sep}`);
if (!insideTests && !insideEpisodes) {
  throw new Error('Character input must be inside this project tests folder or a suspense episode');
}

const characterSource = relative(projectRoot, charactersDirectory).split(sep).join('/');
const characterSet = insideTests ? relativeToTests.split(sep)[0] : relativeToEpisodes.split(sep)[0];
const reviewPath = insideTests ? join(dirname(charactersDirectory), 'review.html') : join(charactersDirectory, 'review.html');
const episodeOutputDirectory = insideEpisodes
  ? join(dirname(charactersDirectory), 'video', 'dynamic', 'character-animation')
  : undefined;
const sceneName = process.argv[3] ?? 'uncanny-workflow';
const duration = process.argv[4] ?? (sceneName === 'uncanny-workflow' ? '8' : '20');

function runNodeScript(scriptPath, environment = process.env, args = []) {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(process.execPath, [scriptPath, ...args], {
      cwd: projectRoot,
      env: environment,
      stdio: 'inherit',
    });
    child.once('error', rejectRun);
    child.once('close', code => {
      if (code === 0) resolveRun();
      else rejectRun(new Error(`${scriptPath} exited with code ${code}`));
    });
  });
}

await runNodeScript(join(projectRoot, 'scripts', 'build_characters.mjs'), process.env, [
  relative(projectRoot, charactersDirectory),
  relative(projectRoot, reviewPath),
]);
await runNodeScript(join(projectRoot, 'scripts', 'render-motion-story.mjs'), {
  ...process.env,
  CHARACTER_SET: characterSet,
  CHARACTER_SOURCE: characterSource,
  MOTION_SCENE: sceneName,
  MOTION_DURATION: duration,
  ...(episodeOutputDirectory ? {
    MOTION_OUTPUT_DIRECTORY: relative(projectRoot, episodeOutputDirectory),
  } : {}),
});
