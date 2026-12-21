"use client";

import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

import {
  DevelopmentTowers,
  MasterplanEnvironment,
} from "@/components/3d/development-masterplan";
import type {
  CameraView,
  ExplorerSelection,
} from "@/lib/explorer-selection";
import { getCameraPose } from "@/lib/camera-presets";
import type { TowerCode } from "@/types";
function CameraController({
  view,
  resetToken,
  tower,
  autoRotate,
}: {
  view: CameraView;
  resetToken: number;
  tower: TowerCode;
  autoRotate: boolean;
}) {
  const camera = useThree((state) => state.camera);
  const controls = useThree((state) => state.controls) as unknown as
    | { target: THREE.Vector3; update: () => void }
    | undefined;

  useEffect(() => {
    if (!controls) return;
    const pose = getCameraPose(view, tower);
    camera.position.set(...pose.position);
    controls.target.set(...pose.target);
    controls.update();
  }, [camera, controls, resetToken, tower, view]);

  return (
    <OrbitControls
      makeDefault
      enableDamping
      dampingFactor={0.08}
      enablePan
      screenSpacePanning
      minDistance={9}
      maxDistance={110}
      maxPolarAngle={Math.PI / 2.02}
      autoRotate={autoRotate}
      autoRotateSpeed={0.48}
    />
  );
}

export interface ExplorerSceneProps {
  selection: ExplorerSelection;
  night: boolean;
  autoRotate: boolean;
  cameraView: CameraView;
  cameraResetToken: number;
  onTowerSelect: (tower: TowerCode) => void;
  onFloorSelect: (tower: TowerCode, floor: number) => void;
  onUnitSelect: (unitId: string) => void;
  onReady: () => void;
}

export function ExplorerScene({
  selection,
  night,
  autoRotate,
  cameraView,
  cameraResetToken,
  onTowerSelect,
  onFloorSelect,
  onUnitSelect,
  onReady,
}: ExplorerSceneProps) {
  const camera = useMemo(
    () => ({
      position: getCameraPose("perspective", selection.tower).position,
      fov: 42,
      near: 0.1,
      far: 300,
    }),
    // The initial camera is only used once; view changes are handled by
    // CameraController and the shared store.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <Canvas
      shadows
      dpr={[1, 1.6]}
      camera={camera}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      onCreated={() => onReady()}
      aria-label="Interactive 3D masterplan of the fictional Elevora Sky Gardens development"
      role="img"
    >
      <MasterplanEnvironment night={night} />
      <DevelopmentTowers
        selection={selection}
        night={night}
        onTowerSelect={onTowerSelect}
        onFloorSelect={onFloorSelect}
        onUnitSelect={onUnitSelect}
      />
      <CameraController
        view={cameraView}
        resetToken={cameraResetToken}
        tower={selection.tower}
        autoRotate={autoRotate}
      />
    </Canvas>
  );
}

export default ExplorerScene;