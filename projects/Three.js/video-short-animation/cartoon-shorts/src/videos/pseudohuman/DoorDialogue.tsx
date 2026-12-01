import React, { useEffect, useLayoutEffect, useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { actingAt, durationInFrames } from "./acting";
import { NativeCharacter, NativePost, NativeStyleCanvas } from "./TrialRendering";
import { twoTone } from "../bridge/shade";
import { LIGHTS } from "../bridge/lights";
import { planks } from "../../engine/paint";
import type { Outfit } from "../bridge/toon";

export const doorDuration = durationInFrames;

const LIN: Outfit = {
  jacket: "#604054", pants: "#333039", boots: "#2d2429", buttons: "#9d8189",
  skin: "#d5bdaa", hat: "hair", hair: "#32262c",
};
export const ZHOU: Outfit = {
  jacket: "#3c5351", pants: "#30383b", boots: "#27292e", buttons: "#7b918e",
  skin: "#d4bbaa", hat: "cap", cap: "#35403f",
};
const DOUBLE: Outfit = { ...ZHOU, skin: "#bab6a4" };
const lamp = LIGHTS.lamp;

const DoorWorld: React.FC = () => {
  const frame = useCurrentFrame();
  const a = actingAt(frame);
  const opening = Math.min(1, a.doorOpen * 0.68) * (1 - a.shadowReturn);
  const reveal = Math.max(0, (opening - 0.25) / 0.75);
  const closeup = a.bolt > 0.65 && a.bolt < 1;
  const { camera } = useThree();
  const mats = useMemo(() => {
    const woodGrain = planks();
    return {
      woodGrain,
      wall: twoTone(new THREE.MeshLambertMaterial({ color: "#596374" })),
      wood: twoTone(new THREE.MeshLambertMaterial({ map: woodGrain, color: "#795445" })),
      floor: twoTone(new THREE.MeshLambertMaterial({ map: woodGrain, color: "#796c61" })),
    };
  }, []);

  useEffect(() => () => {
    mats.wall.dispose();
    mats.wood.dispose();
    mats.floor.dispose();
    mats.woodGrain.dispose();
  }, [mats]);

  const linX = -0.88 + 0.13 * a.enter + 0.17 * a.transfer - 0.14 * a.wary - 0.25 * a.retreat - 0.1 * a.stumble;
  const zhouX = 0.95 - 0.22 * a.offer + 0.14 * a.rush + 0.3 * a.grab + 0.1 * a.stumble;
  const keyX = THREE.MathUtils.lerp(zhouX - 0.27, linX + 0.25, a.transfer) + 0.32 * a.stumble - 0.2 * a.missingKey;
  const keyY = 0.98 + 0.32 * a.offer + 0.36 * a.transfer - 0.39 * a.keyDropped - 0.2 * a.keyAim;
  const photoX = -0.65 + 0.68 * a.photo;
  const photoY = -0.06 + 0.03 * Math.sin(a.photo * Math.PI);

  useLayoutEffect(() => {
    if (closeup) {
      camera.position.set(-0.5, 1.47, 1.42);
      camera.lookAt(-0.36, 1.42, -1.12);
    } else {
      camera.position.set(0.03, 2.45, 6.3);
      camera.lookAt(-0.05, 1.54, -0.4);
    }
  }, [camera, closeup]);

  return <>
    <color attach="background" args={["#252632"]} />
    <fog attach="fog" args={[lamp.fog, 7, 20]} />
    <directionalLight position={[-2, 4.2, 3.7]} color={lamp.sunCol} intensity={lamp.sunI * (1 - 0.72 * a.lightsOut + 0.21 * reveal)}
      castShadow shadow-bias={-0.0006} shadow-normalBias={0.02} />
    <mesh position={[0, -0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.floor} receiveShadow>
      <planeGeometry args={[11, 11]} />
    </mesh>
    <mesh position={[0, 2.6, -1.47]} material={mats.wall} receiveShadow><boxGeometry args={[9, 5.2, 0.2]} /></mesh>
    <mesh position={[-0.83, 1.6, -1.34]}>
      <planeGeometry args={[1.51, 3.22]} /><meshBasicMaterial color="#1d282b" />
    </mesh>
    {reveal > 0 && <NativeCharacter position={[-1.17, 0, -1.16]} outfit={DOUBLE}
      options={{ mode: "stand", seed: 56, facing: 0, look: 0, headTilt: -7, unease: 1 }} />}
    <group position={[-0.83 + 0.032 * a.knock, 0, -1.22]}>
      <group position={[0.72, 0, 0]} rotation={[0, 1.35 * opening, 0]}>
        <group position={[-0.72, 0, 0]}>
          <mesh position={[0, 1.6, 0]} material={mats.wood}><boxGeometry args={[1.49, 3.2, 0.28]} /></mesh>
          <mesh position={[0, 1.64, 0.145]} material={mats.wood}><boxGeometry args={[1.22, 3.12, 0.07]} /></mesh>
          <mesh position={[0, 2.6, 0.196]} material={mats.wall}><boxGeometry args={[0.87, 0.65, 0.04]} /></mesh>
          <group position={[0.47, 1.42, 0.23]} rotation={[0, 0, -Math.PI * a.handle]}>
            <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.088, 0.088, 0.055, 24]} /><meshLambertMaterial color="#a66c32" /></mesh>
            <mesh position={[0.115, 0, 0.06]}><boxGeometry args={[0.23, 0.047, 0.07]} /><meshLambertMaterial color="#e5af56" /></mesh>
          </group>
        </group>
      </group>
    </group>
    <mesh position={[1.58, 0.51, -0.97]} material={mats.wood}><boxGeometry args={[0.75, 1.02, 0.64]} /></mesh>
    <mesh position={[1.58, 1.12, -0.91]}><cylinderGeometry args={[0.13, 0.26, 0.22, 8]} /><meshLambertMaterial color="#e2af60" emissive="#5b270b" /></mesh>

    <>
      <NativeCharacter position={[linX, 0, 0.18]} outfit={LIN} options={{
        mouthOpen: a.speaker === "lin" ? a.talking : 0,
        blink: frame % 133 >= 128,
        mode: a.retreat > 0.12 && a.retreat < 0.9 ? "stroll" : "stand",
        phase: a.retreat * 1.8 + a.struggle * 0.7, seed: 37, facing: 1, look: 0.7 - 1.6 * a.glance,
        tilt: 10 * a.transfer - 12 * a.retreat - 9 * a.wary + 15 * a.struggle,
        headTilt: -17 * a.glance + 10 * a.linTalk,
        expr: a.wary > 0.24 || a.shock > 0.2 ? "shock" : a.linTalk > 0.24 ? "nervous" : "stern",
        wave: a.transfer > 0.05 || a.linTalk > 0.3 || a.keyAim > 0.1 ? 2 * (a.transfer + a.linTalk + a.keyAim) : undefined,
      }} />
      <NativeCharacter position={[zhouX, 0, 0.18]} outfit={ZHOU} mirror options={{
        mouthOpen: a.speaker === "zhou" ? a.talking : 0,
        blink: frame % 181 >= 176 && a.lightsOut < 0.05,
        mode: a.rush > 0.12 && a.rush < 0.92 ? "stroll" : "stand",
        phase: a.rush * 1.7 + a.stumble * 2.1, seed: 56, facing: 1, look: 0.8 - 1.5 * a.glance,
        tilt: 12 * a.grab + 7 * a.offer - 17 * a.rush + 20 * a.stumble + 19 * a.brace,
        headTilt: 12 * a.zhouTalk - 14 * a.empty + 12 * a.wary,
        expr: a.shock > 0.22 || a.wary > 0.4 ? "shock" : a.zhouTalk > 0.25 ? "stern" : "neutral",
        wave: a.offer > 0.04 || a.empty > 0.04 || a.grab > 0.04 || a.brace > 0.2 ? 2.1 * (a.offer + a.empty + a.grab + a.brace) : undefined,
      }} />
      {a.enter > 0.96 && a.missingKey < 0.68 && a.keyHidden < 0.7 && <group position={[keyX, keyY, 0.3]} rotation={[0, 0, -0.27 - 2.5 * a.keyDropped]}>
        <mesh><torusGeometry args={[0.052, 0.017, 10, 20]} /><meshLambertMaterial color="#ffc05f" emissive="#583514" /></mesh>
        <mesh position={[0.102, 0, 0]}><boxGeometry args={[0.13, 0.026, 0.025]} /><meshLambertMaterial color="#ffc05f" emissive="#583514" /></mesh>
        <mesh position={[0.155, -0.028, 0]}><boxGeometry args={[0.027, 0.06, 0.027]} /><meshLambertMaterial color="#ffc05f" emissive="#583514" /></mesh>
      </group>}
    </>
    {a.photo > 0.03 && <group position={[photoX, photoY, 0.5]} rotation={[0, 0, -0.08]}>
      <mesh><boxGeometry args={[0.56, 0.38, 0.02]} /><meshLambertMaterial color="#e5ddc8" /></mesh>
      <mesh position={[-0.13, 0.035, 0.012]}><circleGeometry args={[0.075, 12]} /><meshBasicMaterial color={LIN.jacket} /></mesh>
      <mesh position={[0.13, 0.035, 0.012]}><circleGeometry args={[0.075, 12]} /><meshBasicMaterial color={ZHOU.jacket} /></mesh>
      <mesh position={[0, -0.085, 0.012]}><boxGeometry args={[0.33, 0.08, 0.01]} /><meshBasicMaterial color="#4b3546" /></mesh>
    </group>}
    {a.handUnderDoor > 0.35 && <mesh position={[-0.68 + a.handUnderDoor * 0.35, 0.02, 0.2]} rotation={[0, 0, 0.25]}>
      <capsuleGeometry args={[0.055, 0.42, 4, 8]} /><meshLambertMaterial color="#d2b397" />
    </mesh>}
    <NativePost focus={closeup ? 2.42 : 5.55 + reveal * 0.8} />
  </>;
};

export const DoorDialogue: React.FC = () => <NativeStyleCanvas><DoorWorld /></NativeStyleCanvas>;
