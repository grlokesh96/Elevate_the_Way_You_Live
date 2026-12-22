"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { forwardRef, useImperativeHandle, useRef } from "react";

import {
  AURUM_BUILDING_TOWERS,
  type BuildingUnitMarker,
} from "@/components/3d/building-specs";
import { ElevoraBuilding } from "@/components/3d/elevora-building";
import {
  EstateLandscape,
  SceneEnvironment,
} from "@/components/3d/scene-environment";

export interface ProjectSceneHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
}

interface ProjectSceneProps {
  active: boolean;
  night: boolean;
  paused: boolean;
  selectedTowerId: string | null;
  selectedFloorIndex: number | null;
  selectedUnitId: string | null;
  floorUnits: BuildingUnitMarker[];
  onTowerSelect: (towerId: string) => void;
  onFloorSelect: (towerId: string, floorIndex: number) => void;
  onUnitSelect: (unitId: string) => void;
  onReady?: () => void;
}

const ProjectScene = forwardRef<ProjectSceneHandle, ProjectSceneProps>(
  function ProjectScene(
    {
      active,
      night,
      paused,
      selectedTowerId,
      selectedFloorIndex,
      selectedUnitId,
      floorUnits,
      onTowerSelect,
      onFloorSelect,
      onUnitSelect,
      onReady,
    },
    ref,
  ) {
    const controlsRef = useRef<React.ComponentRef<typeof OrbitControls>>(null);

    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        const controls = controlsRef.current;
        if (!controls) return;
        const camera = controls.object;
        const target = controls.target;
        const direction = camera.position.clone().sub(target);
        direction.multiplyScalar(0.82);
        camera.position.copy(target.clone().add(direction));
        controls.update();
      },
      zoomOut: () => {
        const controls = controlsRef.current;
        if (!controls) return;
        const camera = controls.object;
        const target = controls.target;
        const direction = camera.position.clone().sub(target);
        direction.multiplyScalar(1.2);
        if (direction.length() > 46) direction.setLength(46);
        camera.position.copy(target.clone().add(direction));
        controls.update();
      },
      reset: () => controlsRef.current?.reset(),
    }));

    return (
      <Canvas
        frameloop={!active ? "never" : paused ? "demand" : "always"}
        shadows
        dpr={[1, 1.6]}
        camera={{ position: [20, 14, 24], fov: 40, near: 0.1, far: 220 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
        onCreated={() => onReady?.()}
        aria-label="Interactive 3D model of the fictional Aurum Sky Residences"
        role="img"
      >
        <SceneEnvironment night={night} sunset={false} />
        <ElevoraBuilding
          towers={AURUM_BUILDING_TOWERS}
          night={night}
          interactive
          selectedTowerId={selectedTowerId}
          selectedFloorLevel={selectedFloorIndex}
          selectedUnitId={selectedUnitId}
          floorUnits={floorUnits}
          onTowerSelect={onTowerSelect}
          onFloorSelect={onFloorSelect}
          onUnitSelect={onUnitSelect}
        />
        <EstateLandscape night={night} />
        <OrbitControls
          ref={controlsRef}
          makeDefault
          target={[0, 5.5, 0]}
          enableDamping
          dampingFactor={0.07}
          enablePan={false}
          minDistance={13}
          maxDistance={44}
          maxPolarAngle={Math.PI / 2.05}
          autoRotate={!paused}
          autoRotateSpeed={0.42}
        />
      </Canvas>
    );
  },
);

export default ProjectScene;