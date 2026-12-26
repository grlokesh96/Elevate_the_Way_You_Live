/**
 * Virtual tour widget: renders one dimensioned plan as a walkable 3D scene.
 *
 * Reads the same server payload as the room list and hotspots, never its own
 * copy of the layout. Preferences (wall, flooring, furniture, lighting) arrive
 * from the URL, so a shared link reproduces the scene exactly.
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

interface Room {
  id: string;
  name: string;
  type: string;
  rect: { x: number; z: number; width: number; depth: number };
  level: number;
}

interface Plan {
  id: string;
  name: string;
  width: number;
  depth: number;
  rooms: Room[];
}

export interface TourModel {
  plan: Plan;
  roomId: string;
  preferences: { wall: string; flooring: string; furniture: string; lighting: string };
  options: {
    wallColors: Record<string, { value: string }>;
    flooring: Record<string, { label: string; rateSqft: number }>;
    furniture: Record<string, { label: string; rateSqft: number }>;
    lighting: Record<string, { label: string }>;
  };
  connections: Record<string, string[]>;
}

const FLOOR_COLOR: Record<string, number> = {
  "italian-marble": 0xf3efe6,
  "wooden-flooring": 0x9a6b3f,
  granite: 0x8d8d8a,
  "ceramic-tiles": 0xdedad2,
};

const FURNITURE_COLOR: Record<string, number> = {
  modern: 0x4a4a4a,
  contemporary: 0x6d5a45,
  minimalist: 0xb9b3a7,
  classic: 0x5c4632,
};

const LIGHT_INTENSITY: Record<string, number> = {
  morning: 1.05,
  noon: 1.25,
  evening: 0.65,
  night: 0.4,
};

function toHex(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = value.replace("#", "");
  const int = Number.parseInt(parsed.length === 3 ? parsed.split("").map((c) => c + c).join("") : parsed, 16);
  return Number.isNaN(int) ? fallback : int;
}

export function mount(container: HTMLElement, model: TourModel, onHotspot: (roomId: string) => void) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x111110);

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 500;
  const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 400);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !reduced;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const plan = model.plan;
  const midX = plan.width / 2;
  const midZ = plan.depth / 2;
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !reduced;
  controls.maxPolarAngle = Math.PI / 2.1;
  controls.minDistance = 6;
  controls.maxDistance = 90;

  const ambient = new THREE.AmbientLight(0xf8f5ef, LIGHT_INTENSITY[model.preferences.lighting] ?? 1);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xfff2d8, 1.25);
  sun.position.set(plan.width * 0.7, 40, plan.depth * 0.9);
  sun.castShadow = !reduced;
  scene.add(sun);

  const root = new THREE.Group();
  root.position.set(-midX, 0, -midZ);
  scene.add(root);

  const wallColor = toHex(model.options.wallColors[model.preferences.wall]?.value, 0xf8f5ef);
  const floorColor = FLOOR_COLOR[model.preferences.flooring] ?? 0xf3efe6;
  const furnitureColor = FURNITURE_COLOR[model.preferences.furniture] ?? 0x4a4a4a;

  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(plan.width + 1.4, 0.3, plan.depth + 1.4),
    new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.9 }),
  );
  shell.position.set(midX, -0.2, midZ);
  shell.receiveShadow = true;
  root.userData.dispose = true;
  scene.add(shell);

  const roomMeshes = new Map<string, THREE.Mesh>();
  const hotspotMeshes: THREE.Mesh[] = [];

  for (const room of plan.rooms) {
    if (room.level !== 0) continue;
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(room.rect.width, 0.16, room.rect.depth),
      new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.65, metalness: 0.05 }),
    );
    floor.position.set(room.rect.x + room.rect.width / 2, 0, room.rect.z + room.rect.depth / 2);
    floor.receiveShadow = true;
    floor.userData.roomId = room.id;
    root.add(floor);
    roomMeshes.set(room.id, floor);

    // Low walls keep every room visible from above while reading as enclosure.
    const wallMaterial = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.9 });
    const wallHeight = 1.5;
    const edges: Array<[number, number, number, number]> = [
      [room.rect.x + room.rect.width / 2, room.rect.z, room.rect.width, 0.12],
      [room.rect.x + room.rect.width / 2, room.rect.z + room.rect.depth, room.rect.width, 0.12],
      [room.rect.x, room.rect.z + room.rect.depth / 2, 0.12, room.rect.depth],
      [room.rect.x + room.rect.width, room.rect.z + room.rect.depth / 2, 0.12, room.rect.depth],
    ];
    for (const [x, z, w, d] of edges) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, wallHeight, d), wallMaterial.clone());
      wall.position.set(x, wallHeight / 2, z);
      wall.castShadow = !reduced;
      root.add(wall);
    }

    if (["bedroom", "bedroom-1", "bedroom-2", "bedroom-3", "bedroom-4", "living", "dining"].includes(room.id)) {
      const bed = new THREE.Mesh(
        new THREE.BoxGeometry(Math.min(room.rect.width * 0.55, 6), 0.7, Math.min(room.rect.depth * 0.45, 5)),
        new THREE.MeshStandardMaterial({ color: furnitureColor, roughness: 0.85 }),
      );
      bed.position.set(room.rect.x + room.rect.width / 2, 0.42, room.rect.z + room.rect.depth / 2);
      bed.castShadow = !reduced;
      root.add(bed);
    }
    if (room.id.includes("kitchen")) {
      const counter = new THREE.Mesh(
        new THREE.BoxGeometry(room.rect.width * 0.9, 0.85, 1.2),
        new THREE.MeshStandardMaterial({ color: 0x6b6b6b, roughness: 0.5 }),
      );
      counter.position.set(room.rect.x + room.rect.width / 2, 0.5, room.rect.z + 0.9);
      counter.castShadow = !reduced;
      root.add(counter);
    }
  }

  const hotspotMaterial = new THREE.MeshBasicMaterial({ color: 0xc8a96b });
  for (const targetId of model.connections[model.roomId] ?? []) {
    const target = plan.rooms.find((room) => room.id === targetId);
    if (!target) continue;
    const hotspot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), hotspotMaterial);
    hotspot.position.set(target.rect.x + target.rect.width / 2, 1.9, target.rect.z + target.rect.depth / 2);
    hotspot.userData.roomId = target.id;
    root.add(hotspot);
    hotspotMeshes.push(hotspot);
  }

  const current = plan.rooms.find((room) => room.id === model.roomId);
  if (current) {
    camera.position.set(
      current.rect.x + current.rect.width / 2,
      Math.max(8, current.rect.width * 0.9),
      current.rect.z + current.rect.depth + Math.max(9, current.rect.depth * 1.2),
    );
    controls.target.set(current.rect.x + current.rect.width / 2, 1.2, current.rect.z + current.rect.depth / 2);
  } else {
    camera.position.set(midX, 26, plan.depth + 18);
    controls.target.set(midX, 0, midZ);
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function onPointerDown(event: PointerEvent) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(hotspotMeshes, false)[0];
    if (hit) onHotspot(hit.object.userData.roomId as string);
  }
  renderer.domElement.addEventListener("pointerdown", onPointerDown);

  function onResize() {
    const nextWidth = container.clientWidth || width;
    const nextHeight = container.clientHeight || height;
    camera.aspect = nextWidth / nextHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(nextWidth, nextHeight);
  }
  window.addEventListener("resize", onResize);

  let frame = 0;
  let running = true;
  function tick() {
    if (!running) return;
    frame = requestAnimationFrame(tick);
    controls.update();
    renderer.render(scene, camera);
  }
  tick();

  return {
    dispose() {
      running = false;
      cancelAnimationFrame(frame);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((item) => item.dispose());
        else material?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
