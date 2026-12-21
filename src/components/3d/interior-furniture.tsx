"use client";

import type { DimensionedRoom } from "@/types/floor-plan";

/**
 * Original procedural interior furniture. No external models are used.
 * The four styles share the same geometry and change materials, colour and
 * accent pieces at runtime.
 */
export type InteriorFurnitureStyle = "modern" | "contemporary" | "minimalist" | "luxury";

export function InteriorFurniture({
  room,
  style = "modern",
}: {
  room: DimensionedRoom;
  style?: InteriorFurnitureStyle;
}) {
  const { x, z, width, depth } = room.rect;
  const cx = x + width / 2;
  const cz = z + depth / 2;

  const wood = "#9a8365";
  const fabric = "#c9bca3";
  const lightFabric = "#ddd2bd";
  const metal = "#6c6a64";
  const plant = "#52634a";

  const stylePalette = {
    modern: { wood: "#9a8365", fabric: "#c9bca3", lightFabric: "#ddd2bd", accent: "#c8a96b" },
    contemporary: { wood: "#a48466", fabric: "#b7a28a", lightFabric: "#e5d8c2", accent: "#bda37a" },
    minimalist: { wood: "#b9ad98", fabric: "#d7d1c5", lightFabric: "#e9e4da", accent: "#a6a29b" },
    luxury: { wood: "#6e4b34", fabric: "#8c6b4f", lightFabric: "#d2b889", accent: "#c8a96b" },
  }[style];
  const showDecor = style !== "minimalist";
  const showLuxuryAccents = style === "luxury";

  if (room.type === "bedroom") {
    return (
      <group position={[cx, 0.35, cz]}>
        <mesh castShadow position={[0, 0.25, 0]}>
          <boxGeometry args={[width * 0.55, 0.5, depth * 0.55]} />
          <meshStandardMaterial color={stylePalette.lightFabric} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0, 0.75, -depth * 0.23]}>
          <boxGeometry args={[width * 0.57, 1, 0.18]} />
          <meshStandardMaterial color={stylePalette.wood} roughness={0.7} />
        </mesh>
        <mesh castShadow position={[-width * 0.17, 0.72, -depth * 0.12]}>
          <boxGeometry args={[width * 0.18, 0.18, depth * 0.12]} />
          <meshStandardMaterial color="#f0e8da" roughness={0.9} />
        </mesh>
        <mesh castShadow position={[width * 0.17, 0.72, -depth * 0.12]}>
          <boxGeometry args={[width * 0.18, 0.18, depth * 0.12]} />
          <meshStandardMaterial color="#f0e8da" roughness={0.9} />
        </mesh>
        {showLuxuryAccents ? (
          <mesh castShadow position={[0, 1.8, -depth * 0.25]}>
            <boxGeometry args={[width * 0.5, 0.8, 0.08]} />
            <meshStandardMaterial color={stylePalette.accent} metalness={0.65} roughness={0.3} />
          </mesh>
        ) : null}
      </group>
    );
  }

  if (room.type === "living") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh castShadow position={[0, 0.48, depth * 0.12]}>
          <boxGeometry args={[width * 0.55, 0.85, depth * 0.22]} />
          <meshStandardMaterial color={stylePalette.fabric} roughness={0.9} />
        </mesh>
        <mesh castShadow position={[0, 0.42, -depth * 0.18]}>
          <boxGeometry args={[width * 0.42, 0.32, depth * 0.24]} />
          <meshStandardMaterial color={stylePalette.wood} roughness={0.7} />
        </mesh>
        <mesh castShadow position={[width * 0.35, 0.32, 0]}>
          <cylinderGeometry args={[0.45, 0.5, 0.65, 24]} />
          <meshStandardMaterial color={metal} metalness={0.5} roughness={0.4} />
        </mesh>
        {showDecor ? (
          <mesh castShadow position={[-width * 0.34, 0.55, -depth * 0.25]}>
            <cylinderGeometry args={[0.35, 0.45, 1.1, 12]} />
            <meshStandardMaterial color={plant} roughness={0.95} />
          </mesh>
        ) : null}
        {showLuxuryAccents ? (
          <mesh castShadow position={[width * 0.32, 0.9, depth * 0.3]}>
            <cylinderGeometry args={[0.08, 0.28, 1.8, 12]} />
            <meshStandardMaterial color={stylePalette.accent} metalness={0.8} roughness={0.25} />
          </mesh>
        ) : null}
      </group>
    );
  }

  if (room.type === "dining") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh castShadow position={[0, 0.85, 0]}>
          <boxGeometry args={[width * 0.55, 0.15, depth * 0.42]} />
          <meshStandardMaterial color={stylePalette.wood} roughness={0.65} />
        </mesh>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * width * 0.34, 0, 0]}>
            <mesh castShadow position={[0, 0.55, 0]}>
              <boxGeometry args={[0.55, 0.16, depth * 0.4]} />
              <meshStandardMaterial color={stylePalette.fabric} roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <boxGeometry args={[0.12, 0.6, 0.12]} />
              <meshStandardMaterial color={metal} metalness={0.6} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (room.type === "kitchen") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh castShadow position={[0, 0.55, -depth * 0.32]}>
          <boxGeometry args={[width * 0.78, 1.1, 0.7]} />
          <meshStandardMaterial color="#b7a88e" roughness={0.65} />
        </mesh>
        <mesh position={[0, 1.14, -depth * 0.32]}>
          <boxGeometry args={[width * 0.8, 0.08, 0.76]} />
          <meshStandardMaterial color="#4f4a42" roughness={0.35} />
        </mesh>
        <mesh castShadow position={[-width * 0.32, 0.55, 0]}>
          <boxGeometry args={[0.7, 1.1, depth * 0.55]} />
          <meshStandardMaterial color="#b7a88e" roughness={0.65} />
        </mesh>
        <mesh position={[0, 1.85, -depth * 0.32]}>
          <boxGeometry args={[width * 0.68, 0.75, 0.35]} />
          <meshStandardMaterial color="#8b7e6b" roughness={0.6} />
        </mesh>
      </group>
    );
  }

  if (room.type === "bathroom") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh position={[0, 0.38, -depth * 0.28]}>
          <boxGeometry args={[width * 0.6, 0.76, depth * 0.22]} />
          <meshStandardMaterial color="#d9e1e2" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.62, depth * 0.2]}>
          <cylinderGeometry args={[0.34, 0.42, 0.55, 20]} />
          <meshStandardMaterial color="#d9e1e2" roughness={0.35} />
        </mesh>
        <mesh position={[width * 0.25, 0.55, depth * 0.2]}>
          <boxGeometry args={[0.6, 0.12, 0.5]} />
          <meshStandardMaterial color="#d9e1e2" roughness={0.35} />
        </mesh>
      </group>
    );
  }

  if (room.type === "study") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh castShadow position={[0, 0.85, 0]}>
          <boxGeometry args={[width * 0.58, 0.14, depth * 0.4]} />
          <meshStandardMaterial color={stylePalette.wood} roughness={0.65} />
        </mesh>
        <mesh castShadow position={[0, 0.55, depth * 0.28]}>
          <boxGeometry args={[0.8, 1.1, 0.7]} />
          <meshStandardMaterial color={stylePalette.fabric} roughness={0.85} />
        </mesh>
      </group>
    );
  }

  if (room.type === "utility") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh castShadow position={[0, 0.6, 0]}>
          <boxGeometry args={[width * 0.55, 1.2, depth * 0.45]} />
          <meshStandardMaterial color="#c8c4bb" roughness={0.55} />
        </mesh>
      </group>
    );
  }

  if (room.type === "lounge") {
    return (
      <group position={[cx, 0, cz]}>
        <mesh castShadow position={[0, 0.45, depth * 0.15]}>
          <boxGeometry args={[width * 0.55, 0.8, depth * 0.24]} />
          <meshStandardMaterial color={stylePalette.fabric} roughness={0.9} />
        </mesh>
        <mesh castShadow position={[0, 0.45, -depth * 0.22]}>
          <boxGeometry args={[width * 0.4, 0.3, depth * 0.18]} />
          <meshStandardMaterial color={stylePalette.wood} roughness={0.7} />
        </mesh>
      </group>
    );
  }

  return (
    <group position={[cx, 0, cz]}>
      <mesh castShadow position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.45, 0.6, 1, 12]} />
        <meshStandardMaterial color={plant} roughness={0.95} />
      </mesh>
      <mesh castShadow position={[width * 0.25, 0.5, -depth * 0.15]}>
        <boxGeometry args={[1.1, 0.12, 0.6]} />
        <meshStandardMaterial color={stylePalette.wood} roughness={0.7} />
      </mesh>
    </group>
  );
}
