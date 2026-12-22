"use client";

import { Canvas } from "@react-three/fiber";

import { ElevoraBuilding } from "@/components/3d/elevora-building";
import { HERO_BUILDING_TOWERS } from "@/components/3d/building-specs";
import { HeroCameraRig } from "@/components/3d/hero-camera-rig";
import {
  EstateLandscape,
  SceneEnvironment,
} from "@/components/3d/scene-environment";

interface HeroSceneProps {
  active: boolean;
  night: boolean;
  paused: boolean;
  resetSignal: number;
  onReady: () => void;
}

export function HeroScene({ active, night, paused, resetSignal, onReady }: HeroSceneProps) {
  return (
    <Canvas
      frameloop={!active ? "never" : paused ? "demand" : "always"}
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [19, 10.5, 20], fov: 38, near: 0.1, far: 220 }}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      }}
      onCreated={() => onReady()}
      aria-label="Interactive 3D architectural scene of the fictional Elevora residence"
      role="img"
    >
      <SceneEnvironment night={night} />
      <HeroCameraRig paused={paused} resetSignal={resetSignal} />
      <group position={[0, 0, 0]}>
        <ElevoraBuilding towers={HERO_BUILDING_TOWERS} night={night} />
        <EstateLandscape night={night} />
      </group>
    </Canvas>
  );
}

export default HeroScene;