// The static board and the signal layer use the same 900 × 600 isometric projection.
type Point = [number, number];
type Ink = CanvasRenderingContext2D;
export type Port = "gateway" | "queue" | "prefill";

type Channel = {
  from: Point;
  to: Point;
  lanes: number;
  port: Port;
};

const channels: Channel[] = [
  { from: [0, 391], to: [148, 317], lanes: 3, port: "gateway" },
  { from: [0, 300], to: [95, 252.5], lanes: 1, port: "gateway" },
  { from: [95, 252.5], to: [127, 268.5], lanes: 1, port: "gateway" },
  { from: [225, 317.5], to: [318, 364], lanes: 3, port: "queue" },
  { from: [428, 365], to: [510, 324], lanes: 3, port: "prefill" },
  { from: [416, 413], to: [574, 492], lanes: 1, port: "queue" },
  { from: [574, 492], to: [864, 347], lanes: 1, port: "queue" },
  { from: [690, 322], to: [782, 368], lanes: 2, port: "prefill" },
  { from: [782, 368], to: [900, 309], lanes: 2, port: "prefill" },
  { from: [752, 203], to: [900, 129], lanes: 3, port: "prefill" },
  { from: [382, 96.5], to: [491, 151], lanes: 1, port: "prefill" }
];

function stroke(ctx: Ink, from: Point, to: Point, color: string | CanvasGradient, width: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.lineTo(...to);
  ctx.stroke();
}

// Gradients live in local coordinates. Move the coordinate system with the signal
// instead of allocating gradients at each new position on every animation frame.
function createPalette(ctx: Ink) {
  function dot(color: string) {
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, "#dcffff");
    gradient.addColorStop(.18, color);
    gradient.addColorStop(1, "transparent");
    return gradient;
  }
  function beam(color: string) {
    const gradient = ctx.createLinearGradient(-1, 0, 0, 0);
    gradient.addColorStop(0, "transparent");
    gradient.addColorStop(.62, color);
    gradient.addColorStop(1, "#ffffff");
    return { tail: gradient, dot: dot(color) };
  }
  return {
    signal: beam("#579bff"), waiting: beam("#58e1dc"),
    gateway: dot("#319aff"), queue: dot("#15d2ec"), prefill: dot("#45baff")
  };
}

type Palette = ReturnType<typeof createPalette>;
const palettes = new WeakMap<Ink, Palette>();

function spark(ctx: Ink, x: number, y: number, size: number, gradient: CanvasGradient) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.fillStyle = gradient;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function flow(ctx: Ink, channel: Channel, tick: number, lit: boolean, palette: Palette) {
  const { from: [x, y], to: [u, v], lanes, port } = channel;
  const width = u - x;
  const slope = (v - y) / width;
  const { tail: gradient, dot } = port === "queue" ? palette.waiting : palette.signal;
  for (let i = -lanes; i <= lanes; i++) {
    const speed = 125 + ((i + 4) * 47 % 95);
    const tail = 28 + (i + 4) * 4;
    const head = (tick * speed + x * 29 + (i + 3) * 87) % (width + tail + 76);
    if (head > width + tail) continue;
    const fade = Math.min(1, head / 14, (width + tail - head) / tail);
    ctx.globalAlpha = (lit ? .88 : .54) * fade;
    const x0 = x + head, y0 = y + head * slope + i * 6.6;
    ctx.save();
    ctx.translate(x0, y0);
    ctx.rotate(Math.atan(slope));
    ctx.scale(tail * Math.hypot(1, slope), 1);
    stroke(ctx, [Math.max(-1, -head / tail), 0], [Math.min(0, (width - head) / tail), 0],
      gradient, lit ? 2.4 : 1.35);
    ctx.restore();
    if (head < width) spark(ctx, x0, y0, lit ? 10 : 5, dot);
  }
}

function face(ctx: Ink, points: Point[], fill: string) {
  ctx.beginPath();
  for (const pt of points) ctx.lineTo(...pt);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = .48;
  ctx.strokeStyle = "#c3f2ffe6";
  ctx.stroke();
}

// Reproject the faces of the central 5 × 5 compute blocks as the wave passes.
function core(ctx: Ink, time: number, lit: boolean) {
  for (let u = -2; u <= 2; u++) {
    for (let v = -2; v <= 2; v++) {
      const x = 602 + 10 * (u - v);
      const y = 155 + 5 * (u + v) - Math.sin(u * v) * 1.15;
      const phase = (time * 2.23 + (v - u) * .49 + v * .17);
      const wave = (.5 + Math.cos(phase) * .5) ** 3;
      const h = (lit ? 32 : 17) * wave;
      const project = (a: number, b: number, z: number): Point => [x + a - b, y + (a + b) / 2 - z];
      const d = 4.67;
      const l = project(-d, d, h), f = project(d, d, h), r = project(d, -d, h);
      face(ctx, [l, f, project(d, d, 0), project(-d, d, 0)], "#327cf0");
      face(ctx, [f, r, project(d, -d, 0), project(d, d, 0)], "#1248ae");
      face(ctx, [l, project(-d, -d, h), r, f], `hsl(${207 - 19 * wave} 100% ${64 + 25 * wave}%)`);
    }
  }
}

export function drawFabric(ctx: Ink, time: number, active?: Port) {
  ctx.clearRect(0, 0, 900, 600);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const palette = palettes.get(ctx) ?? createPalette(ctx);
  palettes.set(ctx, palette);
  for (const channel of channels) flow(ctx, channel, time, channel.port === active, palette);
  for (let i = 0; i < 4; i++) {
    const pulse = (.5 + Math.sin(time * 4 - i) * .5) ** 3;
    ctx.globalAlpha = pulse * (active === "gateway" ? .84 : .46);
    const x = 186 + 15 * i - 22.5, y = 216 + (15 * i - 22.5) * .5;
    stroke(ctx, [x - 26, y + 13], [x + 26, y - 13], "#d3ffff", 2);
    spark(ctx, x - 22, y + 11, 14, palette.gateway);
  }
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      const x = 374 + 12 * (i - j);
      const y = 352 + 6 * (i + j) - 6 * (j + 2) - (i === 0 ? 3 : 0);
      ctx.globalAlpha = (.5 + .5 * Math.sin(time * 3.4 + j * .94 - i * .4)) ** 5 * (active === "queue" ? .91 : .6);
      spark(ctx, x, y, 10, palette.queue);
    }
  }
  for (let i = 0; i < 3; i++) {
    const d = 152 - i * 4;
    const y = 278 - i * 26 - 44;
    ctx.globalAlpha = (.5 + .5 * Math.cos(time * 3 - i * .91)) ** 3 * (active === "prefill" ? 1 : .6);
    stroke(ctx, [602 - d, y], [602, y + d / 2], "#8fdfff", 1.6);
    stroke(ctx, [602, y + d / 2], [602 + d, y], "#8fdfff", 1.6);
    spark(ctx, 602, y + d / 2, 12, palette.prefill);
  }
  ctx.restore();
  core(ctx, time, active === "prefill");
}
