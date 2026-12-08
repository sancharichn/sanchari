/**
 * Photo-to-artwork styles for the calendar, worked out in the browser on the photo's pixels: nothing is
 * uploaded and nothing is paid for. The pixel functions are plain loops over RGBA arrays so they can be tested.
 */
export type ArtStyle = "original" | "sketch" | "watercolour" | "poster" | "cartoon" | "duotone";

export const ART_STYLES: { value: ArtStyle; label: string }[] = [
  { value: "original", label: "Original photo" },
  { value: "sketch", label: "Pencil sketch" },
  { value: "watercolour", label: "Watercolour" },
  { value: "poster", label: "Poster" },
  { value: "cartoon", label: "Cartoon" },
  { value: "duotone", label: "Sanchari duotone" },
];

type Pixels = Uint8ClampedArray;

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

/** Grey values (0–255) of an RGBA buffer. */
export function greys(px: Pixels): Float32Array {
  const out = new Float32Array(px.length / 4);
  for (let i = 0, j = 0; i < px.length; i += 4, j++) out[j] = luma(px[i], px[i + 1], px[i + 2]);
  return out;
}

/** A fast blur of a single-channel image: three box passes, each way. */
export function blurChannel(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  if (radius < 1) return src.slice();
  let a = src.slice();
  let b = new Float32Array(a.length);
  const pass = (from: Float32Array, to: Float32Array, horizontal: boolean) => {
    const outer = horizontal ? h : w;
    const inner = horizontal ? w : h;
    const at = (o: number, i: number) => (horizontal ? o * w + i : i * w + o);
    const span = radius * 2 + 1;
    for (let o = 0; o < outer; o++) {
      let sum = 0;
      for (let k = -radius; k <= radius; k++) sum += from[at(o, Math.min(inner - 1, Math.max(0, k)))];
      for (let i = 0; i < inner; i++) {
        to[at(o, i)] = sum / span;
        sum += from[at(o, Math.min(inner - 1, i + radius + 1))] - from[at(o, Math.max(0, i - radius))];
      }
    }
  };
  for (let n = 0; n < 3; n++) {
    pass(a, b, true);
    pass(b, a, false);
  }
  b = a;
  return b;
}

function blurRgb(px: Pixels, w: number, h: number, radius: number): Pixels {
  const out = new Uint8ClampedArray(px);
  for (let c = 0; c < 3; c++) {
    const ch = new Float32Array(w * h);
    for (let i = 0, j = c; i < ch.length; i++, j += 4) ch[i] = px[j];
    const blurred = blurChannel(ch, w, h, radius);
    for (let i = 0, j = c; i < ch.length; i++, j += 4) out[j] = blurred[i];
  }
  return out;
}

/** Rounds each colour to a few levels, like screen-printed posters. */
export function posterize(px: Pixels, levels: number): Pixels {
  const out = new Uint8ClampedArray(px);
  const step = 255 / (levels - 1);
  for (let i = 0; i < out.length; i += 4)
    for (let c = 0; c < 3; c++) out[i + c] = Math.round(Math.round(px[i + c] / step) * step);
  return out;
}

/** Saturation and contrast: 1 leaves the colour as it is. */
export function punch(px: Pixels, saturation: number, contrast: number): Pixels {
  const out = new Uint8ClampedArray(px);
  for (let i = 0; i < out.length; i += 4) {
    const y = luma(px[i], px[i + 1], px[i + 2]);
    for (let c = 0; c < 3; c++) out[i + c] = clamp((y + (px[i + c] - y) * saturation - 128) * contrast + 128);
  }
  return out;
}

/** Pencil sketch: the grey photo "colour-dodged" with its own blurred negative, so only edges stay dark. */
export function sketch(px: Pixels, w: number, h: number): Pixels {
  const grey = greys(px);
  const inverted = grey.map((v) => 255 - v);
  const soft = blurChannel(inverted, w, h, Math.max(2, Math.round(Math.min(w, h) / 140)));
  const out = new Uint8ClampedArray(px.length);
  for (let i = 0, j = 0; j < grey.length; i += 4, j++) {
    const dodge = soft[j] >= 255 ? 255 : Math.min(255, (grey[j] * 255) / (255 - soft[j]));
    const v = clamp((255 - (255 - dodge) * 2.4) * 0.97); // firmer pencil on slightly warm paper
    out[i] = clamp(v - 4);
    out[i + 1] = clamp(v - 2);
    out[i + 2] = v;
    out[i + 3] = 255;
  }
  return out;
}

/** Edge strength (0–255) from the grey image, for cartoon outlines. */
export function edges(grey: Float32Array, w: number, h: number): Float32Array {
  const out = new Float32Array(grey.length);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = -grey[i - w - 1] - 2 * grey[i - 1] - grey[i + w - 1] + grey[i - w + 1] + 2 * grey[i + 1] + grey[i + w + 1];
      const gy = -grey[i - w - 1] - 2 * grey[i - w] - grey[i - w + 1] + grey[i + w - 1] + 2 * grey[i + w] + grey[i + w + 1];
      out[i] = Math.min(255, Math.hypot(gx, gy) / 4);
    }
  return out;
}

/** Cartoon: smooth flat colours with bold dark outlines. */
export function cartoon(px: Pixels, w: number, h: number): Pixels {
  const scale = Math.max(1, Math.round(Math.min(w, h) / 500));
  const flat = posterize(punch(blurRgb(px, w, h, scale), 1.45, 1.12), 8);
  const lines = blurChannel(edges(blurChannel(greys(px), w, h, scale), w, h), w, h, 1);
  const out = new Uint8ClampedArray(flat);
  for (let i = 0, j = 0; j < lines.length; i += 4, j++) {
    if (lines[j] > 20) {
      const k = Math.max(0.05, 1 - (lines[j] - 20) / 24);
      out[i] *= k;
      out[i + 1] *= k;
      out[i + 2] *= k;
    }
  }
  return out;
}

/** Watercolour: soft, bleeding colour washes with darker pooled edges on grainy paper. */
export function watercolour(px: Pixels, w: number, h: number, seed = 7): Pixels {
  const scale = Math.max(1, Math.round(Math.min(w, h) / 400));
  const soft = posterize(punch(blurRgb(px, w, h, scale), 1.35, 1.0), 14);
  const pooled = blurChannel(edges(greys(soft), w, h), w, h, scale);
  // Paper fibres: random grain, blurred a little so it reads as texture, not noise.
  let r = seed;
  const grainRaw = new Float32Array(w * h);
  for (let j = 0; j < grainRaw.length; j++) grainRaw[j] = ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff - 0.5) * 40;
  const grain = blurChannel(grainRaw, w, h, scale);
  const out = new Uint8ClampedArray(soft.length);
  for (let i = 0, j = 0; j < grain.length; i += 4, j++) {
    const edge = Math.min(1, pooled[j] / 60) * 0.35;
    for (let c = 0; c < 3; c++) {
      // Lighten towards warm paper, then darken where colours meet.
      const paper = [252, 248, 238][c];
      const washed = soft[i + c] + (paper - soft[i + c]) * 0.14;
      out[i + c] = clamp(washed * (1 - edge) + grain[j]);
    }
    out[i + 3] = 255;
  }
  return out;
}

/** Duotone in Sanchari's colours: deep lagoon for shadows, warm gold for highlights. */
export function duotone(px: Pixels, dark = [12, 52, 51], light = [246, 214, 128]): Pixels {
  const out = new Uint8ClampedArray(px.length);
  for (let i = 0; i < px.length; i += 4) {
    const t = Math.pow(luma(px[i], px[i + 1], px[i + 2]) / 255, 0.9);
    for (let c = 0; c < 3; c++) out[i + c] = dark[c] + (light[c] - dark[c]) * t;
    out[i + 3] = 255;
  }
  return out;
}

export function applyArt(style: ArtStyle, px: Pixels, w: number, h: number): Pixels {
  switch (style) {
    case "sketch":
      return sketch(px, w, h);
    case "watercolour":
      return watercolour(px, w, h);
    case "poster":
      return posterize(punch(px, 1.6, 1.2), 5);
    case "cartoon":
      return cartoon(px, w, h);
    case "duotone":
      return duotone(px);
    default:
      return px;
  }
}
