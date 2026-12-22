"use client";

import { ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { SceneEnvironment } from "@/components/3d/scene-environment";
import {
  AVAILABILITY_COLORS,
  INVENTORY_FLOOR_COUNT,
  INVENTORY_TOWERS,
} from "@/data/inventory";
import { useAdminDataStore } from "@/store/use-admin-data-store";
import { isFloorVisible } from "@/lib/explorer-selection";
import type { ExplorerSelection, CameraView } from "@/lib/explorer-selection";
import type { InventoryUnit, TowerCode } from "@/types";

export const DEVELOPMENT_FLOOR_HEIGHT = 0.72;
export const DEVELOPMENT_BASE_HEIGHT = 0.55;
const TOWER_WIDTH = 7.2;
const TOWER_DEPTH = 5.2;

interface InstanceSpec {
  id: string;
  position: [number, number, number];
  scale: [number, number, number];
  color: string;
}

function InstancedBoxes({
  instances,
  onClick,
  onHover,
  castShadow = true,
  receiveShadow = true,
  roughness = 0.72,
  metalness = 0.12,
  opacity = 1,
}: {
  instances: InstanceSpec[];
  onClick?: (instanceId: number) => void;
  onHover?: (instanceId: number | null) => void;
  castShadow?: boolean;
  receiveShadow?: boolean;
  roughness?: number;
  metalness?: number;
  opacity?: number;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    instances.forEach((instance, index) => {
      dummy.position.set(...instance.position);
      dummy.scale.set(...instance.scale);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
      mesh.setColorAt(index, new THREE.Color(instance.color));
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
  }, [dummy, instances]);

  if (instances.length === 0) return null;

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, instances.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      onClick={
        !onClick
          ? undefined
          : (event: ThreeEvent<MouseEvent>) => {
              if (event.instanceId === undefined) return;
              event.stopPropagation();
              onClick?.(event.instanceId);
            }
      }
      onPointerOver={
        !onClick && !onHover
          ? undefined
          : (event: ThreeEvent<PointerEvent>) => {
              if (event.instanceId === undefined) return;
              event.stopPropagation();
              onHover?.(event.instanceId);
              document.body.style.cursor = "pointer";
            }
      }
      onPointerOut={
        !onClick && !onHover
          ? undefined
          : () => {
              onHover?.(null);
              document.body.style.cursor = "auto";
            }
      }
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial
        roughness={roughness}
        metalness={metalness}
        transparent={opacity < 1}
        opacity={opacity}
      />
    </instancedMesh>
  );
}

export function getTowerPosition(towerCode: TowerCode): [number, number] {
  const tower = INVENTORY_TOWERS.find((item) => item.code === towerCode)!;
  return tower.position;
}

export function getUnitLocalPosition(
  unit: InventoryUnit,
): [number, number, number] {
  const x = [-2.25, -0.75, 0.75, 2.25][unit.sequence - 1];
  const y =
    DEVELOPMENT_BASE_HEIGHT +
    (unit.floorNumber - 1) * DEVELOPMENT_FLOOR_HEIGHT +
    DEVELOPMENT_FLOOR_HEIGHT / 2;
  return [x, y, TOWER_DEPTH / 2 + 0.08];
}

function DevelopmentTower({
  towerCode,
  selection,
  night,
  onTowerSelect,
  onFloorSelect,
  onUnitSelect,
}: {
  towerCode: TowerCode;
  selection: ExplorerSelection;
  night: boolean;
  onTowerSelect: (tower: TowerCode) => void;
  onFloorSelect: (tower: TowerCode, floor: number) => void;
  onUnitSelect: (unitId: string) => void;
}) {
  const tower = INVENTORY_TOWERS.find((item) => item.code === towerCode)!;
  const inventoryUnits = useAdminDataStore((state) => state.inventoryUnits);
  const towerUnits = inventoryUnits.filter(
    (unit) => unit.towerCode === towerCode,
  );
  const isolated =
    selection.isolatedFloor !== null && selection.tower === towerCode;
  const hiddenByIsolation =
    selection.isolatedFloor !== null && selection.tower !== towerCode;

  if (hiddenByIsolation) return null;

  const floors =
    selection.isolatedFloor !== null
      ? [selection.isolatedFloor]
      : Array.from({ length: INVENTORY_FLOOR_COUNT }, (_, index) => index + 1);

  const slabInstances: InstanceSpec[] = floors.map((floor) => ({
    id: `slab-${towerCode}-${floor}`,
    position: [
      0,
      DEVELOPMENT_BASE_HEIGHT +
        (floor - 1) * DEVELOPMENT_FLOOR_HEIGHT +
        DEVELOPMENT_FLOOR_HEIGHT,
      0,
    ],
    scale: [TOWER_WIDTH + 0.3, 0.09, TOWER_DEPTH + 0.3],
    color:
      selection.tower === towerCode && selection.floor === floor
        ? "#c8a96b"
        : night
          ? "#5b574f"
          : "#b9b0a1",
  }));

  const visibleUnits = floors.flatMap((floor) =>
    towerUnits.filter((unit) => unit.floorNumber === floor),
  );

  const unitInstances: InstanceSpec[] = visibleUnits.map((unit) => ({
    id: unit.id,
    position: getUnitLocalPosition(unit),
    scale: [1.18, 0.46, 0.1],
    color: AVAILABILITY_COLORS[unit.status],
  }));

  const balconyInstances: InstanceSpec[] = visibleUnits.map((unit) => ({
    id: `balcony-${unit.id}`,
    position: [
      getUnitLocalPosition(unit)[0],
      getUnitLocalPosition(unit)[1] - 0.22,
      TOWER_DEPTH / 2 + 0.52,
    ],
    scale: [1.48, 0.07, 0.84],
    color: night ? "#514b40" : "#b7ad9c",
  }));

  const selectedUnit =
    selection.unitId && selection.tower === towerCode
      ? towerUnits.find((unit) => unit.id === selection.unitId)
      : null;
  const selectedPosition = selectedUnit
    ? getUnitLocalPosition(selectedUnit)
    : null;

  const towerHeight =
    DEVELOPMENT_BASE_HEIGHT + INVENTORY_FLOOR_COUNT * DEVELOPMENT_FLOOR_HEIGHT;
  const visibleHeight =
    DEVELOPMENT_BASE_HEIGHT + floors.length * DEVELOPMENT_FLOOR_HEIGHT;

  return (
    <group
      position={[tower.position[0], 0, tower.position[1]]}
      onClick={(event) => {
        event.stopPropagation();
        onTowerSelect(towerCode);
      }}
    >
      <mesh
        position={[0, DEVELOPMENT_BASE_HEIGHT / 2, 0]}
        castShadow
        receiveShadow
        onClick={(event) => {
          event.stopPropagation();
          onTowerSelect(towerCode);
        }}
      >
        <boxGeometry
          args={[TOWER_WIDTH + 1.4, DEVELOPMENT_BASE_HEIGHT, TOWER_DEPTH + 1.1]}
        />
        <meshStandardMaterial
          color={night ? "#3b3833" : "#b7ad9c"}
          roughness={0.8}
        />
      </mesh>

      {!isolated ? (
        <mesh
          position={[0, towerHeight / 2, 0]}
          onClick={(event) => {
            event.stopPropagation();
            onTowerSelect(towerCode);
          }}
        >
          <boxGeometry
            args={[TOWER_WIDTH - 0.3, towerHeight, TOWER_DEPTH - 0.3]}
          />
          <meshPhysicalMaterial
            color={night ? "#18242e" : "#647b85"}
            roughness={0.12}
            metalness={0.22}
            transparent
            opacity={0.66}
            envMapIntensity={1.2}
          />
        </mesh>
      ) : (
        <mesh position={[0, visibleHeight / 2, 0]}>
          <boxGeometry args={[TOWER_WIDTH, visibleHeight, TOWER_DEPTH]} />
          <meshStandardMaterial
            color={night ? "#202c35" : "#84969c"}
            roughness={0.25}
            metalness={0.2}
            transparent
            opacity={0.5}
          />
        </mesh>
      )}

      <InstancedBoxes
        key={`slabs-${towerCode}-${floors.join("-")}`}
        instances={slabInstances}
        onClick={(instanceId) => {
          const floor = floors[instanceId];
          if (!floor) return;
          onTowerSelect(towerCode);
          onFloorSelect(towerCode, floor);
        }}
      />

      <InstancedBoxes
        key={`units-${towerCode}-${floors.join("-")}`}
        instances={unitInstances}
        roughness={0.32}
        metalness={0.18}
        onClick={(instanceId) => {
          const unit = visibleUnits[instanceId];
          if (!unit) return;
          onTowerSelect(towerCode);
          onFloorSelect(towerCode, unit.floorNumber);
          onUnitSelect(unit.id);
        }}
      />

      <InstancedBoxes
        key={`balconies-${towerCode}-${floors.join("-")}`}
        instances={balconyInstances}
        roughness={0.8}
        metalness={0.06}
      />

      {selectedPosition ? (
        <group position={selectedPosition}>
          <mesh>
            <boxGeometry args={[1.42, 0.7, 0.36]} />
            <meshBasicMaterial
              color="#f3d494"
              transparent
              opacity={0.42}
              depthWrite={false}
            />
          </mesh>
          <mesh>
            <boxGeometry args={[1.5, 0.78, 0.42]} />
            <meshBasicMaterial color="#c8a96b" wireframe />
          </mesh>
          <pointLight intensity={8} distance={4} color="#f4c97d" />
        </group>
      ) : null}

      {!isolated ? (
        <group>
          <mesh position={[0, towerHeight + 0.18, 0]} castShadow>
            <boxGeometry
              args={[TOWER_WIDTH * 0.72, 0.12, TOWER_DEPTH * 0.62]}
            />
            <meshStandardMaterial
              color={night ? "#5a4c35" : "#8a7754"}
              roughness={0.35}
              metalness={0.78}
            />
          </mesh>
          {[-2, 0, 2].map((x) => (
            <mesh
              key={x}
              position={[x * (TOWER_WIDTH / 7), towerHeight + 0.62, 0]}
              material={undefined}
            >
              <boxGeometry args={[0.08, 0.85, TOWER_DEPTH * 0.62]} />
              <meshStandardMaterial
                color={night ? "#5a4c35" : "#8a7754"}
                roughness={0.35}
                metalness={0.78}
              />
            </mesh>
          ))}
        </group>
      ) : null}

      {selection.tower === towerCode ? (
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[5.2, 5.5, 64]} />
          <meshBasicMaterial
            color="#c8a96b"
            transparent
            opacity={0.75}
            side={THREE.DoubleSide}
          />
        </mesh>
      ) : null}

      <Html
        position={[0, towerHeight + 1.7, 0]}
        center
        distanceFactor={32}
        zIndexRange={[5, 0]}
      >
        <div className="pointer-events-none border border-white/15 bg-midnight/85 px-3 py-2 text-center shadow-lg backdrop-blur-sm">
          <p className="whitespace-nowrap font-sans text-[9px] font-semibold uppercase tracking-[0.22em] text-champagne">
            {tower.name}
          </p>
          <p className="mt-1 whitespace-nowrap font-sans text-[8px] uppercase tracking-[0.18em] text-ivory/60">
            20 floors · 80 residences
          </p>
        </div>
      </Html>
    </group>
  );
}

function MasterplanSite({ night }: { night: boolean }) {
  const treePositions: [number, number, number][] = [
    [-20, 0, -10],
    [-18, 0, 5],
    [-16, 0, 16],
    [-9, 0, -15],
    [9, 0, -16],
    [17, 0, -10],
    [19, 0, 5],
    [17, 0, 17],
    [-14, 0, 10],
    [14, 0, 12],
    [-20, 0, -1],
    [20, 0, -2],
  ];

  const parkingBays = Array.from({ length: 20 }, (_, index) => ({
    id: `bay-${index}`,
    position: [
      -13 + (index % 5) * 1.35,
      0.06,
      4.5 + Math.floor(index / 5) * 2.2,
    ] as [number, number, number],
    scale: [0.05, 0.02, 1.8] as [number, number, number],
    color: night ? "#6a665e" : "#d8d1c3",
  }));

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.04, 0]}
        receiveShadow
      >
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial
          color={night ? "#101711" : "#647058"}
          roughness={1}
        />
      </mesh>

      {/* Internal ring road and arrival court */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.005, 10]}
        receiveShadow
      >
        <planeGeometry args={[42, 6.2]} />
        <meshStandardMaterial
          color={night ? "#242422" : "#777168"}
          roughness={0.95}
        />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.008, 17]}
        receiveShadow
      >
        <planeGeometry args={[6, 10]} />
        <meshStandardMaterial
          color={night ? "#242422" : "#777168"}
          roughness={0.95}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[side * 17, 0.007, 1]}
          receiveShadow
        >
          <planeGeometry args={[4.6, 30]} />
          <meshStandardMaterial
            color={night ? "#242422" : "#777168"}
            roughness={0.95}
          />
        </mesh>
      ))}

      {/* Pedestrian pathway */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.02, 4.5]}
        receiveShadow
      >
        <planeGeometry args={[36, 1.4]} />
        <meshStandardMaterial
          color={night ? "#4b463d" : "#c5bbaa"}
          roughness={0.9}
        />
      </mesh>
      {Array.from({ length: 14 }, (_, index) => (
        <mesh
          key={index}
          position={[-16.8 + index * 2.65, 0.035, 4.5]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[1.5, 1.3]} />
          <meshStandardMaterial
            color={night ? "#343431" : "#b8ad9a"}
            roughness={0.9}
          />
        </mesh>
      ))}

      {/* Parking area */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-10.2, 0.015, 7.8]}
        receiveShadow
      >
        <planeGeometry args={[8.2, 8.6]} />
        <meshStandardMaterial
          color={night ? "#2d2d2b" : "#8a8379"}
          roughness={0.96}
        />
      </mesh>
      <InstancedBoxes
        instances={parkingBays}
        castShadow={false}
        roughness={1}
      />

      {/* Clubhouse */}
      <group position={[-7.2, 0, 10.5]}>
        <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.4, 2.3, 3.4]} />
          <meshStandardMaterial
            color={night ? "#3a3732" : "#c7bba7"}
            roughness={0.78}
          />
        </mesh>
        <mesh position={[0, 2.43, 0]} castShadow>
          <boxGeometry args={[6, 0.14, 4]} />
          <meshStandardMaterial
            color={night ? "#5a4c35" : "#8a7754"}
            metalness={0.65}
            roughness={0.38}
          />
        </mesh>
        <mesh position={[0, 1.1, 1.72]}>
          <boxGeometry args={[4.3, 1.5, 0.06]} />
          <meshPhysicalMaterial
            color={night ? "#e0aa5c" : "#637a82"}
            emissive={night ? "#c87d33" : "#000000"}
            emissiveIntensity={night ? 0.7 : 0}
            roughness={0.15}
            metalness={0.2}
          />
        </mesh>
        <Html position={[0, 3.1, 0]} center distanceFactor={34}>
          <p className="pointer-events-none whitespace-nowrap border border-white/15 bg-midnight/85 px-3 py-1.5 font-sans text-[8px] font-semibold uppercase tracking-[0.22em] text-champagne">
            Garden Clubhouse
          </p>
        </Html>
      </group>

      {/* Swimming pool and deck */}
      <group position={[7.4, 0, 10.5]}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.035, 0]}
          receiveShadow
        >
          <planeGeometry args={[6.8, 4.4]} />
          <meshStandardMaterial
            color={night ? "#58534a" : "#b4ab98"}
            roughness={0.82}
          />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
          <planeGeometry args={[6.2, 3.8]} />
          <meshPhysicalMaterial
            color={night ? "#123043" : "#4f8796"}
            roughness={0.12}
            metalness={0.55}
            transparent
            opacity={0.88}
            envMapIntensity={1.6}
          />
        </mesh>
        <Html position={[0, 0.8, 0]} center distanceFactor={34}>
          <p className="pointer-events-none whitespace-nowrap border border-white/15 bg-midnight/85 px-3 py-1.5 font-sans text-[8px] font-semibold uppercase tracking-[0.22em] text-champagne">
            Resort Pool
          </p>
        </Html>
      </group>

      {/* Outdoor lighting */}
      {[-13, -6.5, 0, 6.5, 13].map((x) => (
        <group key={x} position={[x, 0, 7.2]}>
          <mesh position={[0, 1.5, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.08, 3, 8]} />
            <meshStandardMaterial
              color="#30302d"
              metalness={0.8}
              roughness={0.35}
            />
          </mesh>
          <mesh position={[0, 3, 0]}>
            <sphereGeometry args={[0.16, 12, 12]} />
            <meshStandardMaterial
              color={night ? "#ffd392" : "#d8d1c3"}
              emissive={night ? "#f0b35d" : "#000000"}
              emissiveIntensity={night ? 2.2 : 0}
            />
          </mesh>
          {night ? (
            <pointLight
              position={[0, 2.9, 0]}
              intensity={9}
              distance={8}
              color="#f4bd73"
            />
          ) : null}
        </group>
      ))}

      {treePositions.map((position, index) => (
        <group key={index} position={position}>
          <mesh position={[0, 0.8, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.16, 1.6, 8]} />
            <meshStandardMaterial color="#5a4635" roughness={1} />
          </mesh>
          <mesh position={[0, 1.9, 0]} castShadow>
            <icosahedronGeometry args={[1.05, 1]} />
            <meshStandardMaterial
              color={night ? "#18251d" : index % 2 ? "#496044" : "#5c7050"}
              roughness={0.95}
              flatShading
            />
          </mesh>
          <mesh position={[0.45, 2.15, 0.15]} castShadow>
            <icosahedronGeometry args={[0.68, 1]} />
            <meshStandardMaterial
              color={night ? "#213024" : "#607452"}
              roughness={0.95}
              flatShading
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function DevelopmentTowers({
  selection,
  night,
  onTowerSelect,
  onFloorSelect,
  onUnitSelect,
}: {
  selection: ExplorerSelection;
  night: boolean;
  onTowerSelect: (tower: TowerCode) => void;
  onFloorSelect: (tower: TowerCode, floor: number) => void;
  onUnitSelect: (unitId: string) => void;
}) {
  return (
    <group>
      {INVENTORY_TOWERS.map((tower) => (
        <DevelopmentTower
          key={tower.id}
          towerCode={tower.code}
          selection={selection}
          night={night}
          onTowerSelect={onTowerSelect}
          onFloorSelect={onFloorSelect}
          onUnitSelect={onUnitSelect}
        />
      ))}
    </group>
  );
}

export function MasterplanEnvironment({ night }: { night: boolean }) {
  return (
    <>
      <SceneEnvironment night={night} sunset={false} />
      <MasterplanSite night={night} />
    </>
  );
}

export { isFloorVisible };
