"use client";
import { useQuality } from "./adaptive-canvas";
import { presets } from "@/lib/render-quality";

import { Environment, Lightformer } from "@react-three/drei";

import type { LightingModeId } from "@/types/virtual-tour";

const LIGHTING_PRESETS = {
  morning: {
    background: "#dbe4e6",
    ambient: 0.55,
    directional: 1.55,
    directionalColor: "#ffe3b3",
    direction: [-8, 14, 6] as [number, number, number],
    environment: 0.9,
  },
  afternoon: {
    background: "#eef0ea",
    ambient: 0.68,
    directional: 1.95,
    directionalColor: "#fff2dc",
    direction: [5, 17, 8] as [number, number, number],
    environment: 1.05,
  },
  sunset: {
    background: "#d7a77d",
    ambient: 0.36,
    directional: 1.8,
    directionalColor: "#ffad70",
    direction: [-14, 6, -10] as [number, number, number],
    environment: 0.78,
  },
  night: {
    background: "#05070d",
    ambient: 0.17,
    directional: 0.32,
    directionalColor: "#8ba7d6",
    direction: [-8, 16, -6] as [number, number, number],
    environment: 0.36,
  },
} as const;

export function TourLighting({ mode }: { mode: LightingModeId }) {
  const preset = LIGHTING_PRESETS[mode];

  const level = useQuality();
  const quality = presets[level];
  return (
    <>
      <color attach="background" args={[preset.background]} />
      <fog attach="fog" args={[preset.background, 30, 90]} />
      <ambientLight intensity={preset.ambient} />
      <hemisphereLight
        args={[
          mode === "night" ? "#26364e" : "#f4e7cf",
          mode === "night" ? "#0d0d0d" : "#6d705c",
          mode === "night" ? 0.24 : 0.48,
        ]}
      />
      <directionalLight
        key={quality.shadow}
        castShadow={!!quality.shadow}
        position={preset.direction}
        intensity={preset.directional}
        color={preset.directionalColor}
        shadow-mapSize-width={quality.shadow || 256}
        shadow-mapSize-height={quality.shadow || 256}
        shadow-camera-near={0.5}
        shadow-camera-far={70}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-bias={-0.0003}
      />
      {mode === "night" ? (
        <>
          <pointLight
            position={[0, 7, 0]}
            intensity={12}
            distance={24}
            color="#f4be74"
          />
          <pointLight
            position={[-8, 4, 8]}
            intensity={6}
            distance={16}
            color="#8ba7d6"
          />
        </>
      ) : null}
      <Environment key={mode} resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={preset.environment}
          color={mode === "night" ? "#8ba7d6" : "#ffe6c4"}
          position={[0, 8, -6]}
          rotation={[0.5, 0, 0]}
          scale={[10, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={preset.environment * 0.5}
          color={mode === "sunset" ? "#ff9d68" : "#c8a96b"}
          position={[-6, 4, 4]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[4, 4, 1]}
        />
      </Environment>
    </>
  );
}

export default TourLighting;
