export const EYE_HEIGHT = 1.61;
export type QualityTier = "standard" | "high" | "quest";
export function smoothstep(t: number) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}
export function mobileTier(coarse: boolean, phone: boolean): QualityTier {
  return coarse || phone ? "standard" : "high";
}
