import { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import { Composition, registerRoot, useCurrentFrame } from "remotion";
import { NOINK } from "../bridge/ink";
import type { Outfit } from "../bridge/toon";
import { NativeCharacter, NativeStyleCanvas } from "./TrialRendering";

type XYZ = [number, number, number];
const SHOT = 240;
const CHENG: Outfit = { jacket: "#a56873", pants: "#42435b", boots: "#282536", hat: "hair", hair: "#362a33" };
const BOY: Outfit = { jacket: "#629186", pants: "#434868", boots: "#393346", hat: "cap", cap: "#e9b447", build: "kid" };
const RIDER: Outfit = { jacket: "#4a668e", pants: "#44445a", boots: "#322e3b", hat: "hair", hair: "#352833" };
const SISTER: Outfit = { ...CHENG, jacket: "#6a987c", hair: "#493638" };

const Box = ({ at, size, color }: { at: XYZ; size: XYZ; color: string }) => (
  <mesh position={at}><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.92} /></mesh>
);

const Toy = ({ at }: { at: XYZ }) => <group position={at}>
  <Box at={[0, 0.09, 0]} size={[0.36, 0.13, 0.2]} color="#e84943" />
  <Box at={[0.04, 0.17, 0]} size={[0.17, 0.1, 0.18]} color="#ed6d59" />
  {[-0.12, 0.12].map((x) => <mesh key={x} position={[x, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]}>
    <cylinderGeometry args={[0.049, 0.049, 0.234, 12]} /><meshStandardMaterial color="#1a1926" />
  </mesh>)}
</group>;

const Coach = ({ at, inside = false, opposite = false }: { at: XYZ; inside?: boolean; opposite?: boolean }) => <group position={at} scale-x={opposite ? -1 : 1}>
  <Box at={[0, -0.12, 0]} size={[3.15, 0.22, 7.7]} color="#646573" />
  <Box at={[0, 2.88, 0]} size={[3.22, 0.19, 7.7]} color="#5f5265" />
  <Box at={[-1.55, 1.4, 0]} size={[0.16, 2.8, 7.7]} color="#52627a" />
  <Box at={[1.55, 0.41, 0]} size={[0.16, 0.82, 7.7]} color="#536985" />
  <Box at={[1.55, 2.47, 0]} size={[0.16, 0.66, 7.7]} color="#52627a" />
  {[-3.7, -1.75, 0.2, 2.15, 3.68].map((z) => <Box key={z} at={[1.55, 1.45, z]} size={[0.21, 1.47, 0.18]} color="#353c56" />)}
  <Box at={[1.65, 0.64, 0]} size={[0.04, 0.11, 7.62]} color="#d19974" />
  {inside && [-2.8, -1.4, 0, 1.4].map((z) => <group key={z}>
    <Box at={[-1.1, 0.44, z]} size={[0.81, 0.16, 1.08]} color="#735e79" />
    <Box at={[-1.44, 0.79, z]} size={[0.16, 0.7, 1.08]} color="#635271" />
  </group>)}
</group>;

const Partition = ({ z }: { z: number }) => <group position={[0, 0, z]}>
  <Box at={[-1.14, 1.41, 0]} size={[0.81, 2.82, 0.17]} color="#485671" />
  <Box at={[1.14, 1.41, 0]} size={[0.81, 2.82, 0.17]} color="#485671" />
  <Box at={[0, 2.56, 0]} size={[1.52, 0.45, 0.2]} color="#334358" />
  {[0, 1, 2].map((n) => <Box key={n} at={[-0.18 + n * 0.18, 2.55, 0.12]} size={[0.07, 0.15, 0.035]} color="#efbd6f" />)}
</group>;

const RailWorld = () => {
  const frame = useCurrentFrame();
  const scene = Math.floor(frame / SHOT);
  const t = (frame % SHOT) / SHOT;
  const { camera } = useThree();
  const views: [XYZ, XYZ][] = [
    [[6.9, 2.4, 5.7], [1.1, 1.1, -0.3]],
    [[1.12, 1.75, 3.4], [-0.2, 1.1, 0.1]],
    [[0.05, 1.55, 3], [0, 1.2, -3.2]],
    [[-1.35, 1.68, 1.2], [3.55, 1.3, -1.76]],
    [[6.4, 2.6, 6], [2.6, 1.03, -0.2]],
    [[7.9, 4.5, 7.4], [2.85, 1.08, -0.4]],
  ];
  useLayoutEffect(() => {
    const [eye, target] = views[scene];
    camera.position.set(eye[0], eye[1], eye[2] - (scene === 2 ? t * 1.65 : 0));
    camera.lookAt(...target);
    camera.layers.enable(NOINK);
  }, [camera, scene, t]);

  const character = (at: XYZ, outfit: Outfit, seed: number, moving = false, wave?: number) => (
    <group position={at} rotation-y={scene === 3 ? -0.85 : 0}>
      <NativeCharacter position={[0, 0, 0]} outfit={outfit} options={{
        seed, mode: moving ? "stroll" : "stand", phase: t * 2.2, facing: 1, wave,
        mouthOpen: wave === undefined ? 0 : Math.max(0, Math.sin(frame * 0.55)),
      }} />
    </group>
  );
  const outside = scene === 0 || scene > 3;
  const departure = scene === 5 ? -9 * t : 0;

  return <>
    <color attach="background" args={[scene === 3 ? "#172840" : "#35435c"]} />
    <ambientLight intensity={1.8} />
    <directionalLight position={[5, 6, 4]} color="#ffdfbe" intensity={2.4} />
    <directionalLight position={[-4, 3, -6]} color="#82acd6" intensity={1.8} />
    {outside && <>
      <Box at={[3.2, -0.14, 0]} size={[3.3, 0.25, 13]} color="#7b8292" />
      <Box at={[1.7, 0, 0]} size={[0.12, 0.035, 13]} color="#e6b661" />
      <Box at={[0, -0.67, 0]} size={[13, 0.22, 24]} color="#26364c" />
      {[0, 4.1].map((x) => [-0.62, 0.62].map((dx) =>
        <Box key={x + dx} at={[x + dx, -0.42, 0]} size={[0.09, 0.09, 24]} color="#6b7789" />))}
    </>}
    <Coach at={[0, 0, departure]} inside={!outside} />
    {(scene === 3 || scene === 5) && <Coach at={[4.15, -0.02, -0.6 + departure * 0.74]} opposite={scene === 3} />}
    {scene === 0 && <>
      {character([2.6, 0, 1.85 - t * 1.4], CHENG, 17, true, 1)}
      {character([1.05, 0, -0.35], BOY, 31)}
      <Toy at={[1.36, 0.82, -0.22]} />
    </>}
    {scene === 1 && <>
      <Partition z={-3.1} />
      {character([-0.7, 0, 0.3], RIDER, 21)}
      <Box at={[-0.52, 0.38, 0.72]} size={[0.29, 0.73, 0.44]} color="#282736" />
      {character([0.48, 0, 1.11 - t * 0.62], CHENG, 17, t < 0.55)}
      {character([0.04, 0, -3.42], BOY, 31)}
      <Toy at={[0.22, 0.01, -2.45 + 3.18 * Math.min(1, t * 1.75)]} />
    </>}
    {scene === 2 && <>
      <Partition z={-1.5} /><Partition z={-3.75} />
      {character([-0.29, 0, 0.2 - t * 2.48], CHENG, 17, t < 0.77)}
      {character([0.24, 0, -2.7], BOY, 31, false, 0.65)}
      <Toy at={[0.2, 0, -1.75]} />
    </>}
    {scene === 3 && <>
      {character([0.47, 0, 0.7], CHENG, 17)}
      {character([0.51, 0, -1.55], BOY, 31, false, 0.8)}
      <Toy at={[0.48, 0.88, -1.33]} />
      {character([3.2, 0, -0.54 - t * 1.33], RIDER, 21, true)}
      {character([3.36, 0, -2.12], BOY, 31)}
    </>}
    {scene === 4 && <>
      {character([2.45, 0, 1.35 - t * 2.55], CHENG, 17, true)}
      {character([2.72, 0, 0.78 - t * 2.55], BOY, 31, true)}
      {character([2.32, 0, 2], SISTER, 44, false, 1)}
      {character([2.74, 0, -2.12], SISTER, 44, false, 1.8)}
      {t > 0.4 && <Box at={[2.92, 1.3, -2.1]} size={[0.16, 0.29, 0.09]} color="#e6d5bf" />}
    </>}
    {scene === 5 && <>
      <Box at={[3.26, 1.02, 0.2]} size={[2.8, 0.17, 3.8]} color="#737289" />
      <Box at={[2.05, 1.74, 0.2]} size={[0.08, 0.08, 3.8]} color="#232737" />
      {character([3.45, 1.1, 0.65], CHENG, 17)}
      {character([3.5, 1.1, -0.34], BOY, 31, false, 1.7)}
      {character([3.5, 1.1, -1.06], SISTER, 44)}
      {character([1.07, 0, departure - 0.4], BOY, 31)}
      <Toy at={[3.94, 2, -0.34]} />
    </>}
  </>;
};

const LastCar = () => <NativeStyleCanvas><RailWorld /></NativeStyleCanvas>;
registerRoot(() => <Composition id="LastCar" component={LastCar} fps={30}
  durationInFrames={6 * SHOT} width={1080} height={1920} />);
