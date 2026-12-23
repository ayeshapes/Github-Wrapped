export type PrismTheme = 'dark' | 'light';

type Vec3 = [number, number, number];
type Rgb = [number, number, number];
type Vertex = Vec3;
type PaletteRole =
  | 'caseTop'
  | 'gray'
  | 'rose'
  | 'deep'
  | 'acrylicTop'
  | 'well'
  | 'rail'
  | 'railSide'
  | 'tagPink'
  | 'tagPinkSide'
  | 'tagMid'
  | 'tagMidSide'
  | 'tagSoft'
  | 'tagSoftSide'
  | 'tagEnd'
  | 'tagEndSide'
  | 'tick'
  | 'tickSide'
  | 'ledSide'
  | 'tile0Top'
  | 'tile0Side'
  | 'tile1Top'
  | 'tile1Side'
  | 'tile2Top'
  | 'tile2Side'
  | 'tile3Top'
  | 'tile3Side'
  | 'tile4Top'
  | 'tile4Side';

type Face = {
  vertices: Vertex[];
  colorKey: PaletteRole;
  colorIndex?: number;
  pulse: number;
  surface: number;
  layer: number;
  // Normalized piano-key coordinates (w/51, d/6), or [-1, -1] for rigid chassis geometry.
  key: [number, number];
  fallback?: Vertex[] | false;
};

export const VIEW = { width: 880, height: 596, focal: 1140, distance: 15.1, rise: 10 };
export const REST = { pitch: -0.31, yaw: -0.34, roll: 0.14, lift: 0 };
const add = (a: number, b: number, n: number) => a + (b - a) * n;

function rgb(hex: number): Rgb {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

// Refined obsidian-plum anodized chassis + high-contrast rose keycaps.
const DARK_PALETTE = {
  caseTop: [0x6b3e58, 0x452b3f, 0x352030, 0x26161f, 0x362332, 0x342330, 0x5c3c54, 0x6f4b61],
  gray: [0x886174, 0x5f3e54, 0x4e3545, 0x34232f, 0x402d39, 0x32222d, 0x604659, 0x66495f],
  rose: [0xffb4d5, 0xe83e8c, 0xc82d74, 0x5f2144, 0xa8336c, 0x7e5472, 0xd46095, 0xfb7eb6],
  deep: [0x583249, 0x2f1f2c, 0x2e1b28, 0x1f141c, 0x2e1e29, 0x21151e, 0x34222f, 0x3c2937],
  acrylicTop: 0x221620,
  well: 0x160d15,
  rail: 0x784260,
  railSide: 0x492a3d,
  tagPink: 0xe83e8c,
  tagPinkSide: 0x762f58,
  tagMid: 0xa35a7d,
  tagMidSide: 0x6b3a54,
  tagSoft: 0x6f475c,
  tagSoftSide: 0x562f45,
  tagEnd: 0xd06296,
  tagEndSide: 0x733850,
  tick: 0x875d76,
  tickSide: 0x4c3444,
  ledSide: 0x361c2e,
  tile0Top: 0x3e2736,
  tile0Side: 0x20151e,
  tile1Top: 0x704462,
  tile1Side: 0x3c2336,
  tile2Top: 0xa54f7a,
  tile2Side: 0x622b49,
  tile3Top: 0xd44b8d,
  tile3Side: 0x8f295c,
  tile4Top: 0xff8ec2,
  tile4Side: 0xb83177,
};

// Light studio edition: satin pearl ceramic chassis with berry-magenta tactile keys.
const LIGHT_PALETTE = {
  caseTop: [0xfaf0f5, 0xe8cfdc, 0xdcc0cf, 0xc7a2b5, 0xdcc0cf, 0xe5cbd8, 0xf4e3ec, 0xfff5fa],
  gray: [0xf0dfe7, 0xd8bdcb, 0xc9a8b8, 0xb690a4, 0xc6a5b6, 0xd3b7c5, 0xe9d4df, 0xf5e8ee],
  rose: [0xf57eb3, 0xc72b73, 0xa0195a, 0x6b0f3b, 0xb52467, 0xdc84ad, 0xd93f87, 0xe95f9e],
  deep: [0xdcc2cf, 0xc3a0b2, 0xb790a5, 0x9e768b, 0xb38fa2, 0xbda0b0, 0xd2b5c5, 0xe2cdd8],
  acrylicTop: 0xfcf4f8,
  well: 0xebd9e3,
  rail: 0xc99fb4,
  railSide: 0x986d83,
  tagPink: 0xa0195a,
  tagPinkSide: 0x6d0f3c,
  tagMid: 0xc7608f,
  tagMidSide: 0x8e355e,
  tagSoft: 0xd1a2b8,
  tagSoftSide: 0xa3758b,
  tagEnd: 0xc22b71,
  tagEndSide: 0x7b1445,
  tick: 0x9c7288,
  tickSide: 0x765165,
  ledSide: 0x7a4762,
  tile0Top: 0xe6d2dc,
  tile0Side: 0xc8adb9,
  tile1Top: 0xf3b3d0,
  tile1Side: 0xc7779c,
  tile2Top: 0xe571a7,
  tile2Side: 0xb03f74,
  tile3Top: 0xc62971,
  tile3Side: 0x8b164e,
  tile4Top: 0x941251,
  tile4Side: 0x5d0932,
};

const PALETTES = { dark: DARK_PALETTE, light: LIGHT_PALETTE } as const;
const NO_KEY: [number, number] = [-1, -1];

function colorFor(face: Face, theme: PrismTheme): number {
  const value = PALETTES[theme][face.colorKey];
  return Array.isArray(value) ? value[face.colorIndex ?? 0] : value;
}

function loop(w: number, h: number, c: number, z: number, dx = 0, dy = 0): Vec3[] {
  const x = w / 2;
  const y = h / 2;
  return [
    [-x + c, -y, z],
    [x - c, -y, z],
    [x, -y + c, z],
    [x, y - c, z],
    [x - c, y, z],
    [-x + c, y, z],
    [-x, y - c, z],
    [-x, -y + c, z],
  ].map(([a, b, t]) => [a + dx, b + dy, t]);
}

function facets(
  faces: Face[],
  ring: Vec3[],
  next: Vec3[],
  colorKey: 'caseTop' | 'gray' | 'rose' | 'deep' | 'pair',
  pulse: number,
  layer: number,
  key: [number, number],
  pair?: [PaletteRole, PaletteRole],
) {
  ring.forEach((pt, i) => {
    const j = (i + 1) % ring.length;
    const role =
      colorKey === 'pair' && pair
        ? i === 1 || i === 2 || i === 3
          ? pair[0]
          : pair[1]
        : (colorKey as PaletteRole);
    faces.push({
      vertices: [pt, ring[j], next[j], next[i]],
      colorKey: role,
      colorIndex: colorKey === 'pair' ? undefined : i,
      pulse,
      surface: 0,
      layer,
      key,
      fallback: layer === 1 && i !== 0 && i !== 2 ? false : undefined,
    });
  });
}

export const FACES: Face[] = [];
const chamber = [
  loop(9.79, 3.67, 0.16, -0.68),
  loop(10.16, 3.98, 0.24, -0.52),
  loop(10.16, 3.98, 0.24, -0.36),
  loop(10.04, 3.9, 0.21, -0.32),
  loop(10.15, 3.97, 0.23, -0.28),
  loop(10.15, 3.97, 0.23, -0.217),
  loop(10.06, 3.91, 0.22, -0.196),
  loop(10.12, 3.95, 0.22, 0.32),
  loop(9.99, 3.82, 0.2, 0.423),
  loop(9.9, 3.725, 0.18, 0.45),
];
const chamberRoles: ('deep' | 'gray' | 'rose' | 'caseTop')[] = [
  'deep',
  'gray',
  'deep',
  'gray',
  'rose',
  'deep',
  'caseTop',
  'rose',
  'gray',
];
chamber
  .slice(0, -1)
  .forEach((ring, i) => facets(FACES, ring, chamber[i + 1], chamberRoles[i], 0, 0, NO_KEY));
FACES.push({
  vertices: chamber[chamber.length - 1],
  colorKey: 'acrylicTop',
  pulse: 0,
  surface: 1,
  layer: 0,
  key: NO_KEY,
});

function box(
  x: number,
  y: number,
  w: number,
  h: number,
  z: number,
  rise: number,
  top: PaletteRole,
  side: PaletteRole,
  pulse = 0,
  key: [number, number] = NO_KEY,
) {
  const inset = Math.min(0.017, w / 5, h / 5);
  const corner = Math.min(0.028, w / 4, h / 4);
  const base = loop(w, h, corner, z, x, y);
  const upper = loop(w - inset, h - inset, corner * 0.72, z + rise, x, y);
  facets(FACES, base, upper, 'pair', pulse * 0.6, 1, key, [top, side]);
  const a = (w - inset) / 2;
  const b = (h - inset) / 2;
  const flat: Vec3[] = [
    [x - a, y - b, z + rise],
    [x + a, y - b, z + rise],
    [x + a, y + b, z + rise],
    [x - a, y + b, z + rise],
  ];
  FACES.push({
    vertices: upper,
    colorKey: top,
    pulse,
    surface: 0,
    layer: 1,
    key,
    fallback: flat,
  });
}

// Shallow recessed keybed well + top/bottom guide rails + indicator ticks.
const well = loop(9.14, 1.94, 0.11, 0.453, 0, -0.08);
FACES.push({ vertices: well, colorKey: 'well', pulse: 0, surface: 2, layer: 0, key: NO_KEY });
box(-0.07, 1.13, 8.94, 0.024, 0.455, 0.005, 'rail', 'railSide');
box(-0.07, -1.26, 8.94, 0.024, 0.455, 0.005, 'rail', 'railSide');
box(-4.36, 1.5, 0.34, 0.04, 0.455, 0.008, 'tagPink', 'tagPinkSide');
box(-3.82, 1.5, 0.49, 0.04, 0.455, 0.008, 'tagMid', 'tagMidSide');
box(-3.11, 1.5, 0.7, 0.04, 0.455, 0.008, 'tagSoft', 'tagSoftSide');
box(4.34, 1.48, 0.34, 0.055, 0.455, 0.012, 'tagEnd', 'tagEndSide', 0.65);

const legendRoles: PaletteRole[] = ['tile1Top', 'tile2Top', 'tile3Top', 'tile4Top'];
for (let i = 0; i < 4; i++) {
  box(-4.39 + i * 0.22, -1.53, 0.16, 0.052, 0.46, 0.01, legendRoles[i], 'ledSide');
  box(3.96 + i * 0.145, -1.55, 0.036, 0.15, 0.46, 0.014, 'tick', 'tickSide');
}

function level(w: number, d: number) {
  const pulse =
    0.89 * Math.exp(-((w - 8) ** 2) / 19) +
    1.05 * Math.exp(-((w - 22) ** 2) / 67) +
    1.36 * Math.exp(-((w - 38) ** 2) / 57) +
    0.77 * Math.exp(-((w - 49) ** 2) / 7);
  const drift = Math.sin((w + 3) * 16.717 + d * 33.35) * 41758.5453;
  const noise = drift - Math.floor(drift);
  return Math.min(4, Math.max(0, Math.floor(pulse * 2.0 + noise * 3.3 - (d > 4 ? 1.67 : 0.55))));
}

const tileKeys: [PaletteRole, PaletteRole][] = [
  ['tile0Top', 'tile0Side'],
  ['tile1Top', 'tile1Side'],
  ['tile2Top', 'tile2Side'],
  ['tile3Top', 'tile3Side'],
  ['tile4Top', 'tile4Side'],
];

// Give every key a deep skirt seated below z=0.453 so lifting it never exposes an air gap.
for (let w = 0; w < 52; w++) {
  if (w % 4 === 0 || w === 51) {
    box((w - 25.5) * 0.167, -1.145, 0.022, 0.088, 0.456, 0.008, 'tick', 'tickSide');
  }
  for (let d = 0; d < 7; d++) {
    const l = level(w, d);
    const [top, side] = tileKeys[l];
    const baseHeight = 0.11;
    const capRise = 0.032 + l * 0.038;
    box(
      (w - 25.5) * 0.167,
      (3 - d) * 0.194 - 0.066,
      0.141,
      0.151,
      0.457 - baseHeight,
      baseHeight + capRise,
      top,
      side,
      (l + 1) / 5,
      [w / 51, d / 6],
    );
  }
}

// X followed by Y followed by Z, column-major for WebGL.
export function rotation(pitch: number, yaw: number, roll: number): Float32Array {
  const a = Math.cos(pitch),
    b = Math.sin(pitch);
  const c = Math.cos(yaw),
    d = Math.sin(yaw);
  const e = Math.cos(roll),
    f = Math.sin(roll);
  return new Float32Array([
    e * c,
    f * c,
    -d,
    e * d * b - f * a,
    f * d * b + e * a,
    c * b,
    e * d * a + f * b,
    f * d * a - e * b,
    c * a,
  ]);
}

function project(p: Vec3, m: Float32Array) {
  const x = m[0] * p[0] + m[3] * p[1] + m[6] * p[2];
  const y = m[1] * p[0] + m[4] * p[1] + m[7] * p[2];
  const z = m[2] * p[0] + m[5] * p[1] + m[8] * p[2];
  const scale = VIEW.focal / (VIEW.distance - z);
  return [VIEW.width / 2 + x * scale, VIEW.height / 2 - y * scale - VIEW.rise, z];
}

// Pre-project resting pose for SSR / no WebGL / reduced motion.
export function stillPaths(theme: PrismTheme = 'dark') {
  const view = rotation(REST.pitch, REST.yaw, REST.roll);
  const shell: { color: string; d: string; depth: number }[] = [];
  const tiles = new Map<string, string>();
  for (const face of FACES) {
    if (face.fallback === false) continue;
    const p = (face.fallback ?? face.vertices).map((v) => project(v, view));
    const a = p[0],
      b = p[1],
      c = p[2];
    const winding = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (winding >= 0) continue;
    const r = rgb(colorFor(face, theme)).map((n) => Math.round(n * 255));
    const color = face.surface === 1 ? 'acrylic' : `rgb(${r.join(',')})`;
    const d =
      p.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('') + 'Z';
    if (face.layer === 0) {
      const depth = face.surface ? 99 + face.surface : p.reduce((n, v) => n + v[2], 0) / p.length;
      shell.push({ color, d, depth });
    } else {
      tiles.set(color, (tiles.get(color) ?? '') + d);
    }
  }
  return [
    ...shell.sort((a, b) => a.depth - b.depth),
    ...Array.from(tiles, ([color, d]) => ({ color, d })),
  ];
}

// Vertex stride = 10 floats: position(3), color(3), material(2), keyUV(2).
export function vertexData(theme: PrismTheme = 'dark') {
  const output: number[] = [];
  for (const face of FACES) {
    const { vertices, pulse, surface, key } = face;
    const color = rgb(colorFor(face, theme));
    for (let i = 1; i < vertices.length - 1; i++) {
      for (const vertex of [vertices[0], vertices[i], vertices[i + 1]]) {
        output.push(...vertex, ...color, pulse, surface, key[0], key[1]);
      }
    }
  }
  return new Float32Array(output);
}

export const mix = add;
