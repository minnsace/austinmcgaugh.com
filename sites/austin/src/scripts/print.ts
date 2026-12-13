// Original screen prints. Drawn at print resolution, also used on the game cases.
export function print(
  c: CanvasRenderingContext2D,
  w: number,
  h: number,
  i: number,
  title: string,
  status: string,
) {
  const ink = [
    "#ffad62",
    "#ffdd8b",
    "#e8a898",
    "#f1816f",
    "#a7e6c2",
    "#e8da87",
    "#dbc8f3",
  ][i];
  const paper = [
    "#8c3525",
    "#416886",
    "#704a6e",
    "#5b2831",
    "#205451",
    "#557454",
    "#453c69",
  ][i];
  c.save();
  c.scale(w / 480, h / 640);
  const g = c.createLinearGradient(0, 0, 0, 640);
  g.addColorStop(0, paper);
  g.addColorStop(0.84, "#0c101b");
  c.fillStyle = g;
  c.fillRect(0, 0, 480, 640);
  c.fillStyle = ink;
  function disk(x: number, y: number, r: number) {
    c.beginPath();
    c.arc(x, y, r, 0, 6.29);
    c.fill();
  }
  function shape(...pts: number[]) {
    c.beginPath();
    for (let j = 0; j < pts.length; j += 2) c.lineTo(pts[j], pts[j + 1]);
    c.closePath();
    c.fill();
  }
  const night = "#121320";
  disk(240, 212, 125);
  c.fillStyle = night;
  if (i === 0) {
    shape(56, 303, 130, 151, 361, 151, 428, 303);
    c.fillRect(91, 301, 300, 83);
    c.fillStyle = ink;
    c.fillRect(136, 316, 42, 58);
    c.fillRect(304, 316, 42, 58);
    c.fillRect(203, 191, 74, 69);
    c.fillStyle = night;
    c.fillRect(236, 190, 8, 74);
    c.fillRect(200, 221, 81, 6);
    for (let j = 0; j < 16; j++) {
      const x = 60 + j * 24;
      disk(x, 375 + Math.sin(j) * 10, 11);
      c.fillRect(x - 13, 385 + Math.sin(j) * 10, 26, 16);
    }
  } else if (i === 1 || i === 2) {
    c.fillRect(195, 182, 90, 185);
    shape(185, 187, 240, 80, 295, 187);
    for (let j = 0; j < 4; j++) {
      c.fillRect(112 + j * 69, 295, 52, 79);
      shape(102 + j * 69, 301, 138 + j * 69, 250, 174 + j * 69, 301);
    }
    c.fillStyle = ink;
    c.fillRect(235, 196, 10, 51);
    c.fillRect(222, 212, 36, 9);
    if (i === 2) {
      c.fillStyle = night;
      disk(293, 159, 83);
    }
  } else if (i === 3) {
    shape(
      44,
      366,
      206,
      279,
      166,
      145,
      240,
      218,
      314,
      145,
      274,
      279,
      436,
      366,
      240,
      323,
    );
    c.fillRect(227, 140, 26, 200);
    disk(240, 166, 30);
    c.fillStyle = ink;
    shape(205, 244, 227, 247, 226, 255);
    shape(275, 244, 253, 247, 254, 255);
  } else if (i === 4) {
    for (let j = 0; j < 6; j++) {
      c.fillStyle = j % 2 ? ink : night;
      const x = 86 + j * 21;
      c.fillRect(x, 232, 480 - 2 * x, 154 - j * 4);
      disk(240, 232, 240 - x);
    }
    c.fillStyle = night;
    disk(240, 300, 8);
    c.fillRect(233, 306, 14, 38);
  } else if (i === 5) {
    for (let j = 0; j < 12; j++) {
      let x = 44 + j * 36,
        y = 140 + ((j * 73) % 141);
      shape(x - 36, 365, x, y, x + 36, 365);
    }
    c.fillStyle = ink;
    disk(234, 305, 42);
    disk(281, 304, 20);
    c.fillRect(200, 300, 75, 36);
    c.fillStyle = night;
    disk(288, 300, 4);
  } else {
    disk(240, 213, 110);
    c.fillStyle = ink;
    shape(92, 206, 240, 142, 388, 206, 240, 283);
    c.fillStyle = night;
    disk(240, 208, 60);
    c.fillStyle = ink;
    disk(240, 208, 24);
    for (let j = 0; j < 10; j++)
      c.fillRect(180 + j * 14, 246, 4, (j * 57) % 128);
  }
  c.strokeStyle = ink;
  c.lineWidth = 2;
  c.strokeRect(18, 18, 444, 604);
  c.textAlign = "center";
  c.fillStyle = ink;
  c.font = "600 15px sans-serif";
  c.fillText("M I N N S A C E     /     0" + (i + 1), 240, 54);
  c.font = "bold 46px Georgia";
  c.fillText(title.toUpperCase(), 240, 479, 412);
  c.font = "21px Georgia";
  c.fillText(status, 240, 543);
  c.fillRect(212, 580, 56, 2);
  let n = 55;
  for (let j = 0; j < 28000; j++) {
    n = (n * 16807) % 2147483647;
    c.fillStyle = j % 2 ? "#ffefd51b" : "#09081018";
    c.fillRect(n % 480, Math.floor(n / 480) % 640, 1.7, 1.8);
  }
  c.restore();
}
