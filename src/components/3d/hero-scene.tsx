"use client";
import { AdaptiveCanvas } from "./adaptive-canvas";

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

export function HeroScene({
  active,
  night,
  paused,
  resetSignal,
  onReady,
}: HeroSceneProps) {
  return (
    <AdaptiveCanvas
      hero
      active={active}
      animated={!paused}
      onPreview={onReady}
      camera={{ position: [19, 10.5, 20], fov: 38, near: 0.1, far: 220 }}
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
    </AdaptiveCanvas>
  );
}

export default HeroScene;
