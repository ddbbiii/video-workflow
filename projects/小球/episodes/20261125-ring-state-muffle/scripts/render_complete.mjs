import { chromium } from '../../20261122-escape-rings/renderers/pixi/node_modules/playwright/index.mjs';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const trace = JSON.parse(await readFile(path.join(root, 'simulation/trace.json'), 'utf8'));
const frames = trace.output.frames;
const output = path.join(root, 'video/500环全部突破_DJ人声版.mp4');
const server = createServer(async (req, res) => {
  try {
    const requestPath = decodeURIComponent(req.url.split('?')[0]);
    const file = requestPath === '/scene.html'
      ? path.resolve(root, '../20261124-rings-300-sfx/scene.html')
      : path.resolve(root, `.${requestPath}`);
    const sharedRenderer = path.resolve(root, '../20261124-rings-300-sfx');
    if (!file.startsWith(root) && !file.startsWith(sharedRenderer)) throw new Error('Invalid path');
    const body = await readFile(file);
    res.setHeader('Content-Type', path.extname(file) === '.html' ? 'text/html' : 'application/json');
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const browser = await chromium.launch({ headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/scene.html`);
  await page.evaluate(() => window.loadVariant('complete'));

  const encoder = spawn('ffmpeg', [
    '-v', 'error', '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', '60', '-i', 'pipe:0',
    '-i', path.join(root, 'audio/sfx-events.wav'), '-i', path.join(root, 'audio/music-full-state-muffle-reverb.wav'),
    '-filter_complex', '[1:a][2:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.82:attack=5:release=80:latency=1:level=0,volume=0.8[a]',
    '-map', '0:v:0', '-map', '[a]', '-frames:v', String(frames), '-c:v', 'libx264', '-preset', 'fast',
    '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart',
    '-metadata', 'comment=500-ring opening-cycle DJ vocal remix; see experiment README', output,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });
  let stderr = '';
  encoder.stderr.on('data', chunk => { stderr += chunk; });
  const done = once(encoder, 'close');
  for (let frame = 0; frame < frames; frame++) {
    const jpg = await page.evaluate(index => {
      window.drawFrame(index);
      return document.querySelector('canvas').toDataURL('image/jpeg', 0.96).split(',')[1];
    }, frame);
    if (!encoder.stdin.write(Buffer.from(jpg, 'base64'))) await once(encoder.stdin, 'drain');
    if (frame % 600 === 0) console.log(`Rendered ${frame}/${frames}`);
  }
  encoder.stdin.end();
  const [code] = await done;
  if (code) throw new Error(stderr || `ffmpeg exited with ${code}`);
  if (errors.length) throw new Error(errors.join('\n'));

  const keyframes = [0, Math.round(trace.result.completeTime * 60), frames - 31];
  for (const frame of keyframes) {
    await page.evaluate(index => window.drawFrame(index), frame);
    await page.locator('canvas').screenshot({ path: path.join(root, `qa/frame-${String(frame).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 90 });
  }
  await writeFile(path.join(root, 'qa/render.json'), JSON.stringify({
    page_errors: errors,
    frames,
    fps: trace.output.fps,
    rings: trace.config.total,
    all_rings_breached_at_seconds: trace.result.completeTime,
    video_ends_after_breakthrough_seconds: trace.output.duration - trace.result.completeTime,
    audio_tracks: ['sfx-events.wav', 'music-full-state-muffle-reverb.wav'],
  }, null, 2) + '\n');
} finally {
  await browser.close();
  server.close();
}
