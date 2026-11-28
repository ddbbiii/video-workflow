import React from 'react';
import {
  AbsoluteFill, Easing, Html5Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame,
} from 'remotion';
import { Paper, Tape } from './scene';

const paperFrames = 144;
const diagramFrames = 264;
const fieldFrames = 252;
export const echoFrames = paperFrames + diagramFrames + fieldFrames;

const serif = '"Songti SC", "Noto Serif CJK SC", serif';
const ink = '#152a20';
const pale = '#f3eccb';

function ramp(frame: number, start: number, end: number, easing = Easing.linear) {
  return interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing,
  });
}

const Caption: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{
    position: 'absolute', bottom: 79, left: 60, right: 60, textAlign: 'center',
    fontFamily: serif, fontSize: 57, fontWeight: 800, lineHeight: 1.32,
  }}>
    <span style={{ background: '#17201bcc', color: pale, padding: '7px 22px 9px' }}>{children}</span>
  </div>
);

const EchoPaper: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Paper photo="echo-newspaper.png" />
      <Caption>{frame < 83 ? '为什么旧地图上，有一条路是给铃声走的？' : '这条虚线，画的是旧渡口的回声。'}</Caption>
    </AbsoluteFill>
  );
};

const EchoDiagram: React.FC = () => {
  const frame = useCurrentFrame();
  const direct = ramp(frame, 72, 82);
  const reflected = ramp(frame, 72, 104);
  const echoArrives = frame >= 104;
  let caption = '渡船靠岸，船工只敲一下铃。';
  if (frame >= 82) caption = '第一声直接过河。';
  if (echoArrives) caption = '晚到的那声，是岩壁反射回来的。';
  if (frame >= 186) caption = '旧地图把第二声走过的路线画了下来。';

  return (
    <AbsoluteFill style={{
      background: 'radial-gradient(ellipse at 54% 44%, #79a54b, #528642 65%, #2b5236)',
      color: pale, fontFamily: serif, overflow: 'hidden',
    }}>
      <div style={{ position: 'absolute', top: 68, left: 75, padding: '6px 14px 9px',
        color: pale, fontSize: 34, background: '#183825c9' }}>科普园地 · 渡口回声</div>
      <svg width="1440" height="1080" viewBox="0 0 1440 1080"
        style={{ position: 'absolute', inset: 0, filter: 'blur(0.9px)' }}>
        <path d="M495 -20 Q401 153 534 263 Q638 347 534 479 Q472 559 532 664 Q586 782 474 1099
                 L911 1099 Q992 920 925 759 Q869 639 929 518 Q1027 375 893 270 Q793 167 893 -20Z"
          fill="#346353" stroke="#98b26a" strokeWidth="4" />
        <path d="M538 370 Q645 279 752 253 L794 274 L824 245 L856 276 L901 263"
          fill="none" stroke="#233f29" strokeWidth="39" strokeLinejoin="bevel" />
        <path d="M220 699h194v26H220z M294 700v-83h84v83h-12v-71h-60v71z
                 M324 637h24v17l8 11h-40l8-11z M979 698h234v26H979z M1041 694v-37l25-20 25 20v37z
                 M1105 694v-52l28-25 28 25v52z M1176 694v-33l21-18 22 18v33z"
          fill={ink} />
        <path d="M337 615 L1071 615"
          pathLength="1" stroke={pale} strokeWidth="6" strokeLinecap="round"
          strokeDasharray="1" strokeDashoffset={1 - direct} opacity={direct === 0 ? 0 : 0.76} />
        <path d="M337 615 L754 278 L1071 615"
          pathLength="1" stroke="#e4c36f" strokeWidth="12" strokeLinejoin="round" fill="none"
          strokeDasharray="1" strokeDashoffset={1 - reflected} opacity={reflected === 0 ? 0 : 0.99} />
        <circle cx="337" cy="615" r={12 + 29 * ramp(frame, 70, 91)}
          fill="none" stroke={pale} strokeWidth="5" opacity={ramp(frame, 69, 72) - ramp(frame, 74, 91)} />
        <circle cx="1071" cy="615" r={13 + 46 * ramp(frame, 102, 133)}
          fill="none" stroke="#f2d885" strokeWidth="5" opacity={ramp(frame, 101, 104) - ramp(frame, 108, 133)} />
        <g fill={pale} fontSize="39" fontWeight="700" textAnchor="middle">
          <text x="333" y="779">渡口</text>
          <text x="1094" y="779">村口</text>
          <text x="750" y="195">岩壁</text>
        </g>
        <g fontSize="38" fontWeight="700">
          <text x="638" y="667" fill={pale} opacity={ramp(frame, 82, 86)}>第一声</text>
          <text x="856" y="425" fill="#f0d582" opacity={ramp(frame, 104, 109)}>第二声</text>
        </g>
      </svg>
      <Tape strength={1.32} />
      <Caption>{caption}</Caption>
      <Sequence from={70}><Html5Audio src={staticFile('echo-double.wav')} /></Sequence>
    </AbsoluteFill>
  );
};

const EchoField: React.FC = () => {
  const frame = useCurrentFrame();
  const look = ramp(frame, 0, 75, Easing.inOut(Easing.quad));
  const push = ramp(frame, 76, 179, Easing.inOut(Easing.quad));
  const scale = 1.085 + 0.12 * push;
  const x = -19 - 37 * look + 117 * push + 2.2 * Math.sin(frame * 0.21);
  const y = 5 - 10 * push + 1.6 * Math.sin(frame * 0.16);
  const roll = 0.19 * Math.sin(frame * 0.12);
  const softer = 0.3 + 1.12 * Math.sin(Math.PI * push) ** 3;
  let caption = '后来修公路，削掉了那段岩壁。';
  if (frame >= 93) caption = '渡口还在。铃再响时，只剩一声。';
  if (frame >= 183) caption = '地图上少了一条听得见的路。';

  return (
    <AbsoluteFill style={{ background: '#161916', overflow: 'hidden' }}>
      <Img src={staticFile('echo-ferry.png')} style={{
        width: '100%', height: '100%', objectFit: 'cover',
        transform: `translate(${x}px, ${y}px) rotate(${roll}deg) scale(${scale})`,
        filter: `saturate(0.74) contrast(1.055) brightness(${1.012 + 0.016 * Math.sin(frame * 0.18)}) blur(${softer}px)`,
      }} />
      <Tape strength={0.84} />
      <Caption>{caption}</Caption>
      <Sequence from={115}><Html5Audio src={staticFile('echo-single.wav')} /></Sequence>
    </AbsoluteFill>
  );
};

export const EchoArchive: React.FC = () => (
  <AbsoluteFill>
    <Sequence durationInFrames={paperFrames} name="报纸翻拍"><EchoPaper /></Sequence>
    <Sequence from={paperFrames} durationInFrames={diagramFrames} name="回声示意"><EchoDiagram /></Sequence>
    <Sequence from={paperFrames + diagramFrames} durationInFrames={fieldFrames} name="旧渡口"><EchoField /></Sequence>
    <div style={{
      position: 'absolute', bottom: 22, right: 36, fontFamily: serif,
      padding: '5px 10px', background: '#16201bc9', color: pale, fontSize: 28,
    }}>虚构档案 · 试片</div>
  </AbsoluteFill>
);
