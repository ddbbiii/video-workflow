import { simulate } from '../../20261124-rings-300-sfx/simulation/model.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const configPath = path.join(root, 'simulation/config.json');
const config = JSON.parse(await readFile(configPath, 'utf8'));
if (config.total !== 500) throw new Error('This experiment must keep 500 rings.');

const trace = simulate(config);
if (!trace.result.complete || trace.result.passes !== 500) throw new Error('500 rings were not all breached.');
const end = trace.result.completeTime;
const frames = Math.ceil((end + 0.65) * config.fps);
const duration = frames / config.fps;
const rawCamera = trace.states.map(state => {
  const active = state.consumed < config.total
    ? config.initialRadius + state.consumed * config.spacing - state.offset : 0;
  const extent = Math.max(active + config.ballRadius, Math.abs(state.x) + config.ballRadius,
    Math.abs(state.y) * config.width / config.height + config.ballRadius);
  return Math.min(1.85, config.width * 0.43 / extent);
});
const camera = [...rawCamera];
const rate = 0.38 / config.fps;
for (let i = camera.length - 2; i >= 0; i--) camera[i] = Math.min(camera[i], camera[i + 1] * Math.exp(rate));
for (let i = 1; i < camera.length; i++) camera[i] = Math.min(camera[i], camera[i - 1] * Math.exp(rate));
trace.camera = camera;
trace.output = { frames, duration, fps: config.fps, width: config.width, height: config.height };

let outside = 0;
let responseFailures = 0;
let minimumBallDiameter = Infinity;
let maximumBallDiameter = 0;
for (let i = 0; i < trace.states.length; i++) {
  const state = trace.states[i];
  const scale = camera[i];
  const radius = config.ballRadius * scale;
  if (Math.abs(state.x) * scale + radius > config.width / 2 ||
      Math.abs(state.y) * scale + radius > config.height / 2) outside++;
  minimumBallDiameter = Math.min(minimumBallDiameter, radius * 2);
  maximumBallDiameter = Math.max(maximumBallDiameter, radius * 2);
}
const passes = trace.events.filter(event => event.type === 'pass');
const bounces = trace.events.filter(event => event.type === 'bounce');
for (const event of bounces) {
  const separation = (event.vx_after - event.wallVx) * event.nx + (event.vy_after - event.wallVy) * event.ny;
  if (separation < -0.01) responseFailures++;
}
if (outside || responseFailures || trace.result.postSolvePenetration > 0.01) {
  throw new Error(`Trace QA failed: outside=${outside}, responseFailures=${responseFailures}, penetration=${trace.result.postSolvePenetration}`);
}

const qa = {
  rings: config.total,
  passes: passes.length,
  bounces: bounces.length,
  complete_time_seconds: end,
  gap_width_profile: {
    min_radians: Math.min(...trace.shapes.map(shape => shape.width)),
    max_radians: Math.max(...trace.shapes.map(shape => shape.width)),
    cycle_layers: config.gapCycleLayers,
    cycle_count: Math.ceil(config.total / config.gapCycleLayers),
    samples: [0, config.gapCycleLayers - 1, config.gapCycleLayers, config.gapCycleLayers * 2 - 1, config.gapCycleLayers * 2]
      .filter(id => id < config.total).map(id => ({ ring_id: id, width_radians: trace.shapes[id].width })),
  },
  output: trace.output,
  final_frame_is_after_all_passes: duration > end,
  ball_outside_frames: outside,
  post_solve_penetration: trace.result.postSolvePenetration,
  bounce_response_failures: responseFailures,
  ball_diameter_pixels: [minimumBallDiameter, maximumBallDiameter],
  camera_scale_range: [Math.min(...camera), Math.max(...camera)],
};
await mkdir(path.join(root, 'simulation'), { recursive: true });
await mkdir(path.join(root, 'qa'), { recursive: true });
await writeFile(path.join(root, 'simulation/config.json'), JSON.stringify(config, null, 2) + '\n');
await writeFile(path.join(root, 'simulation/trace.json'), JSON.stringify(trace));
await writeFile(path.join(root, 'qa/physics.json'), JSON.stringify(qa, null, 2) + '\n');
console.log(JSON.stringify(qa, null, 2));
