import {createSettingsMetadata, DefaultPlugin, Logger, ObjectMetaField, ProjectMetadata, Renderer, Vector2} from '@motion-canvas/core';
import projectSettings from '../src/project';

const status = document.querySelector<HTMLParagraphElement>('#status');
if (!status) throw new Error('Motion Canvas render status element is missing');
const renderError = (error: unknown) => {
  const message = error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error);
  status.textContent = message;
  status.dataset.error = 'true';
  document.documentElement.dataset.ready = 'true';
};

window.addEventListener('error', event => renderError(event.error ?? event.message));
window.addEventListener('unhandledrejection', event => renderError(event.reason));

const query = new URLSearchParams(window.location.search);
const sceneName = query.get('scene') ?? 'counter-interaction';
const duration = Number(query.get('duration') ?? (['uncanny-workflow', 'counter-interaction'].includes(sceneName) ? 8 : 20));
const scenes = projectSettings.scenes.filter(scene => scene.name === sceneName);
if (scenes.length !== 1) throw new Error(`The ${sceneName} scene was not found`);

const frameExporter = {
  id: 'motion-story-png-sequence',
  displayName: 'Motion Canvas PNG sequence',
  meta: () => new ObjectMetaField('Motion Canvas PNG sequence', {}),
  async create() {
    return {
      async handleFrame(canvas: HTMLCanvasElement, frame: number, _sceneFrame: number, _sceneName: string, signal: AbortSignal) {
        if (signal.aborted) return;
        const blob = await new Promise<Blob>((resolveBlob, rejectBlob) => {
          canvas.toBlob(result => result ? resolveBlob(result) : rejectBlob(new Error('Could not encode rendered frame')), 'image/png');
        });
        const fileName = `${String(frame).padStart(6, '0')}.png`;
        for (let attempt = 0; ; attempt += 1) {
          try {
            const response = await fetch(`/__motion-story-frame/${fileName}`, {method: 'POST', body: blob});
            if (!response.ok) throw new Error(`Could not save rendered frame ${frame}: ${response.status}`);
            return;
          } catch (error) {
            if (signal.aborted) return;
            if (attempt >= 8) throw error;
            await new Promise(resolve => setTimeout(resolve, Math.min(2000, 180 * 2 ** attempt)));
          }
        }
      },
    };
  },
};

const renderProject = {
  name: 'motion-story-verification',
  scenes,
  plugins: [DefaultPlugin(), {name: 'motion-story-png-exporter', exporters: () => [frameExporter]}],
  logger: new Logger(),
  settings: createSettingsMetadata(),
  versions: {core: '3.17.2', two: '3.17.2', ui: null, vitePlugin: null},
  variables: {},
  experimentalFeatures: false,
  meta: undefined as unknown as ProjectMetadata,
};
renderProject.meta = new ProjectMetadata(renderProject);
const renderer = new Renderer(renderProject);
const errors: unknown[] = [];
renderer.onStateChanged.subscribe(state => {
  status.textContent = state === 1 ? 'Motion Canvas 正在逐帧渲染...' : 'Motion Canvas 正在结束渲染...';
});
renderProject.logger.onLogged.subscribe(entry => {
  if (entry.level === 'error') errors.push({message: entry.message, stack: entry.stack});
});

try {
  await renderer.render({
    name: 'motion-story-verification',
    range: [0, duration],
    fps: 24,
    size: new Vector2(1920, 1080),
    resolutionScale: 1,
    colorSpace: 'srgb',
    background: null,
    exporter: {name: 'motion-story-png-sequence', options: {}},
  });

  if (errors.length > 0) throw new Error(`Motion Canvas render failed: ${JSON.stringify(errors)}`);
  status.textContent = 'Motion Canvas 渲染完成';
  document.documentElement.dataset.ready = 'true';
} catch (error) {
  renderError(error);
}
