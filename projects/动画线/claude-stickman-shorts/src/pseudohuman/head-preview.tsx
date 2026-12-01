import { Composition, registerRoot } from "remotion";
import { HeadModel } from "./HeadModel";

const HeadPreview = () => (
  <svg width="960" height="548" viewBox="0 0 960 548">
    <rect width="960" height="548" fill="#353638" />
    <path d="M480 82v408" stroke="#646368" />
    <g fill="#e7e1d9" fontFamily="sans-serif" textAnchor="middle">
      <text x="480" y="51" fontSize="24">火柴人骨架 · 二维头部</text>
      <text x="240" y="519" fontSize="19">周远</text>
      <text x="720" y="519" fontSize="19">替身</text>
    </g>
    <g transform="translate(16 66) scale(1.16)"><HeadModel /></g>
    <g transform="translate(496 66) scale(1.16)"><HeadModel double /></g>
  </svg>
);

const Root = () => (
  <Composition id="HeadPreview" component={HeadPreview} durationInFrames={1} fps={30} width={960} height={548} />
);
registerRoot(Root);
