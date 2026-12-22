"use client";
import { AdaptiveCanvas } from "./adaptive-canvas";

import { OrbitControls } from "@react-three/drei";

import { type BuildingTowerSpec } from "@/components/3d/building-specs";
import { ElevoraBuilding } from "@/components/3d/elevora-building";
import {
  EstateLandscape,
  SceneEnvironment,
} from "@/components/3d/scene-environment";

import { usePrefersReducedMotion } from "@/hooks/use-reduced-motion";
interface PropertySceneProps {
  poster?: string;
  towers: BuildingTowerSpec[];
  night?: boolean;
}

export function PropertyScene({
  towers,
  night = false,
  poster,
}: PropertySceneProps) {
  const reduced = usePrefersReducedMotion();
  return (
    <AdaptiveCanvas
      animated={!reduced}
      poster={poster}
      camera={{ position: [16, 9, 18], fov: 42, near: 0.1, far: 180 }}
      aria-label="Interactive 3D preview of a fictional Elevora property"
      role="img"
    >
      <SceneEnvironment night={night} sunset={false} />
      <ElevoraBuilding towers={towers} night={night} />
      <EstateLandscape night={night} />
      <OrbitControls
        makeDefault
        target={[0, 3.4, 0]}
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        minDistance={9}
        maxDistance={36}
        maxPolarAngle={Math.PI / 2.05}
        autoRotate={!reduced}
        autoRotateSpeed={0.55}
      />
    </AdaptiveCanvas>
  );
}

export default PropertyScene;
