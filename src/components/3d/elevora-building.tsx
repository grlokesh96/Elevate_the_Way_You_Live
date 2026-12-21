"use client";

import { ThreeEvent } from "@react-three/fiber";
import { useMemo, useState } from "react";
import * as THREE from "three";

import type {
  BuildingTowerSpec,
  BuildingUnitMarker,
} from "@/components/3d/building-specs";

const FLOOR_HEIGHT = 0.72;
const BASE_HEIGHT = 0.55;

interface ElevoraBuildingProps {
  towers: BuildingTowerSpec[];
  night?: boolean;
  interactive?: boolean;
  selectedTowerId?: string | null;
  selectedFloorLevel?: number | null;
  selectedUnitId?: string | null;
  floorUnits?: BuildingUnitMarker[];
  onTowerSelect?: (towerId: string) => void;
  onFloorSelect?: (towerId: string, level: number) => void;
  onUnitSelect?: (unitId: string) => void;
}

function statusColor(status: BuildingUnitMarker["status"]): string {
  if (status === "available") return "#5f9f72";
  if (status === "reserved") return "#d39a45";
  if (status === "sold") return "#b05252";
  return "#777777";
}

function Tower({
  spec,
  night,
  interactive,
  selected,
  selectedFloorLevel,
  selectedUnitId,
  floorUnits,
  onTowerSelect,
  onFloorSelect,
  onUnitSelect,
}: {
  spec: BuildingTowerSpec;
  night: boolean;
  interactive: boolean;
  selected: boolean;
  selectedFloorLevel?: number | null;
  selectedUnitId?: string | null;
  floorUnits: BuildingUnitMarker[];
  onTowerSelect?: (towerId: string) => void;
  onFloorSelect?: (towerId: string, level: number) => void;
  onUnitSelect?: (unitId: string) => void;
}) {
  const width = spec.width ?? 6.4;
  const depth = spec.depth ?? 4.8;
  const [hoveredFloor, setHoveredFloor] = useState<number | null>(null);

  const materials = useMemo(() => {
    const litWindows = night ? 0.9 : 0.06;
    return {
      slab: new THREE.MeshStandardMaterial({
        color: night ? "#3b3935" : "#c8c0b2",
        roughness: 0.72,
        metalness: 0.08,
      }),
      frame: new THREE.MeshStandardMaterial({
        color: night ? "#5a4c35" : "#8a7754",
        roughness: 0.35,
        metalness: 0.78,
      }),
      glass: new THREE.MeshPhysicalMaterial({
        color: night ? "#192836" : "#6e8794",
        roughness: 0.08,
        metalness: 0.18,
        transmission: night ? 0.05 : 0.22,
        transparent: true,
        opacity: 0.9,
        envMapIntensity: 1.35,
      }),
      lit: new THREE.MeshStandardMaterial({
        color: night ? "#f5c877" : "#aebfc6",
        emissive: night ? "#e8a94f" : "#000000",
        emissiveIntensity: litWindows,
        roughness: 0.2,
        metalness: 0.15,
      }),
      darkWindow: new THREE.MeshStandardMaterial({
        color: night ? "#101b24" : "#718791",
        emissive: night ? "#101010" : "#000000",
        emissiveIntensity: 0.05,
        roughness: 0.16,
        metalness: 0.25,
      }),
      railing: new THREE.MeshPhysicalMaterial({
        color: night ? "#8ca2ad" : "#b7c8cd",
        roughness: 0.1,
        metalness: 0.1,
        transparent: true,
        opacity: 0.42,
      }),
      planter: new THREE.MeshStandardMaterial({
        color: "#3f5135",
        roughness: 0.95,
      }),
      highlight: new THREE.MeshBasicMaterial({
        color: "#c8a96b",
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    };
  }, [night]);

  const floors = Array.from({ length: spec.floors }, (_, index) => index);

  const stopAndCall = (
    event: ThreeEvent<MouseEvent>,
    callback: (() => void) | undefined,
  ) => {
    event.stopPropagation();
    callback?.();
  };

  return (
    <group
      position={[spec.position[0], 0, spec.position[1]]}
      rotation={[0, spec.rotation ?? 0, 0]}
      onClick={(event) => {
        if (interactive) stopAndCall(event, () => onTowerSelect?.(spec.id));
      }}
      onPointerOver={(event) => {
        if (!interactive) return;
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      {/* Podium and entrance canopy */}
      <mesh
        position={[0, BASE_HEIGHT / 2, 0]}
        castShadow
        receiveShadow
        material={materials.slab}
      >
        <boxGeometry args={[width + 1.4, BASE_HEIGHT, depth + 1.2]} />
      </mesh>
      <mesh position={[0, 0.95, depth / 2 + 0.9]} castShadow material={materials.frame}>
        <boxGeometry args={[width * 0.72, 0.08, 1.5]} />
      </mesh>
      <mesh position={[0, 0.55, depth / 2 + 0.35]} material={materials.glass}>
        <boxGeometry args={[1.5, 0.95, 0.08]} />
      </mesh>

      {floors.map((floor) => {
        const y = BASE_HEIGHT + floor * FLOOR_HEIGHT;
        const isFloorSelected = selected && selectedFloorLevel === floor;
        const isFloorHovered = selected && hoveredFloor === floor;
        const balconySide = floor % 2 === 0 ? 1 : -1;

        return (
          <group key={floor}>
            <mesh
              position={[0, y + FLOOR_HEIGHT, 0]}
              castShadow
              receiveShadow
              material={materials.slab}
              onClick={(event) => {
                if (!interactive) return;
                stopAndCall(event, () => {
                  onTowerSelect?.(spec.id);
                  onFloorSelect?.(spec.id, floor);
                });
              }}
              onPointerOver={(event) => {
                if (!interactive) return;
                event.stopPropagation();
                setHoveredFloor(floor);
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => setHoveredFloor(null)}
            >
              <boxGeometry args={[width + 0.28, 0.1, depth + 0.28]} />
            </mesh>

            <mesh
              position={[0, y + FLOOR_HEIGHT / 2, 0]}
              material={materials.glass}
            >
              <boxGeometry args={[width - 0.24, FLOOR_HEIGHT - 0.12, depth - 0.24]} />
            </mesh>

            {/* Window bays: alternating warm and dark glazing */}
            {[-2.25, -0.75, 0.75, 2.25].map((bay, bayIndex) => {
              const lit = (floor + bayIndex) % 3 !== 0;
              return (
                <mesh
                  key={bay}
                  position={[
                    bay * (width / 7.2),
                    y + FLOOR_HEIGHT / 2,
                    depth / 2 - 0.1,
                  ]}
                  material={lit ? materials.lit : materials.darkWindow}
                >
                  <boxGeometry args={[1.12, FLOOR_HEIGHT - 0.22, 0.035]} />
                </mesh>
              );
            })}

            {/* Vertical bronze fins */}
            {[-3, -1.5, 0, 1.5, 3].map((fin) => (
              <mesh
                key={fin}
                position={[fin * (width / 6.6), y + FLOOR_HEIGHT / 2, depth / 2 + 0.02]}
                material={materials.frame}
              >
                <boxGeometry args={[0.055, FLOOR_HEIGHT, 0.08]} />
              </mesh>
            ))}

            {/* Deep balconies with glass rails and planting */}
            {[balconySide * 1.9, balconySide * -1.9].map((x, index) => (
              <group key={`${floor}-${index}`}>
                <mesh
                  position={[x, y + 0.08, depth / 2 + 0.5]}
                  castShadow
                  material={materials.slab}
                >
                  <boxGeometry args={[1.55, 0.09, 0.95]} />
                </mesh>
                <mesh
                  position={[x, y + 0.42, depth / 2 + 0.94]}
                  material={materials.railing}
                >
                  <boxGeometry args={[1.48, 0.58, 0.035]} />
                </mesh>
                <mesh
                  position={[x, y + 0.26, depth / 2 + 0.5]}
                  material={materials.planter}
                >
                  <boxGeometry args={[0.85, 0.3, 0.26]} />
                </mesh>
              </group>
            ))}

            {isFloorSelected || isFloorHovered ? (
              <mesh
                position={[0, y + FLOOR_HEIGHT / 2, 0]}
                material={materials.highlight}
              >
                <boxGeometry args={[width + 0.42, FLOOR_HEIGHT, depth + 0.42]} />
              </mesh>
            ) : null}

            {isFloorSelected
              ? floorUnits.map((unit) => {
                  const x =
                    ((unit.index - (unit.count - 1) / 2) * (width - 1.2)) /
                    Math.max(unit.count, 1);
                  return (
                    <mesh
                      key={unit.id}
                      position={[x, y + 0.48, depth / 2 + 0.72]}
                      material={materials.highlight}
                      onClick={(event) =>
                        stopAndCall(event, () => onUnitSelect?.(unit.id))
                      }
                    >
                      <boxGeometry args={[1.0, 0.62, 0.24]} />
                      <meshBasicMaterial
                        color={statusColor(unit.status)}
                        transparent
                        opacity={selectedUnitId === unit.id ? 0.95 : 0.62}
                      />
                    </mesh>
                  );
                })
              : null}
          </group>
        );
      })}

      {/* Rooftop pergola and crown */}
      <mesh
        position={[0, BASE_HEIGHT + spec.floors * FLOOR_HEIGHT + 0.18, 0]}
        castShadow
        material={materials.frame}
      >
        <boxGeometry args={[width * 0.72, 0.12, depth * 0.62]} />
      </mesh>
      {[-2, 0, 2].map((x) => (
        <mesh
          key={x}
          position={[
            x * (width / 7),
            BASE_HEIGHT + spec.floors * FLOOR_HEIGHT + 0.62,
            0,
          ]}
          material={materials.frame}
        >
          <boxGeometry args={[0.08, 0.85, depth * 0.62]} />
        </mesh>
      ))}

      {selected ? (
        <mesh position={[0, 0.14, 0]} material={materials.highlight}>
          <cylinderGeometry args={[width * 0.85, width * 0.85, 0.12, 48]} />
        </mesh>
      ) : null}
    </group>
  );
}

/**
 * Procedural architectural building used by the hero, property 3D previews
 * and the interactive project showcase. No external models are required.
 */
export function ElevoraBuilding({
  towers,
  night = false,
  interactive = false,
  selectedTowerId = null,
  selectedFloorLevel = null,
  selectedUnitId = null,
  floorUnits = [],
  onTowerSelect,
  onFloorSelect,
  onUnitSelect,
}: ElevoraBuildingProps) {
  return (
    <group>
      {towers.map((tower) => (
        <Tower
          key={tower.id}
          spec={tower}
          night={night}
          interactive={interactive}
          selected={selectedTowerId === tower.id}
          selectedFloorLevel={selectedFloorLevel}
          selectedUnitId={selectedUnitId}
          floorUnits={selectedTowerId === tower.id ? floorUnits : []}
          onTowerSelect={onTowerSelect}
          onFloorSelect={onFloorSelect}
          onUnitSelect={onUnitSelect}
        />
      ))}
    </group>
  );
}

export { BASE_HEIGHT, FLOOR_HEIGHT };