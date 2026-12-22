export const FLOOR_HEIGHT = 0.72;
export const BASE_HEIGHT = 0.55;
type Position = [number, number, number];
export function facade(floors: number, width: number, depth: number) {
  const positions: Record<
    | "slab"
    | "glass"
    | "lit"
    | "darkWindow"
    | "frame"
    | "balcony"
    | "railing"
    | "planter",
    Position[]
  > = {
    slab: [],
    glass: [],
    lit: [],
    darkWindow: [],
    frame: [],
    balcony: [],
    railing: [],
    planter: [],
  };
  for (let floor = 0; floor < floors; floor++) {
    const y = BASE_HEIGHT + floor * FLOOR_HEIGHT;
    const center = y + FLOOR_HEIGHT / 2;
    // One slab per floor, in ascending order. The hit index is the floor index.
    positions.slab.push([0, y + FLOOR_HEIGHT, 0]);
    positions.glass.push([0, center, 0]);
    [-2.25, -0.75, 0.75, 2.25].forEach((bay, i) => {
      positions[(floor + i) % 3 ? "lit" : "darkWindow"].push([
        (bay * width) / 7.2,
        center,
        depth / 2 - 0.1,
      ]);
    });
    for (const x of [-3, -1.5, 0, 1.5, 3])
      positions.frame.push([(x * width) / 6.6, center, depth / 2 + 0.02]);
    for (const x of [-1.9, 1.9]) {
      positions.balcony.push([x, y + 0.08, depth / 2 + 0.5]);
      positions.railing.push([x, y + 0.42, depth / 2 + 0.94]);
      positions.planter.push([x, y + 0.26, depth / 2 + 0.5]);
    }
  }
  return positions;
}

export function showDetails(distance: number, visible: boolean) {
  return distance < (visible ? 35 : 31);
}
