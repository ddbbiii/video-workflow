import { defineConfig } from 'vite';
import {createRequire} from 'node:module';
import {mkdir, rename, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {randomUUID} from 'node:crypto';

const require = createRequire(import.meta.url);
const motionCanvas = require('@motion-canvas/vite-plugin').default;
const frameDirectory = resolve(process.env.MOTION_FRAME_DIRECTORY ?? join(tmpdir(), `motion-canvas-frames-${process.pid}`));

function motionFrameSink() {
  return {
    name: 'motion-story-frame-sink',
    configureServer(server) {
      server.httpServer.keepAliveTimeout = 120_000;
      server.httpServer.headersTimeout = 125_000;
      server.middlewares.use(async (request, response, next) => {
        if (request.method !== 'POST' || !request.url?.startsWith('/__motion-story-frame/')) {
          next();
          return;
        }

        const fileName = request.url.slice('/__motion-story-frame/'.length);
        if (!/^\d{6}\.png$/.test(fileName)) {
          response.statusCode = 400;
          response.end('Invalid Motion Canvas frame name');
          return;
        }

        const chunks = [];
        for await (const chunk of request) chunks.push(chunk);
        await mkdir(frameDirectory, {recursive: true});
        const temporaryPath = join(frameDirectory, `.${fileName}.${randomUUID()}.tmp`);
        try {
          await writeFile(temporaryPath, Buffer.concat(chunks), {flag: 'wx'});
          await rename(temporaryPath, join(frameDirectory, fileName));
        } catch (error) {
          await rm(temporaryPath, {force: true});
          throw error;
        }
        response.statusCode = 204;
        response.end();
      });
    },
  };
}

export default defineConfig({
  plugins: [motionCanvas(), motionFrameSink()],
});
