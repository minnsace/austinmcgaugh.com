// Screen textures are drawn once, at the aspect ratio of each active panel.
type C = CanvasRenderingContext2D;
function bars(c: C, w: number, h: number) {
  c.fillStyle = "#0c1623";
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#1c3245";
  c.fillRect(0, 0, w, 30);
  for (let i = 0; i < 3; i++) {
    c.fillStyle = ["#ff7e83", "#ecc376", "#4fc39a"][i];
    c.beginPath();
    c.arc(18 + 16 * i, 15, 4.7, 0, Math.PI * 2);
    c.fill();
  }
}
function landscape(c: C) {
  const sky = c.createLinearGradient(0, 0, 0, 370);
  sky.addColorStop(0, "#0e2849");
  sky.addColorStop(0.52, "#337e9b");
  sky.addColorStop(0.77, "#d08d74");
  sky.addColorStop(1, "#111b2d");
  c.fillStyle = sky;
  c.fillRect(0, 0, 476, 370);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 100; i++) {
    c.fillStyle = "#d5eaf999";
    c.fillRect(476 * rnd(), rnd() * 180, rnd() * 2, 1.2);
  }
  c.fillStyle = "#fff6d5";
  c.beginPath();
  c.arc(320, 142, 39, 0, Math.PI * 2);
  c.fill();
  for (let row = 0; row < 3; row++) {
    for (let x = 0; x < 476;) {
      const width = 12 + Math.floor(rnd() * 25);
      const y =
        170 + row * 60 - rnd() * (100 - row * 14) + Math.sin(x * 0.011) * 47;
      c.fillStyle = ["#2a5265", "#18374e", "#0d1e33"][row];
      c.fillRect(x, y, width, 370 - y);
      c.fillRect(x + 5, y - 13, width * 0.3, 15);
      for (let i = 4; i < width - 1; i += 6)
        for (let j = y + 5; j < 366; j += 9)
          if (rnd() < 0.43) {
            c.fillStyle = rnd() < 0.45 ? "#f9bb78aa" : "#89deedaa";
            c.fillRect(x + i, j, 2.8, 4);
          }
      if (rnd() < 0.22) {
        c.fillStyle = "#df84aa";
        c.fillRect(x - 2, y, 2, 61);
      }
      x += width + 1;
    }
  }
}
export function workstation(c: C, w: number, h: number) {
  bars(c, w, h);
  const t = (s: string, x: number, y: number, color = "#a6bccd", size = 14) => {
    c.font = size + "px monospace";
    c.fillStyle = color;
    c.fillText(s, x, y);
  };
  t("minnsace   /   scene.ts", 390, 20);
  c.fillStyle = "#111e2c";
  c.fillRect(0, 31, 153, 526);
  c.fillRect(155, 31, 867, 34);
  [
    "EXPLORER",
    "⌄ src",
    "  ⌄ scene",
    "    camera.ts",
    "    lights.ts",
    "    scene.ts",
    "    city.ts",
    "  › audio",
    "  › shaders",
    "  › tests",
    "› public",
  ].forEach((s, i) =>
    t(s, 12, 62 + 23 * i, i === 5 ? "#52e1cc" : "#8c9eaf", 13),
  );
  t("TS  scene.ts     ×", 167, 53, "#73d9d5");
  t("camera.ts", 377, 53);
  t("Viewport", 557, 53);
  const lines = [
    "import { Color } from 'three';",
    "",
    "const haze = new Color(0x387da3);",
    "const horizon = new Color(0xf5b886);",
    "",
    "function sky(t: number) {",
    "  const sun = Math.sin(t);",
    "  const day = smooth(-.13, .09, sun);",
    "  const glow = 1 - Math.abs(sun);",
    "",
    "  return haze.clone()",
    "    .lerp(horizon, glow ** 8)",
    "    .multiplyScalar(.4 + day);",
    "}",
    "",
    "function render(t: number) {",
    "  scene.background = sky(t);",
    "  windows.update(t);",
    "  camera.lookAt(focus);",
    "  renderer.render(scene, camera);",
    "}",
  ];
  lines.forEach((l, i) => {
    t(String(i + 1).padStart(2), 166, 90 + 21 * i, "#5a768e");
    let x = 199;
    l.split(
      /(function|const|return|from|import|0x[0-9a-f]+|sky|render|Math|Color|sin|lerp|update|smooth)/,
    ).forEach((v) => {
      t(
        v,
        x,
        90 + 21 * i,
        /^(const|function|return|import|from)$/.test(v)
          ? "#e9a0cf"
          : /^(sky|render|sin|lerp|smooth|update)$/.test(v)
            ? "#79dfd1"
            : v.startsWith("0x")
              ? "#eec095"
              : "#c1d5e8",
        15,
      );
      x += c.measureText(v).width;
    });
  });
  c.save();
  c.translate(542, 70);
  landscape(c);
  c.restore();
  t("OUTPUT     TERMINAL", 560, 471);
  t("› render preview", 560, 501, "#efb780");
  t("✓ scene ready", 560, 529, "#83e2b6");
  c.fillStyle = "#146881";
  c.fillRect(0, h - 24, w, 24);
  t(
    "  main    ⟳     0 errors                                        Ln 14, Col 1     UTF-8    TypeScript",
    10,
    h - 7,
    "#e3f7ff",
  );
}
export function profiler(c: C, w: number, h: number) {
  bars(c, w, h);
  const label = (s: string, y: number, color = "#bcdbe2", size = 20) => {
    c.fillStyle = color;
    c.font = size + "px monospace";
    c.fillText(s, 32, y);
  };
  label("SCENE   /   INSPECTOR", 94, "#9cd3de", 25);
  ["Frame time", "GPU memory", "Draw calls"].forEach((s, i) => {
    const y = 164 + 184 * i;
    label(s, y);
    c.fillStyle = "#152939";
    c.fillRect(32, y + 18, w - 64, 123);
    for (let k = 0; k < 5; k++) {
      c.fillStyle = "#274055";
      c.fillRect(32, y + 28 + 25 * k, w - 64, 1);
    }
    c.beginPath();
    for (let x = 32; x <= w - 32; x++)
      c.lineTo(
        x,
        y +
          81 +
          10 * Math.sin(x * 0.087 + i) +
          7 * Math.sin(x * 1.53) -
          30 * Math.pow(Math.sin(x * 0.025 + i), 12),
      );
    c.lineWidth = 3;
    c.strokeStyle = ["#49e2c2", "#f6b47f", "#78bafa"][i];
    c.stroke();
  });
  label("⌄  Environment", 750);
  label("    ☑  Sky", 795);
  label("    ☑  Building lights", 836);
  label("    ☑  Fog", 877);
  label("›  Camera", 934);
  label("›  Post processing", 978);
}
export function keyboard(c: C, w: number, h: number) {
  c.clearRect(0, 0, w, h);
  c.fillStyle = "#e5ede7";
  c.textAlign = "center";
  c.font = "bold 16px monospace";
  const layouts = [
    "~1234567890-=   ",
    " QWERTYUIOP[]   ",
    " ASDFGHJKL\u003b'    ",
    " ZXCVBNM,./    ",
  ];
  const offsets = [0, 0.5, 0.75, 1.25];
  layouts.forEach((s, i) =>
    [...s].forEach((ch, j) =>
      c.fillText(ch, ((j + 0.5 + offsets[i]) * w) / 16, ((i + 1.6) * h) / 6),
    ),
  );
}
