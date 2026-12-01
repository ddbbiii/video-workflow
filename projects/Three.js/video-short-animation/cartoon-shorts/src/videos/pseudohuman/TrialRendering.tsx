import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { bodyFront, Pen, type FrontOpts, type Outfit } from "../bridge/toon";
import { CARD_K, cardShade } from "../bridge/cardshade";
import { CHAR, TONE, twoTone } from "../bridge/shade";
import { LIGHTS, LOOK } from "../bridge/lights";
import { GRADE_STRENGTH, GRADES, GradeEffect, gradeFor } from "../bridge/grade";
import { InkPass, NOINK } from "../bridge/ink";
import { LensBlur } from "../bridge/lensblur";

const makeBloom = () => {
  const effect = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.5,
    luminanceThreshold: 1,
    luminanceSmoothing: 0.2,
    mipmapBlur: true,
    levels: 6,
    radius: 0.6,
  });
  const mip = effect.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (width: number, height: number) => setSize(Math.round((1920 * width) / Math.max(height, 1)), 1920);
  return effect;
};

export const NativeCharacter: React.FC<{
  options: FrontOpts;
  outfit: Outfit;
  position: [number, number, number];
  mirror?: boolean;
}> = ({ options, outfit, position, mirror = false }) => {
  const canvas = useMemo(() => {
    const element = document.createElement("canvas");
    element.width = 600;
    element.height = 1000;
    return element;
  }, []);
  const texture = useMemo(() => {
    const next = new THREE.CanvasTexture(canvas);
    next.colorSpace = THREE.SRGBColorSpace;
    next.anisotropy = 8;
    next.needsUpdate = true;
    return next;
  }, [canvas]);
  const geometry = useMemo(() => {
    const next = new THREE.PlaneGeometry(1.296, 2.16);
    next.translate(0, 1.026, 0);
    return next;
  }, []);
  const depthMaterial = useMemo(() => new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: texture,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  }), [texture]);
  const material = useMemo(() => {
    const next = new THREE.MeshLambertMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide });
    return cardShade(next);
  }, [texture]);
  const mesh = useRef<THREE.Mesh>(null);

  useLayoutEffect(() => {
    const context = canvas.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    bodyFront(new Pen(context), outfit, options);
    texture.needsUpdate = true;
  }, [canvas, options, outfit, texture]);

  useEffect(() => () => {
    texture.dispose();
    geometry.dispose();
    depthMaterial.dispose();
    material.dispose();
  }, [depthMaterial, geometry, material, texture]);

  useLayoutEffect(() => {
    if (!mesh.current) return;
    mesh.current.customDepthMaterial = depthMaterial;
    mesh.current.layers.set(NOINK);
    mesh.current.castShadow = true;
    mesh.current.receiveShadow = true;
    mesh.current.onBeforeRender = (renderer) => {
      const target = renderer.getRenderTarget();
      CARD_K.uPx.value = (target ? target.height : renderer.domElement.height) / 1920;
    };
  }, [depthMaterial]);

  return <mesh ref={mesh} geometry={geometry} material={material} position={position} scale-x={mirror ? -1 : 1} renderOrder={1} />;
};

export const NativePost: React.FC<{ focus: number }> = ({ focus }) => {
  const { camera, scene } = useThree();
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.lamp, GRADE_STRENGTH.lamp),
  }), [camera, scene]);
  const light = LIGHTS.lamp;
  const look = LOOK.lamp;
  const passes = useMemo(() => (
    <EffectComposer multisampling={4}>
      <primitive object={fx.ink} dispose={null} />
      <primitive object={fx.lens.pre} dispose={null} />
      <primitive object={fx.lens.main} dispose={null} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
      <primitive object={fx.grade} dispose={null} />
    </EffectComposer>
  ), [fx]);

  useEffect(() => () => {
    fx.ink.dispose();
    fx.lens.dispose();
    fx.bloom.dispose();
    fx.tone.dispose();
    fx.grade.dispose();
  }, [fx]);

  TONE.uLitCol.value.set(...light.lit);
  TONE.uShadeCol.value.set(...light.shade);
  TONE.uShadeLift.value.set(...light.lift);
  TONE.uLambert.value = light.lambert;
  TONE.uSideK.value = light.sideK;
  TONE.uTerm.value = light.term;
  TONE.uBounce.value.set(...look.bounce);
  TONE.uSat.value = look.sat;
  CHAR.uCharTint.value.set(...light.charTint);
  CHAR.uCharShade.value = light.charShade;
  CHAR.uGrad.value = light.charGrad;
  CHAR.uBodyGrad.value = light.bodyGrad;
  CHAR.uSideTint.value.set(...light.sideTint);
  fx.lens.focus = focus;
  fx.lens.cInf = 5.5;
  gradeFor(fx.grade, "lamp");

  return passes;
};

export const NativeStyleCanvas: React.FC<React.PropsWithChildren> = ({ children }) => (
  <AbsoluteFill style={{ backgroundColor: "#29272d" }}>
    <ThreeCanvas
      width={1080}
      height={1920}
      camera={{ position: [0.03, 2.45, 6.3], fov: 48, near: 0.2, far: 120 }}
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1 }}
      shadows
    >
      {children}
    </ThreeCanvas>
  </AbsoluteFill>
);
