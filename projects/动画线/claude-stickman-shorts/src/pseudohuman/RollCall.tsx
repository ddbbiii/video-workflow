import { Composition, registerRoot, useCurrentFrame } from "remotion";
import { Stick, STAND, walk, type Look } from "../kit/Stick";
import { Hallway, Stairwell, Svg } from "../sets/Sets";
import { ZHOU } from "./DoorTrial";

const LIN: Look = { body: "#604054", limbs: "#523749", pants: "#333039", skin: "#cdb1a1", bun: true, hair: "#32262c" };
const FLOOR = 1540;
const SCENE_FRAMES = 240;
const ease = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
};

const Card = ({ marked }: { marked: boolean }) => (
  <g stroke="#17141e" strokeWidth={4}>
    <rect x={-24} y={-17} width={48} height={34} rx={4} fill="#95aaa8" />
    <path d="M-18 -9h23m-23 7h16m7 -11l3 11 -3 10" fill="none" />
    {marked && <path d="M7 0l8 8" stroke="#fd685f" strokeWidth={7} />}
  </g>
);

const Sets = ({ scene, open }: { scene: number; open: number }) => {
  if (scene === 0) return <g transform="translate(0 37)"><Hallway num="407" open={open} /></g>;
  if (scene === 3) return <Stairwell dark floorNum="2" />;
  const wall = ["", "#334350", "#334c4c", "", "#273542", "#596661"][scene];
  return <>
    <rect width={1080} height={1920} fill={wall} />
    <path d="M0 1520h1080v400H0z" fill="#241f29" />
    <path d="M0 1520h1080m-750 0L143 1920m596-400 157 400" fill="none" stroke="#15141b" strokeWidth={8} />
    {scene === 1 && <>
      <rect x={235} y={500} width={610} height={410} rx={20} fill="#161c25" stroke="#798687" strokeWidth={10} />
      <path d="M287 604h506m-506 96h506m-506 96h506" stroke="#6eb2a2" strokeWidth={18} strokeDasharray="67 20 210 70" />
      <rect x={68} y={1320} width={942} height={185} fill="#665458" stroke="#191a23" strokeWidth={13} />
    </>}
    {scene === 2 && <>
      {[115, 425, 735].map((x) => <g key={x} transform={`translate(${x} 960)`}>
        <rect width={243} height={485} rx={19} fill="#879398" stroke="#25282e" strokeWidth={12} />
        <circle cx={121} cy={235} r={84} fill="#243b46" stroke="#bdc6bc" strokeWidth={15} />
        <path d="M46 74h50m93 0h13" stroke="#3d535a" strokeWidth={13} />
      </g>)}
    </>}
    {scene === 4 && <>
      <rect x={45} y={280} width={990} height={1040} fill="#4a4655" stroke="#191d29" strokeWidth={12} />
      {[140, 428, 716].map((x) => <g key={x}>
        <rect x={x} y={480} width={220} height={595} fill="#baa47a" stroke="#232633" strokeWidth={13} />
        <g transform={`translate(${x} 485)`}>
          <Stick x={110} floor={520} scale={0.55} look={LIN} appearance="pseudoHuman" faceAccent="eyeSlits" />
        </g>
        <path d={`M${x} 893h220`} stroke="#363240" strokeWidth={14} />
      </g>)}
      <rect x={815} y={1130} width={164} height={390} fill="#24252e" stroke="#887574" strokeWidth={8} />
    </>}
    {scene === 5 && <>
      <rect x={640} y={440} width={340} height={1080} fill="#29434c" stroke="#b5bcb4" strokeWidth={18} />
      <path d="M653 1090h313m-86-447-164 162" stroke="#98afb5" strokeWidth={9} />
      <rect x={98} y={1115} width={426} height={400} fill="#77716c" stroke="#302d36" strokeWidth={11} />
      <path d="M141 590h379m-379 139h379" stroke="#aeb3a0" strokeWidth={16} strokeDasharray="75 15" />
    </>}
  </>;
};

const RollCall = () => {
  const frame = useCurrentFrame();
  const scene = Math.floor(frame / SCENE_FRAMES);
  const t = (frame % SCENE_FRAMES) / SCENE_FRAMES;
  const enter = ease((t - 0.06) * 2.5);
  const turn = ease((t - 0.61) * 3.3);
  const talk = Math.max(0, Math.sin(frame * 0.55));
  const linX = [245 + 158 * enter - 145 * turn, 340, 305 + 165 * enter, 235, 300 + 100 * enter, 325][scene];
  const zhouX = [850, 744, 835, 550 - 145 * turn, 625 + 115 * enter, 798][scene];
  const doubleX = [510, 510, 780 + 110 * turn, 822, 880, 560][scene];
  const linPose = { ...walk(enter * 1.7, (scene === 0 || scene === 4) ? Math.sin(enter * Math.PI) : 0), headTilt: -0.13 * turn };
  const present = t > 0.38 && t < 0.74;
  const comparing = scene === 1 || scene === 2 || scene === 3;
  const floor = scene === 3 ? 1620 : FLOOR;
  return <Svg bg="#293040">
    <Sets scene={scene} open={enter} />
    <Stick x={linX} floor={floor} scale={0.94} look={LIN} pose={linPose} appearance="pseudoHuman"
      reach={comparing && present ? { handF: [linX + 106, floor - 280] } : undefined}
      holdF={comparing && present ? <Card marked /> : undefined}
      mouthOpen={t > 0.15 && t < 0.33 ? talk : 0} />
    {scene > 0 && <Stick x={zhouX} floor={scene === 5 ? floor - 65 : floor} scale={scene === 5 ? 0.77 : 0.93}
      facing={-1} look={ZHOU} pose={{ ...STAND, lean: scene === 3 ? 0.3 * turn : 0 }}
      appearance="pseudoHuman" mouthOpen={t > 0.29 && t < 0.46 ? talk : 0}
      reach={scene === 5 ? { handF: [zhouX - 90, floor - 255] } : undefined}
      holdF={scene === 5 ? <g fill="#bb966c" stroke="#272030" strokeWidth={4}>
        <path d="M-23 -10h21l-3 24h-15zM3 -10h21l-3 24H6z" />
      </g> : undefined} />}
    {(scene === 0 && t > 0.2 || scene === 2 || scene === 3 || scene === 5) &&
      <Stick x={doubleX} floor={scene === 3 ? 1135 : floor} scale={0.92} facing={-1}
        look={scene === 5 ? ZHOU : LIN} appearance="pseudoHuman" faceAccent="eyeSlits"
        pose={scene === 2 ? walk(turn * 2) : STAND}
        mouthOpen={t > 0.43 && t < 0.69 ? talk : 0}
        reach={comparing && present ? { handF: [doubleX - 105, (scene === 3 ? 1135 : floor) - 275] } : undefined}
        holdF={comparing && present ? <Card marked={false} /> : undefined} />}
    {scene === 2 && <path d={`M${690 - 180 * turn} ${1070 + 420 * turn}q30 29 87 26l-14 28q-51 6-85-34z`} fill="#ba5054" stroke="#442631" strokeWidth={7} />}
    {scene === 2 && t > 0.32 && t < 0.67 && <g transform="translate(540 765) scale(4.1)">
      <g transform="translate(-38 0)"><Card marked /></g>
      <g transform="translate(38 0)"><Card marked={false} /></g>
    </g>}
    {scene === 3 && t > 0.63 && <g transform="translate(339 814) scale(4)"><Card marked /></g>}
  </Svg>;
};

registerRoot(() => <Composition id="RollCall" component={RollCall} fps={30}
  durationInFrames={6 * SCENE_FRAMES} width={1080} height={1920} />);
