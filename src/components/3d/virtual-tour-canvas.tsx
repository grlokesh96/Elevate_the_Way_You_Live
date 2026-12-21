"use client";

import { Canvas } from "@react-three/fiber";
import * as THREE from "three";

import { TourLighting } from "@/components/3d/tour-lighting";
import {
  TourCameraRig,
  VirtualTourScene,
  type VirtualTourSceneProps,
} from "@/components/3d/virtual-tour-scene";

export function VirtualTourCanvas(props: VirtualTourSceneProps) {
  const room = props.room;

  return (
    <Canvas
      shadows
      dpr={[1, 1.4]}
      camera={{
        position: [
          room.rect.x + room.rect.width / 2,
          5.2,
          room.rect.z + room.rect.depth / 2,
        ],
        fov: 62,
        near: 0.05,
        far: 160,
      }}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      onCreated={({ camera }) => {
        camera.rotation.order = "YXZ";
        camera.lookAt(
          new THREE.Vector3(
            room.rect.x + room.rect.width / 2,
            5.2,
            room.rect.z + room.rect.depth / 2 - 1,
          ),
        );
        props.onReady?.();
      }}
      aria-label={`Procedural 360-degree interior tour of ${props.plan.name}, ${props.room.name}`}
      role="img"
    >
      <TourLighting mode={props.preferences.lighting} />
      <VirtualTourScene {...props} />
      <TourCameraRig
        room={props.room}
        transitionKey={props.transitionKey}
        interactive={props.interactive ?? true}
        autoRotate={props.autoRotate ?? false}
      />
    </Canvas>
  );
}

export default VirtualTourCanvas;