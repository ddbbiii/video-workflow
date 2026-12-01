import { Composition, registerRoot } from "remotion";
import { STAND, Stick, walk, type Pose } from "../kit/Stick";
import { ZHOU } from "./DoorTrial";

const variants = [
  ["现有周远", undefined],
  ["A · 错位眼神", "gaze"],
  ["B · 微抿嘴", "smile"],
  ["C · 眼神＋微抿嘴", "both"],
] as const;

const actions: { title: string; facing: 1 | -1; pose: Pose; mouthOpen?: number; eyesClosed?: boolean }[] = [
  { title: "反向行走", facing: -1, pose: walk(0.28) },
  { title: "侧倾抬手", facing: 1, pose: { ...STAND, lean: 0.42, headTilt: -0.17, armF: [2.15, 0.45] } },
  { title: "张嘴", facing: 1, pose: { ...STAND, headTilt: 0.24 }, mouthOpen: 0.9 },
  { title: "眨眼闭合", facing: 1, pose: STAND, eyesClosed: true },
];

const FacePreview = () => (
  <svg width={1280} height={820} viewBox="0 0 1280 820" fontFamily="sans-serif" textAnchor="middle" fill="#edf0f1">
    <rect width={1280} height={820} fill="#505357" />
    <text x={640} y={46} fontSize={28}>火柴人版 · 原角色表情对照</text>
    <path d="M32 400H1248" stroke="#72767b" strokeOpacity=".5" />
    <text x={640} y={442} fontSize={21}>叠加版 · 原有姿态与口型抽查</text>
    {variants.map(([title, faceAccent], i) => (
      <g key={title} transform={`translate(${320 * i},0)`}>
        <svg x={12} y={76} width={296} height={268} viewBox="-106 -104 212 222">
          <Stick x={0} floor={530} hip={[0, 276]} appearance="pseudoHuman" look={ZHOU} lookAt={0.5} faceAccent={faceAccent} />
        </svg>
        <text x={160} y={374} fontSize={22}>{title}</text>
      </g>
    ))}
    {actions.map(({ title, ...action }, i) => (
      <g key={title} transform={`translate(${320 * i},0)`}>
        <svg x={12} y={461} width={296} height={298} viewBox="-265 -111 530 678">
          <Stick x={0} floor={530} hip={[0, 276]} appearance="pseudoHuman" look={ZHOU} faceAccent="both" {...action} />
        </svg>
        <text x={160} y={789} fontSize={19}>{title}</text>
      </g>
    ))}
  </svg>
);

const gazeVariants = [
  ["原版", undefined],
  ["替身", "stare"],
] as const;

const slitVariants = [
  ["上一版", "stare"],
  ["细黑眼缝", "eyeSlits"],
] as const;

const GazePreview = ({ eyeSlits = false }: { eyeSlits?: boolean }) => (
  <svg width={820} height={640} viewBox="0 0 820 640" fontFamily="sans-serif" textAnchor="middle" fill="#edf0f1">
    <rect width={820} height={640} fill="#505357" />
    <text x={408} y={42} fontSize={26}>{eyeSlits ? "火柴人 · 黑眼缝试验" : "火柴人 · 对称五官试验"}</text>
    <path d="M36 354H784" stroke="#72767b" />
    <text x={65} y={220} fontSize={18}>闭嘴</text>
    <text x={65} y={486} fontSize={18}>{eyeSlits ? "半张嘴" : "张嘴"}</text>
    {(eyeSlits ? slitVariants : gazeVariants).map(([title, faceAccent], i) => (
      <g key={title} transform={`translate(${121 + i * 337},0)`}>
        <text x={139} y={86} fontSize={22}>{title}</text>
        {[0, eyeSlits ? 0.5 : 0.9].map((mouthOpen, row) => (
          <svg key={mouthOpen} x={0} y={100 + row * 266} width={278} height={244} viewBox="-108 -94 216 196">
            <Stick x={0} floor={530} hip={[0, 276]} appearance="pseudoHuman" look={ZHOU}
              lookAt={0.5} mouthOpen={mouthOpen} faceAccent={faceAccent} />
          </svg>
        ))}
      </g>
    ))}
  </svg>
);

const Root = () => (
  <>
    <Composition id="FacePreview" component={FacePreview} durationInFrames={1} fps={30} width={1280} height={820} />
    <Composition id="GazePreview" component={GazePreview} durationInFrames={1} fps={30} width={820} height={640} />
    <Composition id="EyeSlitPreview" component={GazePreview} defaultProps={{ eyeSlits: true }}
      durationInFrames={1} fps={30} width={820} height={640} />
  </>
);
registerRoot(Root);
