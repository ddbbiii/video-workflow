import { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { bodyFront, Pen, type FrontOpts } from "../bridge/toon";
import { ZHOU } from "./DoorDialogue";

const variants = [
  ["现有周远", undefined],
  ["A · 错位眼睑", "gaze"],
  ["B · 微抿嘴", "smile"],
  ["C · 眼睑＋微抿嘴", "both"],
] as const;

const actions: { title: string; opts: FrontOpts }[] = [
  { title: "反向行走", opts: { facing: -1, mode: "stroll", phase: 0.26 } },
  { title: "侧倾抬手", opts: { tilt: 15, headTilt: -10, wave: 1.4 } },
  { title: "张嘴", opts: { headTilt: 12, mouthOpen: 0.9 } },
  { title: "眨眼闭合", opts: { blink: true } },
];
const base = { seed: 56, facing: 1, mode: "stand", look: 0.5, mouthOpen: 0 } as const;

const FacePreview = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 1280, 820);
    variants.forEach(([, faceAccent], i) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(i * 320 + 12, 76, 296, 268);
      ctx.clip();
      ctx.translate(i * 320 + 160, 222);
      ctx.scale(0.86, 0.86);
      ctx.translate(-300, -315);
      bodyFront(new Pen(ctx), ZHOU, { ...base, faceAccent });
      ctx.restore();
    });
    actions.forEach(({ opts }, i) => {
      ctx.save();
      ctx.translate(i * 320 + 160, 456);
      ctx.scale(0.36, 0.36);
      ctx.translate(-300, -163);
      bodyFront(new Pen(ctx), ZHOU, { ...base, ...opts, faceAccent: "both" });
      ctx.restore();
    });
  }, []);

  return (
    <AbsoluteFill style={{ backgroundColor: "#505357" }}>
      <canvas ref={canvas} width={2560} height={1640} style={{ width: 1280, height: 820, position: "absolute" }} />
      <svg width={1280} height={820} viewBox="0 0 1280 820" style={{ position: "absolute" }}
        fontFamily="sans-serif" textAnchor="middle" fill="#edf0f1">
        <text x={640} y={46} fontSize={28}>Three.js 项目 · 原角色表情对照</text>
        <path d="M32 400H1248" stroke="#72767b" strokeOpacity=".5" />
        <text x={640} y={442} fontSize={21}>叠加版 · 原有姿态与口型抽查</text>
        {variants.map(([title], i) => <text key={title} x={i * 320 + 160} y={374} fontSize={22}>{title}</text>)}
        {actions.map(({ title }, i) => <text key={title} x={i * 320 + 160} y={789} fontSize={19}>{title}</text>)}
      </svg>
    </AbsoluteFill>
  );
};

const Root = () => (
  <Composition id="FacePreview" component={FacePreview} durationInFrames={1} fps={30} width={1280} height={820} />
);
registerRoot(Root);
