import {spawn} from 'node:child_process';
import {execFileSync} from 'node:child_process';
import {copyFile, mkdir, mkdtemp, readdir, rm, stat, access} from 'node:fs/promises';
import {constants} from 'node:fs';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const characterSet = process.env.CHARACTER_SET ?? 'workflow-migration-pilot';
const characterSource = process.env.CHARACTER_SOURCE ?? `tests/${characterSet}/characters`;
const sceneName = process.env.MOTION_SCENE ?? 'counter-interaction';
const isUncannyWorkflow = sceneName === 'uncanny-workflow';
const outputDirectoryName = process.env.MOTION_OUTPUT_DIRECTORY ?? (sceneName === 'counter-interaction' ? 'counter-review' : `${sceneName}-${characterSet}`);
const outputDirectory = resolve(projectRoot, outputDirectoryName.startsWith('../') ? outputDirectoryName : join('output', outputDirectoryName));
const frameDirectory = await mkdtemp(join(tmpdir(), 'motion-story-frames-'));
const videoFileName = isUncannyWorkflow ? '伪人通用动作流程验证.mp4' : `${sceneName}-${characterSet}.mp4`;
const posterFileName = isUncannyWorkflow ? '伪人通用动作关键帧.png' : `${sceneName}-${characterSet}-keyframe.png`;
const videoPath = join(outputDirectory, videoFileName);
const posterPath = join(outputDirectory, posterFileName);
const duration = Number(process.env.MOTION_DURATION ?? (['uncanny-workflow', 'counter-interaction'].includes(sceneName) ? 8 : 20));
if (!Number.isFinite(duration) || duration <= 0) throw new Error('MOTION_DURATION must be a positive number of seconds');
const frameCount = Math.round(duration * 24);
const startFrame = Number(process.env.MOTION_START_FRAME ?? 0);
if (!Number.isSafeInteger(startFrame) || startFrame < 0) throw new Error('MOTION_START_FRAME must be a non-negative integer');
const posterFrame = Math.min(frameCount - 1, Math.round(duration * 0.45 * 24));
const viteEntry = join(projectRoot, 'node_modules', 'vite', 'bin', 'vite.js');
const chromeProfile = await mkdtemp(join(tmpdir(), 'motion-story-chrome-'));

let vite;
let chrome;
let socket;
let nextCommandId = 0;
const pendingCommands = new Map();
const waitForEvent = (eventName, timeout = 15000) => new Promise((resolveEvent, rejectEvent) => {
  const timeoutId = setTimeout(() => rejectEvent(new Error(`Timed out waiting for ${eventName}`)), timeout);
  const listener = message => {
    const event = JSON.parse(message.data);
    if (event.method === eventName) {
      clearTimeout(timeoutId);
      socket.removeEventListener('message', listener);
      resolveEvent(event.params);
    }
  };
  socket.addEventListener('message', listener);
});

function send(method, params = {}) {
  const id = ++nextCommandId;
  const response = new Promise((resolveResponse, rejectResponse) => pendingCommands.set(id, {resolveResponse, rejectResponse}));
  socket.send(JSON.stringify({id, method, params}));
  return response;
}

async function findFreePort() {
  const server = createServer();
  await new Promise((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(0, '127.0.0.1', resolveListen);
  });
  const {port} = server.address();
  await new Promise((resolveClose, rejectClose) => server.close(error => error ? rejectClose(error) : resolveClose()));
  return port;
}

async function findExecutable(environmentValue, candidates, commandName) {
  const paths = [environmentValue, ...candidates].filter(Boolean);
  for (const path of paths) {
    try {
      await access(path, constants.X_OK);
      return path;
    } catch {}
  }

  try {
    return execFileSync('which', [commandName], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']}).trim();
  } catch {
    throw new Error(`Could not find ${commandName}. Set ${commandName === 'ffmpeg' ? 'FFMPEG_BIN' : 'CHROME_BIN'} to its executable path.`);
  }
}

async function waitForServer(port) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/render-motion.html`);
      if (response.ok) return;
    } catch {}
    await new Promise(resolveDelay => setTimeout(resolveDelay, 250));
  }
  throw new Error('The temporary Vite render server did not start');
}

async function waitForChrome(port) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return;
    } catch {}
    await new Promise(resolveDelay => setTimeout(resolveDelay, 250));
  }
  throw new Error('Chrome DevTools did not start');
}

try {
  const chromePath = await findExecutable(process.env.CHROME_BIN, [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ], 'google-chrome');
  const ffmpegPath = await findExecutable(process.env.FFMPEG_BIN, ['/Users/mac/bin/ffmpeg'], 'ffmpeg');
  const appPort = await findFreePort();
  const debugPort = await findFreePort();
  vite = spawn(process.execPath, [viteEntry, '--host', '127.0.0.1', '--port', String(appPort), '--strictPort'], {
    cwd: projectRoot,
    env: {...process.env, MOTION_FRAME_DIRECTORY: frameDirectory},
    stdio: 'ignore',
  });
  await waitForServer(appPort);
  chrome = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--no-sandbox',
    '--remote-allow-origins=*',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${chromeProfile}`,
    'about:blank',
  ], {stdio: 'ignore'});
  await mkdir(outputDirectory, {recursive: true});
  await waitForChrome(debugPort);
  const targetResponse = await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, {method: 'PUT'});
  const target = await targetResponse.json();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolveSocket, rejectSocket) => {
    socket.addEventListener('open', resolveSocket, {once: true});
    socket.addEventListener('error', rejectSocket, {once: true});
  });
  socket.addEventListener('message', message => {
    const response = JSON.parse(message.data);
    if (response.id && pendingCommands.has(response.id)) {
      const {resolveResponse, rejectResponse} = pendingCommands.get(response.id);
      pendingCommands.delete(response.id);
      if (response.error) rejectResponse(new Error(response.error.message));
      else resolveResponse(response.result);
    }
  });

  await send('Page.enable');
  await send('Runtime.enable');
  const loaded = waitForEvent('Page.loadEventFired');
  await send('Page.navigate', {
    url: `http://127.0.0.1:${appPort}/render-motion.html?characters=${encodeURIComponent(characterSource)}&scene=${encodeURIComponent(sceneName)}&duration=${duration}&startFrame=${startFrame}`,
  });
  await loaded;

  let finalStatus = '';
  const maxRenderChecks = Math.max(120, Math.ceil(duration * 14));
  for (let attempt = 0; attempt < maxRenderChecks; attempt += 1) {
    const result = await send('Runtime.evaluate', {
      expression: '({ready: document.documentElement.dataset.ready === "true", error: document.documentElement.dataset.error === "true", status: document.querySelector("#status")?.textContent})',
      returnByValue: true,
    });
    const state = result.result.value;
    finalStatus = state.status;
    if (state.error) throw new Error(`Motion Canvas render error: ${state.status}`);
    if (state.status?.startsWith('Motion Canvas render failed:')) throw new Error(state.status);
    if (state.ready) break;
    if (state.status?.startsWith('Uncaught')) throw new Error(state.status);
    await new Promise(resolveDelay => setTimeout(resolveDelay, 500));
    if (attempt === maxRenderChecks - 1) throw new Error(`Motion Canvas render did not finish: ${state.status}`);
  }

  console.log('Motion Canvas status:', finalStatus);
  const frames = (await readdir(frameDirectory)).filter(name => name.endsWith('.png')).sort();
  if (frames.length < frameCount) throw new Error(`Expected at least ${frameCount} rendered frames, received ${frames.length}`);
  await new Promise((resolveExit, rejectExit) => {
    const encode = spawn(ffmpegPath, [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-framerate', '24', '-start_number', '0',
      '-i', join(frameDirectory, '%06d.png'),
      '-frames:v', String(frameCount), '-an', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart', videoPath,
    ], {stdio: 'inherit'});
    encode.on('error', rejectExit);
    encode.on('close', code => code === 0 ? resolveExit() : rejectExit(new Error(`FFmpeg exited with ${code}`)));
  });

  const posterFile = join(frameDirectory, `${String(posterFrame).padStart(6, '0')}.png`);
  const posterInfo = await stat(posterFile);
  if (posterInfo.size === 0) throw new Error('Motion Canvas poster frame is empty');
  await copyFile(posterFile, posterPath);
  console.log(`Rendered ${frames.length} Motion Canvas frames and encoded ${videoPath}`);
} finally {
  socket?.close();
  chrome?.kill('SIGTERM');
  vite?.kill('SIGTERM');
  await rm(chromeProfile, {recursive: true, force: true, maxRetries: 5, retryDelay: 100}).catch(() => {});
  await rm(frameDirectory, {recursive: true, force: true, maxRetries: 5, retryDelay: 100}).catch(() => {});
}
