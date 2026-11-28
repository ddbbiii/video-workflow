import React, { useCallback, useRef } from 'react';
import {
  AbsoluteFill, Easing, Img, Sequence, cancelRender, interpolate, staticFile, useCurrentFrame,
} from 'remotion';

export const shotFrames = { paper: 84, diagram: 96, field: 108 };

const serif = '"Songti SC", "Noto Serif CJK SC", serif';
const mono = '"Courier New", monospace';
const ease = Easing.bezier(0.24, 0.68, 0.28, 1);
const grain = encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="168" height="168"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".72" numOctaves="3" stitchTiles="stitch"/></filter><path d="M0 0h168v168H0z" filter="url(#n)"/></svg>',
);
function reveal(frame: number, from: number, to: number) {
  return interpolate(frame, [from, to], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: ease,
  });
}

export const Tape: React.FC<{ strength?: number }> = ({ strength = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{
        backgroundImage: 'url("data:image/svg+xml,' + grain + '")',
        backgroundPosition: (frame * 67 % 168) + 'px ' + (frame * 31 % 168) + 'px',
        opacity: 0.19 * strength,
        mixBlendMode: 'soft-light',
      }} />
      <AbsoluteFill style={{
        opacity: 0.09 * strength,
        background: 'repeating-linear-gradient(180deg, #12231c 0px, #12231c 1px, transparent 2px, transparent 4px)',
        boxShadow: 'inset 0 0 46px 18px #080d0b',
      }} />
      <AbsoluteFill style={{ boxShadow: 'inset 0 0 150px 12px rgba(6, 10, 8, 0.25)' }} />
    </AbsoluteFill>
  );
};

function gradeNewspaper(photo: HTMLImageElement, canvas: HTMLCanvasElement) {
  // Sample at standard definition before the camera move and the final upscale.
  canvas.height = 576;
  canvas.width = Math.round(photo.naturalWidth * canvas.height / photo.naturalHeight);
  const context = canvas.getContext('2d');
  if (!context) {
    cancelRender(new Error('Newspaper grade requires a 2D canvas.'));
    return;
  }

  context.imageSmoothingQuality = 'high';
  context.filter = 'blur(0.42px)';
  context.drawImage(photo, 0, 0, canvas.width, canvas.height);
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = image.data;
  let grainSeed = 513;

  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
    const brightness = luminance / 255;
    grainSeed = (Math.imul(grainSeed, 1664525) + 1013904223) >>> 0;
    const paperGrain = (grainSeed / 0x100000000 - 0.5) * (12 - 8 * brightness);
    const tone = 3 + luminance * 0.93 - 27 * brightness ** 3 + paperGrain;
    pixels[index] = tone + 0.52 * (red - luminance) - 0.4;
    pixels[index + 1] = tone + 0.52 * (green - luminance);
    pixels[index + 2] = tone + 0.52 * (blue - luminance) + 0.8;
  }

  context.putImageData(image, 0, 0);
}

export const Paper: React.FC<{ photo?: string }> = ({ photo = 'newspaper-photo.png' }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const onPhotoLoad = useCallback((photo: HTMLImageElement) => {
    if (canvas.current) gradeNewspaper(photo, canvas.current);
  }, []);
  const frame = useCurrentFrame();
  const approach = reveal(frame, 10, 70);
  const settle = reveal(frame, 0, 14);
  const tapeJitter = [0, 0, 4, -2][frame] ?? 0;
  const horizontal = 2 * Math.sin(frame * 0.26) + tapeJitter;
  const vertical = 3 - 12 * approach + 1.8 * Math.sin(frame * 0.19);
  const roll = -0.26 + 0.22 * settle + 0.09 * Math.sin(frame * 0.23);
  const magnification = 1.025 + 0.06 * approach;
  const focusBlur = 0.35 + 1.8 * (1 - settle);

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#312820' }}>
      <Img
        src={staticFile(photo)}
        onImageFrame={onPhotoLoad}
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0 }}
      />
      <canvas
        ref={canvas}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: `${40 - 8.5 * approach}% center`,
          transformOrigin: '50% 46%',
          transform: `translate(${horizontal}px, ${vertical}px) rotate(${roll}deg) scale(${magnification})`,
          filter: `blur(${focusBlur}px)`,
        }}
      />
      <Tape strength={0.72} />
    </AbsoluteFill>
  );
};

const Specimen: React.FC<{ extension?: number }> = ({ extension = 0 }) => (
  <svg viewBox="0 0 350 470" width="100%" height="100%">
    <g fill="#102316">
      <path d="M90 229 Q117 210 146 215 Q185 210 220 217 Q250 207 276 223 Q294 238 285 260 Q273 285 252 289 Q212 283 178 284 Q121 295 100 273Z" />
      <path d="M269 225 Q298 233 320 251 Q326 263 316 267 Q301 249 272 248Z" />
      <path d="M105 261L124 269L116 332L110 404L103 420L86 421L88 411L95 404L97 339Z M131 267L151 272L145 343L149 380L158 407L141 411L130 396L126 341Z" />
      <path d="M225 272L247 259L257 314L237 359L243 415L224 420L216 359L234 315Z M250 266L272 254L282 311L269 356L277 399L289 414L267 416L256 395L251 351L262 314Z" />
      <path d={`M94 266 Q73 248 71 223 Q67 204 73 ${169 - extension} L94 ${153 - extension} Q107 ${162 - extension} 107 ${183 - extension} Q103 210 135 240 L117 269Z`} />
      <g transform={`translate(0 ${-extension})`}>
        <path d="M105 153 Q100 132 83 133 Q64 137 53 151 L29 162 Q22 167 25 178 L33 183 L54 184 Q68 184 82 171 L99 175Z" />
        <path d="M79 139 Q66 121 67 106 Q82 112 91 135Z M88 138 Q96 116 110 112 Q109 129 100 144Z" />
      </g>
    </g>
  </svg>
);

const Diagram: React.FC = () => {
  const frame = useCurrentFrame();
  const extension = 70 * reveal(frame, 23, 41);
  const measure = reveal(frame, 47, 63);
  const label = frame >= 60;
  const horizontalDrift = 1.65 * Math.sin(frame * 0.31);
  const broadcastText = '0 1px 2px #323e27, 3px 0 1px #94dc6899, -2px 0 #e7db8188';

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#294230', color: '#f0e8c7', fontFamily: serif }}>
      <AbsoluteFill style={{
        background: 'radial-gradient(ellipse at 54% 39%,#80ae4c,#619d39 50%,#377640 88%,#2b5736)',
        filter: `brightness(${1 + 0.022 * Math.sin(frame * 0.4)})`,
      }} />
      <AbsoluteFill style={{ transform: `translateX(${horizontalDrift}px)`, filter: 'blur(1.28px)' }}>
        <div style={{
          position: 'absolute', left: 75, top: 80, padding: '6px 17px 8px',
          fontSize: 34, fontWeight: 700, background: '#264d30cf', textShadow: broadcastText,
        }}>科普园地</div>
        <div style={{
          position: 'absolute', width: 435, height: 580, left: 195, bottom: 162,
          filter: 'drop-shadow(7px 1px 3px #58a24bc0)',
        }}><Specimen /></div>
        <div style={{
          position: 'absolute', width: 435, height: 580, left: 811, bottom: 162,
          filter: 'drop-shadow(7px 1px 3px #58a24bc0)',
        }}><Specimen extension={extension} /></div>
        <div style={{
          position: 'absolute', left: 341, top: 348, fontSize: 41, textShadow: broadcastText,
        }}>普通鹿</div>
        <div style={{
          position: 'absolute', left: 957, top: 284, fontSize: 41, textShadow: broadcastText,
        }}>目击个体</div>
        <div style={{
          position: 'absolute', left: 987, bottom: 475, width: 24, height: 147 * measure,
          borderBlock: '3px solid #f4f0dc', borderLeft: '3px dashed #f4f0dc',
          opacity: measure, boxShadow: '3px 0 2px #83ba5b',
        }} />
        <div style={{
          position: 'absolute', left: 1021, top: 518, fontSize: 39,
          opacity: label ? 1 : 0, textShadow: broadcastText,
        }}>颈部</div>
        <div style={{
          position: 'absolute', bottom: 105, width: '100%', textAlign: 'center',
          fontSize: 51, fontWeight: 700, textShadow: broadcastText,
        }}>{label ? '差异主要在颈部' : '把两种体态放在一起比对'}</div>
      </AbsoluteFill>
      <Tape strength={1.42} />
      <AbsoluteFill style={{
        pointerEvents: 'none',
        background: 'repeating-linear-gradient(0deg,#1733232c 0px,#1733232c 1px,transparent 2px,transparent 4px)',
        boxShadow: 'inset 10px 0 12px #122c1caa, inset -5px 0 10px #122c1c77',
      }} />
    </AbsoluteFill>
  );
};

const Field: React.FC = () => {
  const frame = useCurrentFrame();
  const search = reveal(frame, 2, 21);
  const zoom = reveal(frame, 24, 66);
  const correction = reveal(frame, 67, 79);
  const driftX = 23 * search - 38 * zoom + 11 * correction + 2.9 * Math.sin(frame * 0.23) + 1.6 * Math.sin(frame * 0.59);
  const driftY = 8 * search - 8 * zoom + 2.8 * Math.sin(frame * 0.17 + 1.1) + 1.1 * Math.sin(frame * 0.83);
  const roll = 0.23 * Math.sin(frame * 0.16) + 0.12 * Math.sin(frame * 0.57);
  const exposure = 1.12 + 0.019 * Math.sin(frame * 0.17) - 0.035 * Math.sin(Math.PI * zoom);
  const blur = 0.22 + 1.35 * Math.sin(Math.PI * zoom) ** 3;

  return (
    <AbsoluteFill style={{ backgroundColor: '#111', overflow: 'hidden' }}>
      <Img src={staticFile('archive-marsh.png')} style={{
        width: '100%', height: '100%', objectFit: 'cover',
        transform: 'translate(' + driftX + 'px,' + driftY + 'px) rotate(' + roll + 'deg) scale(' + (1.1 + zoom * 0.39) + ')',
        filter: 'saturate(0.75) contrast(1.05) brightness(' + exposure + ') blur(' + blur + 'px)',
      }} />
      <Tape />
      <div style={{
        position: 'absolute', left: 76, top: 70, fontFamily: mono,
        fontSize: 36, fontWeight: 700, color: '#e3e5d7', letterSpacing: 2,
        textShadow: '2px 1px 2px #10110f',
      }}>M–07 / CH 01</div>
    </AbsoluteFill>
  );
};

export const DocumentaryPilot: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={shotFrames.paper} name="纸档"><Paper /></Sequence>
    <Sequence from={shotFrames.paper} durationInFrames={shotFrames.diagram} name="绿屏图解"><Diagram /></Sequence>
    <Sequence from={shotFrames.paper + shotFrames.diagram} durationInFrames={shotFrames.field} name="野外机位"><Field /></Sequence>
    <div style={{
      position: 'absolute', right: 55, bottom: 41, padding: '6px 11px',
      fontFamily: serif, fontSize: 26, letterSpacing: 2, color: '#f0ead8', background: '#101b14b0',
    }}>虚构档案影像</div>
  </AbsoluteFill>
);
