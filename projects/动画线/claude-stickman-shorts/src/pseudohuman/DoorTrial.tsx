import React from "react";
import { useCurrentFrame } from "remotion";
import { actingAt } from "./acting";
import { Stick, STAND, walkTo, type Look, type Pose } from "../kit/Stick";
import { C } from "../kit/style";
import { Hallway, Svg } from "../sets/Sets";

const Key: React.FC<{ spin?: number }> = ({ spin = 0 }) => (
  <g transform={`rotate(${spin})`} fill="none" stroke="#f7c376" strokeWidth="9" strokeLinecap="round">
    <path d="M-10 0h45v15m-12-15v9" />
    <circle cx="-21" cy="0" r="12" />
  </g>
);

const Photo: React.FC<{ slide: number }> = ({ slide }) => (
  <g transform={`translate(${325 + 120 * slide},${1430 + 26 * Math.sin(slide * Math.PI)}) rotate(-7)`}>
    <rect x="-37" y="-27" width="74" height="54" rx="2" fill="#e5ddc8" stroke={C.ink} strokeWidth="4" />
    <circle cx="-14" cy="-6" r="8" fill="#7b5ac9" />
    <circle cx="15" cy="-5" r="8" fill="#47766f" />
    <path d="M-26 17q26-37 52 0" fill="#4b3546" />
  </g>
);

const LIN: Look = {
  body: "#604054", limbs: "#523749", pants: "#333039", buttons: "#9d8189",
  skin: "#cdb1a1", bun: true, hair: "#32262c",
};
export const ZHOU: Look = {
  body: "#3c5351", limbs: "#394a48", pants: "#30383b", buttons: "#7b918e",
  skin: "#cbb4a3", shortHair: "#2c282c",
};
const DOUBLE: Look = { ...ZHOU, skin: "#b9b3a6" };

export const DoorTrial: React.FC = () => {
  const frame = useCurrentFrame();
  const a = actingAt(frame);
  const doorOpen = Math.min(0.9, a.doorOpen * 0.62) * (1 - a.shadowReturn);
  const reveal = Math.min(1, Math.max(0, (doorOpen - 0.24) * 5));
  const linBlink = frame % 133 >= 128;
  const zhouBlink = frame % 181 >= 176 && a.lightsOut < 0.05;
  const linX = 460 + 55 * a.enter - 34 * a.refuse - 138 * a.retreat - 18 * a.stumble;
  const zhouX = 830 - 76 * a.offer - 28 * a.grab + 20 * a.stumble;
  const keyPoint: [number, number] = [
    650 + 150 * a.transfer - 205 * a.struggle + 175 * a.keyDropped,
    1270 - 30 * a.transfer + 115 * a.keyDropped - 125 * a.keyAim,
  ];
  const keyOnGround = a.keyDropped > 0.05;
  const keyBehindBack = a.keyHidden > 0.35;
  const keyInLinHand = a.transfer >= 0.5 && !keyOnGround && !keyBehindBack && a.missingKey < 0.68;
  const keyPassing = a.offer > 0.05;
  const aim = a.keyAim * (1 - a.lightsOut);
  const linHandTarget = keyPassing || keyOnGround
    ? keyPoint
    : aim > 0.05 ? [440, 1110] as [number, number] : undefined;
  const photoVisible = a.photo > 0.04 || a.handUnderDoor > 0.5;
  const focus = a.handle > 0.72 && a.handle < 1.8;
  const view = focus ? "translate(540,1100) scale(1.75) translate(-365,-1110)" : "translate(-24,-440) scale(1.08)";
  const linReach = a.lock > 0.05
    ? { handF: [410, 1110] as [number, number] }
    : { handF: linHandTarget, handB: a.linTalk > 0.1 ? [linX - 45, 1290 - a.linTalk * 90] as [number, number] : undefined };
  const zhouReach = {
    handF: a.offer > 0.08 && a.transfer < 0.95 ? [zhouX - 85, 1245] as [number, number] : [zhouX + 88 * a.bothBrace, 1270 - 130 * a.zhouTalk] as [number, number],
    handB: a.bothBrace > 0.35 ? [zhouX - 72, 1300] as [number, number] : undefined,
  };
  const linPose = {
    ...walkTo(0, -1, 150 * a.retreat, 150, { scale: 0.76 }).pose,
    lean: 0.18 * a.take - 0.35 * a.retreat + 0.32 * a.struggle,
    headTilt: -0.38 * a.wary + 0.18 * a.linTalk,
  };
  const zhouPose: Pose = {
    ...STAND,
    lean: 0.3 * a.grab - 0.42 * a.rush + 0.4 * a.stumble,
    headTilt: 0.22 * a.zhouTalk - 0.24 * a.glance,
  };

  return (
    <Svg bg="#121218">
      <defs>
        <clipPath id="door-opening"><rect x={160 + 410 * (1 - doorOpen * 0.78)} y="650" width="420" height="859" /></clipPath>
        <radialGradient id="room-shadow" cx="58%" cy="48%" r="62%">
          <stop offset="35%" stopColor="#101018" stopOpacity={0} />
          <stop offset="100%" stopColor="#101018" stopOpacity={0.74} />
        </radialGradient>
      </defs>
      <g transform={view}>
        <Hallway num="101" shake={a.knock * 11} open={doorOpen} />
        {reveal > 0 && (
          <g clipPath="url(#door-opening)" opacity={reveal}>
            <rect x="150" y="650" width="430" height="860" fill="#263032" />
            <Stick x={508} floor={1461} scale={0.73} appearance="pseudoHuman" look={DOUBLE}
              pose={{ ...STAND, headTilt: 0.08 }} lookAt={0} unease={1} />
          </g>
        )}
        <g transform={`translate(${150 + 267 * (1 - doorOpen * 0.78) + 11 * a.knock},1110)`}>
          <circle r="23" fill="#39261a" stroke={C.ink} strokeWidth="5" />
          <path d="M0 0h54" transform={`rotate(${180 * a.handle})`} stroke="#d8a24e" strokeWidth="13" strokeLinecap="round" />
        </g>
        <Stick x={linX} floor={1465} scale={0.76} facing={1} appearance="pseudoHuman" look={LIN} mouthOpen={a.speaker === "lin" ? a.talking : 0}
          pose={linPose}
          eyesClosed={linBlink || a.refuse > 0.65} lookAt={0.8 - 1.8 * a.glance} reach={linReach}
          holdF={keyInLinHand ? <Key /> : undefined} />
        {!focus && <Stick x={zhouX} floor={1465} scale={0.76} facing={-1} appearance="pseudoHuman" look={ZHOU} mouthOpen={a.speaker === "zhou" ? a.talking : 0}
          pose={zhouPose} eyesClosed={zhouBlink}
          lookAt={0.75 - 1.6 * a.glance} reach={zhouReach}
          holdF={a.transfer < 0.5 && a.offer > 0.2 ? <Key /> : undefined} />}
        {keyBehindBack && <g transform={`translate(${linX - 15},${1325 + 18 * a.hideKey})`}><Key spin={-40 * a.hideKey} /></g>}
        {keyOnGround && a.missingKey < 0.4 && <g transform={`translate(${keyPoint[0]},${keyPoint[1]}) rotate(${a.keyDropped * 180})`}><Key /></g>}
        {photoVisible && <Photo slide={a.photo} />}
        {a.handUnderDoor > 0.42 && <g transform={`translate(${300 + 60 * a.handUnderDoor},1490)`}>
          <path d="M-70 24q35-45 74-22l40 4q18 2 10 17l-55 9q-39 19-69 16z" fill="#d2b397" stroke={C.ink} strokeWidth="6" />
        </g>}
        {(a.lightsOut > 0.05 || a.shadowReturn > 0.05) && <rect width="1080" height="1920" fill="#080711" opacity={Math.max(0, 0.61 * a.lightsOut - 0.43 * reveal - 0.33 * a.shadowReturn)} />}
        {a.knock > 0.05 && <path d="M220 1060l-33-20m37 48l-45 0m42 29l-32 23" stroke="#e4c899" strokeWidth="7" opacity={a.knock} />}
      </g>
      <rect width="1080" height="1920" fill="url(#room-shadow)" />
    </Svg>
  );
};
