const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
export const strideLength = (running: boolean) => (running ? 0.55 : 0.36);
// Video 2, 1.5–3.5 s. A rear foot lands before the forefoot on that side.
// A planted paw travels backwards in local space by exactly the distance
// covered by the body. Swing starts and ends at ground velocity.
export function footfall(
  cycles: number,
  rear: boolean,
  side: number,
  running: boolean,
) {
  const phase = (cycles + (side > 0 ? 0.5 : 0) + (rear ? 0.18 : 0)) % 1;
  const stance = running ? 0.41 : 0.62,
    stride = strideLength(running);
  const t = clamp((phase - stance) / (1 - stance));
  return {
    reach: stride * (stance * 0.5 - phase + smooth(t)),
    height: (running ? 0.067 : 0.042) * Math.sin(Math.PI * t) ** 2,
  };
}

const rugs = [
  [0.45, 0.85, 3.2, 3.1],
  [5.25, 3.36, 4.4, 0.78],
  [4.9, -1.3, 2, 0.7],
  [8.8, -0.64, 2.6, 1.9],
];
export function pileHeight(p: { x: number; y: number; z: number }) {
  if (p.y > 0.001) return 0;
  for (const [x, z, w, d] of rugs) {
    const edge = Math.min(w / 2 - Math.abs(p.x - x), d / 2 - Math.abs(p.z - z));
    if (edge > 0) return 0.013 * smooth(edge / 0.1);
  }
  return 0;
}
