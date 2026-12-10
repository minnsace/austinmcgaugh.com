// Portable equivalent of ASTRO_TELEMETRY_DISABLED=1 astro <command>.
process.env.ASTRO_TELEMETRY_DISABLED = "1";
await import(new URL("./astro.js", import.meta.resolve("astro/package.json")));
