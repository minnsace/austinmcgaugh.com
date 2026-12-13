export function destination(url: string) {
  const resolved = new URL(url, "https://austinmcgaugh.com");
  if (!["mailto:", "https:"].includes(resolved.protocol))
    throw Error("Unknown destination");
  return {
    mail: resolved.protocol === "mailto:",
    domain: resolved.hostname.replace(/^www\./, ""),
  };
}
export function isPhone(coarse: boolean, w: number, h: number) {
  return coarse && Math.min(w, h) < 600;
}
