"use strict";

const Art = (() => {
  const handShape = new Path2D(
    "M -23 46 Q -26 26 -35 14 " +
    "L -47 -6 C -53 -15 -45 -25 -37 -20 L -25 -9 " +
    "L -30 -43 C -32 -55 -19 -58 -16 -48 L -10 -26 " +
    "L -12 -61 C -13 -73 2 -76 5 -64 L 9 -28 " +
    "L 14 -59 C 16 -71 30 -68 30 -57 L 27 -23 " +
    "L 34 -43 C 38 -53 50 -49 48 -38 L 41 -2 " +
    "C 38 17 29 24 26 46 Q 3 54 -23 46 Z"
  );
  const handOutline = 3;

  function oval(ctx, x, y, radiusX, radiusY, angle, fill, stroke, width = 2) {
    ctx.beginPath();
    ctx.ellipse(x, y, radiusX, radiusY, angle, 0, 2 * Math.PI);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function mark(ctx, path, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(new Path2D(path));
  }

  function drawHand(ctx, x, y, angle, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const color = ctx.createLinearGradient(-38, -60, 40, 47);
    color.addColorStop(0, "#ffe0ac");
    color.addColorStop(0.46, "#ffbd94");
    color.addColorStop(1, "#e97e78");
    ctx.fillStyle = color;
    ctx.fill(handShape);
    ctx.strokeStyle = "#46253d";
    ctx.lineWidth = handOutline;
    ctx.stroke(handShape);

    ctx.save();
    ctx.clip(handShape);
    ctx.fillStyle = "#a73c571d";
    ctx.fill(new Path2D("M 50 -25 Q 35 29 20 32 Q 0 41 -26 30 L -23 54 H 58 Z"));
    mark(ctx, "M -42 -11 Q -35 -12 -27 -2 M -24 -43 L -22 -33 M -5 -64 L -3 -53 M 22 -60 L 21 -47 M 41 -40 L 39 -31", "#ffedc6ba", 3);
    mark(ctx, "M -32 -4 Q -14 1 -11 16 M -21 -7 Q -5 -16 13 -8 M -10 22 Q 5 29 18 17", "#a95163", 2);
    oval(ctx, 10, 6, 10, 5, -0.35, "#ffcf9f80");
    for (const [dotX, dotY, radius] of [[-16, 29, 1.4], [-12, 33, 1], [-7, 30, 1], [23, 12, 1.2], [26, 9, 0.9]]) {
      oval(ctx, dotX, dotY, radius, radius, 0, "#b856677d");
    }
    ctx.restore();
    ctx.restore();
  }

  function wing(ctx, x, y, angle, back) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const shape = new Path2D("M 4 4 C -14 12 -45 1 -44 -20 C -43 -38 -15 -39 4 4 Z");
    const color = ctx.createLinearGradient(-36, -24, 0, 4);
    color.addColorStop(0, back ? "#aa92e3" : "#edddff");
    color.addColorStop(1, back ? "#6d58b6" : "#9583e4");
    ctx.fillStyle = color;
    ctx.fill(shape);
    ctx.strokeStyle = "#322749";
    ctx.lineWidth = 2.6;
    ctx.stroke(shape);
    mark(ctx, "M -33 -20 Q -20 -15 -9 -4 M -25 -14 L -29 -25", back ? "#c9b4f3a0" : "#ffefffc4", 1.6);
    ctx.restore();
  }

  function drawMosquito(ctx, x, y, angle, size, flutter) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size, size);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    wing(ctx, 3, 0, 0.94 - flutter * 0.18, true);
    wing(ctx, 1, -3, 0.08 + flutter * 0.19, false);

    mark(ctx, "M -12 11 Q -17 25 -29 22 L -39 29 M -1 13 L -1 27 L 9 33 M 6 10 L 15 20 L 25 21", "#342742", 3.2);
    mark(ctx, "M -12 11 Q -17 25 -29 22 L -39 29 M -1 13 L -1 27 L 9 33 M 6 10 L 15 20 L 25 21", "#8770aa", 1.25);

    const abdomen = new Path2D("M 4 -7 C -13 -15 -32 -9 -43 2 Q -54 12 -43 18 C -26 25 -6 16 4 5 Z");
    const color = ctx.createLinearGradient(0, -11, 0, 21);
    color.addColorStop(0, "#f4ff9d");
    color.addColorStop(0.59, "#ccee65");
    color.addColorStop(1, "#8ba938");
    ctx.fillStyle = color;
    ctx.fill(abdomen);
    ctx.save();
    ctx.clip(abdomen);
    ctx.fillStyle = "#514e2a";
    ctx.fill(new Path2D("M -38 -5 Q -34 10 -23 23 L -31 25 Q -41 14 -46 -2 Z M -23 -12 Q -20 3 -11 18 L -19 21 Q -30 6 -31 -10 Z"));
    mark(ctx, "M -42 6 Q -31 -5 -11 -6", "#fbffb0c7", 1.9);
    ctx.restore();
    ctx.strokeStyle = "#35283e";
    ctx.lineWidth = 3;
    ctx.stroke(abdomen);

    mark(ctx, "M 22 5 Q 36 8 48 2 L 53 -2", "#30243e", 3.4);
    mark(ctx, "M 27 5 Q 40 6 48 2", "#e7f498", 1.25);
    mark(ctx, "M 7 -10 Q 1 -22 -8 -20 M 16 -11 Q 19 -22 26 -21", "#372744", 3.4);
    oval(ctx, -8, -20, 2.4, 2.4, 0, "#eccdf9", "#372744", 1.4);
    oval(ctx, 26, -21, 2.4, 2.4, 0, "#eccdf9", "#372744", 1.4);
    oval(ctx, 2, 1, 14, 13, -0.06, "#adcb53", "#35283e", 2.7);
    oval(ctx, 14, -1, 15, 14, 0.16, "#d5f372", "#35283e", 2.8);
    oval(ctx, 22, -4, 7.8, 8.5, 0.2, "#fff7e9", "#483750", 1.9);
    oval(ctx, 25, -3.5, 3.3, 4.8, 0.08, "#332842");
    oval(ctx, 25.9, -5.4, 1.08, 1.08, 0, "#fffdf4");
    oval(ctx, 18, 7, 3.2, 1.6, -0.16, "#fcab8b");
    mark(ctx, "M 8 6 Q 9 8 12 8", "#5d4d3c", 1.45);
    ctx.restore();
  }

  function random(seed) {
    let state = seed;
    return () => {
      state = (1664525 * state + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function drawBackground(ctx, width, height, intro) {
    const color = ctx.createLinearGradient(0, 0, width * 0.78, height);
    color.addColorStop(0, "#251b34");
    color.addColorStop(0.55, intro ? "#2b203b" : "#21192f");
    color.addColorStop(1, "#181221");
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);

    const glowX = width * (intro && width > height ? 0.72 : 0.53);
    const glow = ctx.createRadialGradient(glowX, height * 0.5, 0, glowX, height * 0.5, Math.max(width, height) * 0.62);
    glow.addColorStop(0, intro ? "#67427685" : "#59416c45");
    glow.addColorStop(1, "#35254200");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    const rnd = random(77);
    for (let y = 17; y < height; y += 22) {
      for (let x = 17; x < width; x += 22) {
        ctx.fillStyle = rnd() > 0.94 ? "#c393e556" : "#ae89d326";
        ctx.fillRect(x, y, 1.35, 1.35);
      }
    }
  }

  function sparkle(ctx, x, y, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    ctx.fillStyle = color;
    ctx.fill(new Path2D("M 0 -1 Q 0.13 -0.17 0.76 0 Q 0.13 0.17 0 1 Q -0.13 0.17 -0.76 0 Q -0.13 -0.17 0 -1 Z"));
    ctx.restore();
  }

  function drawIntro(ctx, width, height, stacked, seconds) {
    const size = stacked ? Math.min(width / 365, height / 595, 1.6) : Math.min(width / 830, height / 475, 1.62);
    const x = stacked ? width * 0.51 : width * 0.735;
    const y = stacked ? height * 0.60 : height * 0.51;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);

    const haze = ctx.createRadialGradient(5, 10, 0, 5, 10, 200);
    haze.addColorStop(0, "#ae77a649");
    haze.addColorStop(1, "#ae77a600");
    oval(ctx, 0, 0, 200, 170, -0.3, haze);
    oval(ctx, 0, 1, 132, 104, -0.57, "#5a43642e", "#cba4e04b", 1.15);
    ctx.setLineDash([3, 7]);
    oval(ctx, 0, 1, 155, 118, -0.57, "#0000", "#d9b1ea49", 1.15);
    ctx.setLineDash([]);
    ctx.lineCap = "round";
    mark(ctx, "M -126 63 C -153 81 -112 109 -70 92 Q -52 85 -41 74", "#d3a5e4a0", 1.6);
    mark(ctx, "M -151 33 L -124 20 M -144 47 L -109 29 M 109 -118 L 126 -136 M 119 -102 L 148 -121", "#b78bcea0", 1.7);
    sparkle(ctx, -108, -66, 14, "#e6fba4");
    sparkle(ctx, 128, 56, 15, "#d8b5ed");
    sparkle(ctx, 112, 80, 7, "#f6ccbc");
    sparkle(ctx, -69, -101, 7, "#dfc5fa");
    sparkle(ctx, -31, 101, 6, "#d8f57c");
    sparkle(ctx, 24, -124, 5, "#f1c4dd");
    oval(ctx, -144, -14, 2, 2, 0, "#fde2d6aa");
    oval(ctx, 143, 6, 2.25, 2.25, 0, "#ece1ffc0");
    oval(ctx, 62, 99, 2, 2, 0, "#ece1ff8c");

    const bob = Math.sin(seconds * 2.8) * 3.5;
    drawHand(ctx, 69, -43 - bob * 0.35, -2.37, 1.78);
    drawMosquito(ctx, -39, 39 + bob, -0.36, 1.86, Math.sin(seconds * 41));
    ctx.restore();
  }

  return { handShape, handOutline, drawHand, drawMosquito, drawBackground, drawIntro };
})();