"use client";
import { useQuality } from "./adaptive-canvas";
import { presets } from "@/lib/render-quality";
import { sceneRigKeys } from "@/lib/scene-keys";

import {
  ContactShadows,
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  Sky,
  Stars,
} from "@react-three/drei";
import { useMemo } from "react";

interface SceneEnvironmentProps {
  night?: boolean;
  sunset?: boolean;
}

export function SceneEnvironment({
  night = false,
  sunset = true,
}: SceneEnvironmentProps) {
  const level = useQuality();
  const quality = presets[level];
  // Keys force a remount when the preset or the night/day rig changes, because
  // drei's `Environment` and `ContactShadows` capture their resolution/frames in
  // constructors. They are prefixed per slot so the two siblings stay distinct.
  const rigKeys = sceneRigKeys(night, level);
  return (
    <>
      <color attach="background" args={[night ? "#05070d" : "#d8b58a"]} />
      <fog attach="fog" args={[night ? "#070910" : "#d8b58a", 34, 92]} />

      {night ? (
        <Stars
          radius={90}
          depth={35}
          count={level === "Low" ? 700 : 2800}
          factor={3.5}
          saturation={0}
          fade
          speed={0.35}
        />
      ) : sunset ? (
        <Sky
          distance={450000}
          sunPosition={[-28, 9, -34]}
          turbidity={7}
          rayleigh={1.35}
          mieCoefficient={0.018}
          mieDirectionalG={0.88}
        />
      ) : null}

      <ambientLight intensity={night ? 0.22 : 0.44} />
      <hemisphereLight
        args={[
          night ? "#27344e" : "#f4d6ad",
          night ? "#101010" : "#586048",
          night ? 0.34 : 0.62,
        ]}
      />
      <directionalLight
        key={quality.shadow}
        castShadow={!!quality.shadow}
        position={night ? [-12, 18, -8] : [-18, 24, -14]}
        intensity={night ? 0.55 : 2.15}
        color={night ? "#91a7d6" : "#ffd1a1"}
        shadow-mapSize-width={quality.shadow || 256}
        shadow-mapSize-height={quality.shadow || 256}
        shadow-camera-near={1}
        shadow-camera-far={80}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
        shadow-bias={-0.00025}
      />
      {night ? (
        <>
          <pointLight
            position={[0, 4, 5]}
            intensity={20}
            distance={18}
            color="#f0b767"
          />
          <pointLight
            position={[7, 1.2, 5]}
            intensity={12}
            distance={12}
            color="#77a7c7"
          />
        </>
      ) : null}

      <Environment
        key={rigKeys.environment}
        resolution={quality.environment}
        frames={1}
      >
        <Lightformer
          form="rect"
          intensity={night ? 0.6 : 2.2}
          color={night ? "#7587b8" : "#ffd7ae"}
          position={[0, 7, -8]}
          rotation={[0.4, 0, 0]}
          scale={[12, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={night ? 0.3 : 1.1}
          color="#c8a96b"
          position={[-7, 3, 4]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[5, 6, 1]}
        />
      </Environment>

      {level !== "Low" && (
        <ContactShadows
          key={rigKeys.contactShadows}
          frames={1}
          position={[0, 0.025, 0]}
          opacity={night ? 0.48 : 0.32}
          scale={48}
          blur={2.4}
          far={20}
          resolution={quality.shadow >= 1024 ? 512 : 256}
          color={night ? "#000000" : "#3d3124"}
        />
      )}
    </>
  );
}

function Tree({
  position,
  scale = 1,
  night = false,
}: {
  position: [number, number, number];
  scale?: number;
  night?: boolean;
}) {
  const detail = useQuality() === "Low" ? 0 : 1;
  const foliage = night ? "#18251d" : "#496044";
  const foliageLight = night ? "#213024" : "#607452";

  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.9, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.17, 1.8, 10]} />
        <meshStandardMaterial color="#5a4635" roughness={1} />
      </mesh>
      <mesh position={[0, 2.15, 0]} castShadow>
        <icosahedronGeometry args={[1.05, detail]} />
        <meshStandardMaterial color={foliage} roughness={0.92} flatShading />
      </mesh>
      <mesh position={[0.55, 2.4, 0.2]} castShadow>
        <icosahedronGeometry args={[0.72, detail]} />
        <meshStandardMaterial
          color={foliageLight}
          roughness={0.9}
          flatShading
        />
      </mesh>
      <mesh position={[-0.48, 2.35, -0.15]} castShadow>
        <icosahedronGeometry args={[0.64, detail]} />
        <meshStandardMaterial color={foliage} roughness={0.92} flatShading />
      </mesh>
    </group>
  );
}

function Hedge({
  position,
  length = 4,
}: {
  position: [number, number, number];
  length?: number;
}) {
  return (
    <mesh position={[position[0], 0.32, position[2]]} castShadow receiveShadow>
      <boxGeometry args={[length, 0.64, 0.55]} />
      <meshStandardMaterial color="#3d5339" roughness={0.95} />
    </mesh>
  );
}

function Lounger({
  position,
  rotation = 0,
}: {
  position: [number, number, number];
  rotation?: number;
}) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.24, 0]} castShadow>
        <boxGeometry args={[0.62, 0.12, 1.7]} />
        <meshStandardMaterial color="#d8cbb4" roughness={0.72} />
      </mesh>
      <mesh position={[0, 0.46, -0.56]} rotation={[-0.5, 0, 0]} castShadow>
        <boxGeometry args={[0.62, 0.1, 0.8]} />
        <meshStandardMaterial color="#d8cbb4" roughness={0.72} />
      </mesh>
    </group>
  );
}

export function EstateLandscape({ night = false }: { night?: boolean }) {
  const reflection = presets[useQuality()].reflection;
  const trees = useMemo(
    () =>
      [
        [-12, 0, -7],
        [-10, 0, -10],
        [11, 0, -8],
        [13, 0, -4],
        [-12, 0, 7],
        [12, 0, 9],
        [-8, 0, 11],
        [9, 0, -12],
        [-15, 0, 1],
        [16, 0, 3],
      ] as [number, number, number][],
    [],
  );

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.03, 0]}
        receiveShadow
      >
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial
          color={night ? "#101711" : "#647058"}
          roughness={1}
        />
      </mesh>

      {/* Arrival court */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.005, 7.5]}
        receiveShadow
      >
        <planeGeometry args={[13, 8]} />
        <meshStandardMaterial
          color={night ? "#31312e" : "#b4a792"}
          roughness={0.88}
        />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.012, 12.5]}
        receiveShadow
      >
        <planeGeometry args={[5, 10]} />
        <meshStandardMaterial
          color={night ? "#262624" : "#9b9182"}
          roughness={0.92}
        />
      </mesh>

      {/* Reflecting swimming pool */}
      <group position={[7.8, 0, 5.6]}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.04, 0]}
          receiveShadow
        >
          <planeGeometry args={[5.6, 3.8]} />
          <meshStandardMaterial color="#b4ab98" roughness={0.8} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.075, 0]}>
          <planeGeometry args={[5.1, 3.3]} />
          {reflection ? (
            <MeshReflectorMaterial
              blur={[220, 80]}
              resolution={reflection}
              mixBlur={0.8}
              mixStrength={night ? 1.4 : 0.8}
              roughness={0.18}
              depthScale={0.7}
              minDepthThreshold={0.35}
              maxDepthThreshold={1.1}
              color={night ? "#152a3a" : "#5d8a96"}
              metalness={0.55}
              mirror={0.75}
            />
          ) : (
            <meshStandardMaterial
              color={night ? "#152a3a" : "#5d8a96"}
              metalness={0.55}
              roughness={0.18}
            />
          )}
        </mesh>
        <Lounger position={[-1.7, 0, 2.5]} rotation={0.08} />
        <Lounger position={[0, 0, 2.5]} />
        <Lounger position={[1.7, 0, 2.5]} rotation={-0.08} />
      </group>

      {/* Landscaped garden beds */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-8, 0.02, 4]}
        receiveShadow
      >
        <planeGeometry args={[6, 9]} />
        <meshStandardMaterial
          color={night ? "#172219" : "#53674a"}
          roughness={1}
        />
      </mesh>
      <Hedge position={[-5.2, 0, 4]} length={7.4} />
      <Hedge position={[4.7, 0, -5.7]} length={6.2} />

      {trees.map((position, index) => (
        <Tree
          key={`${position[0]}-${position[2]}`}
          position={position}
          scale={0.85 + (index % 3) * 0.14}
          night={night}
        />
      ))}
    </group>
  );
}

export { Tree };
