import { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, Composition, registerRoot } from "remotion";
import { Pen } from "../bridge/toon";
import { drawHeadModel } from "./head-model";

const HeadPreview = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    for (const [index, isDouble] of [false, true].entries()) {
      ctx.save();
      ctx.translate((16 + 480 * index) * 2, 66 * 2);
      ctx.scale(2.32, 2.32);
      drawHeadModel(new Pen(ctx), isDouble);
      ctx.restore();
    }
  }, []);

  return (
    <AbsoluteFill style={{ backgroundColor: "#353638" }}>
      <canvas ref={canvas} width={1920} height={1096} style={{ width: 960, height: 548, position: "absolute" }} />
      <svg width="960" height="548" viewBox="0 0 960 548" style={{ position: "absolute" }}>
        <path d="M480 82v408" stroke="#646368" />
        <g fill="#e7e1d9" fontFamily="sans-serif" textAnchor="middle">
          <text x="480" y="51" fontSize="24">Three.js 项目 · 卡通头部</text>
          <text x="240" y="519" fontSize="19">周远</text>
          <text x="720" y="519" fontSize="19">替身</text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const Root = () => (
  <Composition id="HeadPreview" component={HeadPreview} durationInFrames={1} fps={30} width={960} height={548} />
);
registerRoot(Root);
