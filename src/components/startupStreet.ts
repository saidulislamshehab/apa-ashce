// Camera-space projection keeps the startup independent of Three.js and WebGL.
// Coordinates are in metres. The car looks down -Z. Y points up.
type Context = CanvasRenderingContext2D;
type Point = [number, number];
type Vertex = [number, number, number];
type Paint = string | CanvasGradient;

const tau = Math.PI * 2;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
function ramp(t: number, start: number, end: number) {
  const x = clamp((t - start) / (end - start));
  return x * x * (3 - 2 * x);
}
function gradient(c: Context, y: number, end: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, end);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
function polygon(c: Context, color: Paint, ...points: Point[]) {
  c.beginPath();
  for (const p of points) c.lineTo(...p);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function ellipse(c: Context, x: number, y: number, w: number, h: number, color: Paint) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, tau);
  c.fillStyle = color;
  c.fill();
}
function haze(c: Context, x: number, y: number, w: number, h: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

// Paint once per viewport. Only the camera pan and street-level lights move.
function makeSkyline(width: number, height: number, unit: number) {
  const sky = document.createElement('canvas');
  sky.width = Math.ceil(width + unit * 0.55);
  sky.height = Math.ceil(height * 0.62);
  const c = sky.getContext('2d')!;
  const horizon = height * 0.57;
  c.fillStyle = gradient(c, 0, horizon, '#030811', '#102337', '#463139', '#d84a20');
  c.fillRect(0, 0, sky.width, sky.height);
  haze(c, width * 0.71, horizon * 0.82, unit * 0.5, horizon * 0.87, '#ff6a1eb0');
  c.translate(0, horizon);
  const s = Math.max(unit, Math.min(height * 0.82, width * 1.7)) / 1200;
  c.scale(s, s);
  const span = sky.width / s;
  let seed = 215;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2; i++) {
    for (let x = 0; x < span;) {
      const w = 24 + random() * 61;
      const h = 28 + random() * (i ? 98 : 172);
      c.fillStyle = i ? '#081422' : '#242233';
      c.fillRect(x, -h, w, h + 2);
      c.fillRect(x + 7, -h - 8, 14, 9);
      c.fillRect(x + 6, -h - 24, 1, 26);
      for (let y = -h + 8; y < -4; y += 11) {
        for (let j = 5; j < w - 5; j += 9) {
          if (random() > 0.34) continue;
          c.fillStyle = random() < 0.4 ? '#74a5b865' : '#ffb75b99';
          c.fillRect(x + j, y, 4, 3);
        }
      }
      x += w + random() * 5;
    }
  }
  const mosque = (width / s) * 0.76;
  c.fillStyle = '#08101b';
  c.fillRect(mosque - 70, -137, 140, 144);
  ellipse(c, mosque, -133, 39, 40, '#08101b');
  c.fillRect(mosque - 1, -193, 2, 24);
  for (const dx of [-62, 62]) {
    const x = mosque + dx;
    c.fillRect(x - 6, -217, 12, 115);
    ellipse(c, x, -217, 7, 9, '#08101b');
    c.fillRect(x - 1, -239, 2, 14);
    for (const y of [-204, -181]) {
      c.fillStyle = '#08101b';
      c.fillRect(x - 10, y, 20, 6);
      c.fillStyle = '#ffb251';
      c.fillRect(x - 8, y, 16, 1.4);
    }
    c.fillStyle = '#08101b';
  }
  // Flyover, concrete piers and hanging utility lines.
  c.beginPath();
  c.moveTo(0, -244);
  c.quadraticCurveTo(span * 0.36, -48, span, -81);
  c.strokeStyle = '#09101a';
  c.lineWidth = 28;
  c.stroke();
  c.strokeStyle = '#dd6e3480';
  c.lineWidth = 1.6;
  c.stroke();
  for (let x = 25; x < span; x += 186) {
    const k = x / span;
    const y = -244 + 392 * k - 229 * k * k;
    c.fillStyle = '#070f18';
    c.fillRect(x, y, 13, -y + 6);
    c.fillRect(x - 13, y, 40, 14);
    c.fillRect(x, y - 56, 2, 56);
    c.fillRect(x, y - 56, 16, 2);
    haze(c, x + 16, y - 55, 39, 24, '#ff6c2066');
    c.fillStyle = '#ffd48a';
    c.fillRect(x + 10, y - 56, 9, 3);
  }
  for (let x = -120; x < span; x += 405) {
    c.fillStyle = '#060f19';
    c.fillRect(x, -296, 6, 301);
    c.fillRect(x - 14, -272, 34, 5);
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(x, -277 + 5 * i);
      c.quadraticCurveTo(x + 160, -194 + 11 * i, x + 405, -277 + 5 * i);
      c.strokeStyle = '#07111ada';
      c.lineWidth = 1.5;
      c.stroke();
    }
  }
  return sky;
}

function drawSedan(
  c: Context,
  project: (x: number, y: number, z: number) => Point,
  yaw: number,
  turn: number,
  t: number,
  u: number,
  power: number,
  drift: number,
) {
  const p = project;
  function face(color: Paint, ...corners: Vertex[]) {
    polygon(c, color, ...corners.map((v) => p(...v)));
  }
  function front(color: Paint, x: number, y: number, w: number, h: number, z = -2.26) {
    face(color, [x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]);
  }
  function side(color: Paint, z: number, y: number, l: number, h: number) {
    face(color, [1, y, z], [1, y, z + l], [1, y + h, z + l], [1, y + h, z]);
  }
  const shade = (y: number, end: number, z: number, ...colors: string[]) =>
    gradient(c, p(0, y, z)[1], p(0, end, z)[1], ...colors);
  const dark = '#060910';
  const chrome = '#adb3b1';
  for (const x of [-0.87, 0.87]) front('#06090d', x - 0.131, 0.005, 0.262, 0.34, -1.69);
  // A tapered hood, twin rally stripes and black trim match the menu's old sedan.
  face('#ffa90b', [-1, 0.93, 2.18], [1, 0.93, 2.18], [1, 1.03, 1.38], [-1, 1.03, 1.38]);
  side(shade(0.98, 0.14, 0, '#fff268', '#ef9709', '#ae4605', '#f99104', '#773003'), -2.24, 0.16, 4.49, 0.84);
  face('#f79605', [1, 0.98, -2.25], [0.94, 1.07, -0.91], [0.95, 1.06, 1.49], [1, 0.96, 2.25]);
  side('#411512', 2.07, 0.69, 0.18, 0.18);
  side('#ff361f', 2.09, 0.74, 0.16, 0.08);
  side('#ffd059', -2.23, 0.94, 4.3, 0.032);
  side('#602409', -2.22, 0.62, 4.4, 0.027);
  side('#130f12', -2.23, 0.31, 4.47, 0.072);
  side('#ffd576', -2.23, 0.395, 4.42, 0.014);
  for (const z of [-0.88, 0.21, 1.15]) side('#7b3305', z, 0.35, 0.014, 0.66);
  for (const z of [-0.08, 0.9]) {
    side('#371f11', z, 0.82, 0.2, 0.048);
    side('#ffd560', z, 0.85, 0.19, 0.016);
  }
  // Wheels are projected circles. Front wheels countersteer into the slide.
  for (const z of [1.47, -1.47]) {
    const [x, y] = p(1.015, 0.37, z);
    const r = Math.abs(p(1.015, 0.75, z)[1] - y);
    const visibleAngle = Math.abs(Math.sin(yaw + (z < 0 ? turn : 0))) + 0.035;
    const w = r * Math.min(1, visibleAngle);
    ellipse(c, x, y, w * 1.16, r * 1.17, '#140e0e');
    ellipse(c, x, y, w, r, '#090b0e');
    ellipse(c, x, y, w * 0.77, r * 0.77, '#5a534e');
    ellipse(c, x, y, w * 0.69, r * 0.69, '#0c1119');
    for (let j = 0; j < 8; j++) {
      const a = t * drift * 15 + (j * tau) / 8;
      polygon(
        c,
        '#3b3b3e',
        [x, y],
        [x + Math.cos(a) * w * 0.67, y + Math.sin(a) * r * 0.67],
        [x + Math.cos(a + 0.22) * w * 0.67, y + Math.sin(a + 0.22) * r * 0.67],
      );
    }
    ellipse(c, x, y, w * 0.21, r * 0.21, '#928777');
  }

  face('#f9af18', [0.95, 1.03, -0.97], [0.79, 1.61, -0.41], [0.78, 1.61, 1.01], [0.96, 1.03, 1.56]);
  face('#081119', [0.95, 1.06, -0.87], [0.81, 1.575, -0.36], [0.81, 1.575, 0.94], [0.95, 1.06, 1.38]);
  face('#233342', [0.96, 1.11, -0.86], [0.81, 1.56, -0.35], [0.81, 1.56, 0.93], [0.85, 1.49, 0.97]);
  face('#191920', [0.96, 1.04, 0.14], [0.81, 1.6, 0.16], [0.81, 1.6, 0.23], [0.96, 1.04, 0.23]);
  face('#ffd555', [-0.8, 1.6, -0.41], [0.8, 1.6, -0.41], [0.79, 1.615, 1.02], [-0.79, 1.615, 1.02]);
  face('#ffac09', [-0.97, 1.045, -1.02], [0.97, 1.045, -1.02], [0.8, 1.61, -0.41], [-0.8, 1.61, -0.41]);
  face(
    shade(1.58, 1.03, -0.74, '#050b11', '#112532', '#060d13'),
    [-0.919, 1.06, -1.0],
    [0.919, 1.06, -1.0],
    [0.763, 1.57, -0.43],
    [-0.763, 1.57, -0.43],
  );
  face('#ffffff12', [-0.91, 1.07, -1], [0.15, 1.57, -0.43], [0.72, 1.57, -0.43], [-0.8, 1.07, -1]);
  face('#fff7ba', [-0.8, 1.61, -0.41], [0.8, 1.61, -0.41], [0.76, 1.629, -0.38], [-0.76, 1.629, -0.38]);
  for (const dir of [-1, 1]) {
    front(dark, dir * 0.98 - 0.05, 1.02, 0.1, 0.1, -0.93);
    front('#10151b', dir * 1.065 - 0.119, 1.1, 0.238, 0.114, -0.97);
    front('#ffbc39', dir * 1.065 - 0.119, 1.202, 0.238, 0.012, -0.97);
  }
  face(
    shade(1.06, 0.95, -1.8, '#ffd841', '#ffb304', '#e48406'),
    [-1, 0.97, -2.25],
    [1, 0.97, -2.25],
    [0.97, 1.06, -1.0],
    [-0.97, 1.06, -1.0],
  );
  for (const x of [0.27, 0.39]) {
    const sw = x > 0.3 ? 0.027 : 0.075;
    face('#0b1321', [x, 0.975, -2.25], [x + sw, 0.975, -2.25], [x + sw, 1.07, -1], [x, 1.07, -1]);
  }
  front(shade(0.99, 0.15, -2.26, '#ffda45', '#ffab00', '#e66904', '#f4a20c'), -1, 0.14, 2, 0.835);
  front('#ffed94', -1, 0.952, 2, 0.018);
  front('#221f20', -1, 0.547, 2, 0.363);
  front(dark, -0.975, 0.565, 1.95, 0.324);
  for (let i = 0; i < 6; i++) front(i === 5 ? chrome : '#514940', -0.54, 0.589 + i * 0.052, 1.08, 0.009);
  front(shade(0.55, 0.345, -2.26, '#79726a', '#191a1b', '#08090c'), -1.045, 0.345, 2.09, 0.205, -2.3);
  front('#090d10', -0.76, 0.17, 1.52, 0.14);
  front('#1b1915', -1.02, 0.095, 2.04, 0.048);
  front('#fff3c8', -0.232, 0.266, 0.464, 0.215, -2.32);
  front('#064332', -0.224, 0.274, 0.448, 0.199, -2.325);
  // Affine plate coordinates keep the Bengali lettering legible at an angle.
  const [px, py] = p(-0.22, 0.47, -2.33),
    [rx, ry] = p(0.22, 0.47, -2.33),
    [bx, by] = p(-0.22, 0.28, -2.33);
  c.save();
  c.transform((rx - px) / 160, (ry - py) / 160, (bx - px) / 76, (by - py) / 76, px, py);
  c.fillStyle = '#fff5cc';
  c.font = '700 23px "Hind Siliguri", sans-serif';
  c.textAlign = 'center';
  c.fillText('ঢাকা মেট্রো-গ', 80, 29);
  c.font = '700 34px "Hind Siliguri", sans-serif';
  c.fillText('১২-৪৮৭৬', 80, 64);
  c.restore();
  for (const dir of [-1, 1]) {
    const mid = 0.73 * dir;
    front('#f56204', mid - 0.117, 0.405, 0.234, 0.067, -2.31);
    front('#ff9300', dir * 0.947 - 0.034, 0.594, 0.068, 0.268);
    for (const offset of [-0.091, 0.091]) {
      const x = mid + offset;
      front('#a58e61', x - 0.087, 0.594, 0.174, 0.262);
      front('#ffebb6', x - 0.078, 0.607, 0.156, 0.235);
      for (let n = -3; n < 4; n++) front('#fffef7', x + n * 0.021 - 0.004, 0.61, 0.008, 0.225);
    }
  }
  c.save();
  // Reveal the silhouette as one solid object, without transparent panels.
  c.globalAlpha = 1 - power;
  c.fillStyle = '#000';
  c.fillRect(0, 0, c.canvas.width, c.canvas.height);
  c.globalAlpha = ramp(t, 0.23, 0.94);
  c.globalCompositeOperation = 'lighter';
  for (const dir of [-1, 1]) {
    const [x, y] = p(0.73 * dir, 0.726, -2.27);
    const w = Math.abs(p(0.9 * dir, 0.72, -2.27)[0] - x) * 1.05;
    haze(c, x, y, w * 3.6, w * 2.3, '#ff6e0add');
    haze(c, x, y, w * 1.8, w * 1.2, '#fff1a3ff');
    haze(c, x, y, u * 0.34, u * 0.003, '#ffc14fc7');
    haze(c, x, y, u * 0.23, u * 0.013, '#ff8a1e77');
    const [gx, gy] = p(0.73 * dir, 0, -2.5);
    haze(c, gx, gy + u * 0.065, w * 2.7, u * 0.15, '#ffc16466');
  }
  c.restore();
}

export function createStreetShot(canvas: HTMLCanvasElement, lite: boolean) {
  const c = canvas.getContext('2d', { alpha: false });
  if (!c) throw new Error('Canvas unavailable');
  let width = 0,
    height = 0,
    u = 0;
  let sky: HTMLCanvasElement;
  function resize() {
    const w = window.innerWidth,
      h = window.innerHeight;
    const scale = Math.min(devicePixelRatio || 1, Math.sqrt((lite ? 420000 : 1750000) / (w * h)));
    width = canvas.width = Math.round(w * scale);
    height = canvas.height = Math.round(h * scale);
    u = Math.min(width, height * 1.85);
    sky = makeSkyline(width, height, u);
  }
  resize();
  return (t: number) => {
    if (Math.abs(width / height - innerWidth / innerHeight) > 0.005) resize();
    const drift = ramp(t, 1.44, 2.38);
    const light = ramp(t, 0.23, 1.02);
    const city = ramp(t, 0.88, 1.78);
    const slip = ramp(t, 1.45, 2.93);
    const kick = ramp(t, 1.58, 1.98) * (1 - ramp(t, 2.28, 2.85));
    const yaw = drift * 1.02 - 0.23 * ramp(t, 2.46, 2.95);
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    const depth = 5.52 + 0.53 * ramp(t, 0.15, 1.55) + 3.97 * drift - 2.1 * ramp(t, 2.23, 2.94);
    const focal = u * (1.34 + 0.18 * drift);
    const eye = 1.14 + 0.65 * drift;
    const base = height * 0.51 - u * (0.132 + 0.023 * drift);
    const center =
      width *
      (0.5 +
        0.17 * ramp(t, 1.47, 1.99) -
        0.16 * ramp(t, 1.97, 2.45) -
        1.17 * Math.pow(ramp(t, 2.31, 3.04), 2));
    const project = (x: number, y: number, z: number): Point => {
      const scale = focal / (depth + cos * z - sin * x);
      return [center + (x * cos + z * sin) * scale, base + (eye - y) * scale];
    };
    c.fillStyle = '#000';
    c.fillRect(0, 0, width, height);
    c.save();
    c.translate(Math.sin(t * 79) * kick * u * 0.002, Math.sin(t * 49) * u * 0.003 * kick);
    c.globalAlpha = ramp(t, 0.74, 1.42);
    c.drawImage(sky, -u * 0.52 * (1 - slip), 0);
    const road = height * 0.56;
    c.fillStyle = gradient(c, road, height, '#283542', '#0e151e', '#070910', '#020407');
    c.fillRect(0, road, width, height - road);
    haze(c, width * 0.35, road, width * 0.48, height * 0.2, '#ee4a1344');
    for (let i = 0; i < 56; i++) {
      const x = (((i * 0.618 + slip * 0.74) % 1.24) - 0.1) * width;
      const y = road + (i % 11) * height * 0.034;
      c.fillStyle = i % 4 ? '#bccafa14' : '#f57b183b';
      c.fillRect(x, y, u * (0.016 + kick * 0.16), u * 0.0014);
    }
    for (let i = 0; i < 9; i++) {
      const x = (((i * 0.17 + slip * 0.92) % 1.6) - 0.42) * width;
      c.fillStyle = '#fccc6859';
      c.fillRect(x, height * 0.84, u * 0.09, height * 0.01);
    }
    c.fillStyle = '#091019';
    c.fillRect(0, road - u * 0.037, width, u * 0.038);
    c.fillStyle = '#f5ab56';
    c.fillRect(0, road - u * 0.038, width, u * 0.0014);
    for (let i = 0; i < 14; i++) {
      const x = (((i * 0.091 + slip * 0.83) % 1.25) - 0.14) * width;
      haze(c, x, road - u * 0.014, u * (0.013 + 0.1 * kick), u * 0.006, '#ff291ce6');
    }
    c.globalAlpha = light;
    const [fx, fy] = project(0, 0, -2.3);
    const [rx, ry] = project(1, 0, 1.65);
    haze(c, fx, fy + u * 0.006, u * 0.42, u * 0.12, '#ffb25748');
    polygon(
      c,
      '#010409eb',
      project(-1.07, 0, -2.42),
      project(1.07, 0, -2.42),
      project(1.07, 0, 2.37),
      project(-1.07, 0, 2.37),
    );
    // Low, widening tire plume and a streaked tail-light reflection.
    const tail = project(1, 0.78, 2.25);
    if (drift > 0) {
      c.globalAlpha = kick;
      const trail = c.createLinearGradient(tail[0], 0, tail[0] + u * 0.66, 0);
      trail.addColorStop(0, '#ff351a');
      trail.addColorStop(1, '#dc102000');
      for (let i = 0; i < 3; i++) {
        const [x, y] = tail;
        const h = y + i * u * 0.007;
        polygon(
          c,
          trail,
          [x, h],
          [x + u * 0.66, h - u * 0.052],
          [x + u * 0.66, h - u * 0.036],
          [x, h + u * 0.004],
        );
      }
      haze(c, rx, ry, u * 0.35, u * 0.047, '#ff351f6b');
    }
    for (let i = 0; i < (lite ? 9 : 22); i++) {
      const age = (t * 0.55 + i * 0.618) % 1;
      const x =
        drift > 0.03 ? rx + age * u * 0.61 : width * (i % 2 ? 0.79 : 0.21) + Math.sin(t + i) * u * 0.17;
      const y = (drift > 0.03 ? ry : fy) - age * u * (0.04 + (0.11 * (i % 3)) / 2);
      const r = u * (0.05 + age * 0.17);
      c.globalAlpha = light * Math.sin(age * Math.PI) * (0.15 + 0.4 * kick);
      haze(c, x, y, r, r * 0.8, i % 3 ? '#a4bccc84' : '#ffe5d78d');
    }
    c.globalAlpha = 1;
    drawSedan(c, project, yaw, 0.32 * kick, t, u, light * (0.025 + 0.975 * city), drift);
    c.globalAlpha = light;
    // Before the key light reaches the body, let the lamps emerge from black.
    if (city < 1) {
      c.globalAlpha = light * (1 - city);
      for (const dir of [-1, 1]) {
        const [x, y] = project(0.73 * dir, 0.73, -2.27);
        const w = Math.abs(project(0.9 * dir, 0.73, -2.27)[0] - x);
        haze(c, x, y, w * 3, w * 2, '#ff8b2377');
        haze(c, x, y, w * 1.5, w * 0.76, '#fffbbcbb');
      }
    }
    // Backlit mist rolls over the sill before blowing away from the rear axle.
    for (let i = 0; i < (lite ? 5 : 12); i++) {
      const age = (t * 0.58 + i * 0.618) % 1;
      const x =
        drift < 0.03 ? width * (i % 2 ? 0.18 : 0.82) + Math.sin(t + i) * u * 0.12 : rx + age * u * 0.32;
      const y = (drift < 0.03 ? fy : ry) - (0.008 + age * 0.11) * u;
      const r = u * (0.052 + age * 0.13);
      c.globalAlpha = light * Math.sin(Math.PI * age) * (0.11 * (1 - city) + 0.29 * kick);
      haze(c, x, y, r, r * 0.65, i % 2 ? '#f1d6b59c' : '#c1d9ffba');
    }
    if (t > 1.83) {
      c.globalAlpha = kick;
      for (let i = 0; i < (lite ? 15 : 46); i++) {
        const age = (i * 0.71 + t * 1.94) % 1;
        const x = rx + (age * 0.52 - 0.035) * u;
        const y = ry - u * (0.005 + age * (1 - age) * (0.07 + (0.28 * (i % 7)) / 7));
        polygon(
          c,
          i % 3 ? '#ff7b16' : '#ffe39b',
          [x, y],
          [x + u * 0.026, y + u * 0.015 * (age - 0.5)],
          [x, y + u * 0.002],
        );
      }
      // Foreground shutter streaks sell the lateral velocity as the car passes.
      c.globalAlpha = ramp(t, 2.49, 2.84);
      for (let i = 0; i < 17; i++) {
        const x = width * (((i * 0.23 + (3 - t) * 2.5) % 1.55) - 0.35);
        const y = height * (0.34 + 0.025 * i);
        haze(c, x, y, u * 0.39, u * (i % 3 ? 0.002 : 0.016), i % 4 ? '#ff1628b3' : '#ff822487');
      }
    }
    c.restore();
    // Approximate the shutter exposure with two trailing samples only on
    // the high-speed exit. The Bengali wordmark is a separate sharp layer.
    if (!lite && t > 2.4 && t < 2.86) {
      const offset = u * 0.009 * ramp(t, 2.4, 2.75);
      c.save();
      c.globalAlpha = 0.19;
      c.drawImage(canvas, offset, 0);
      c.globalAlpha = 0.09;
      c.drawImage(canvas, offset * 2, 0);
      c.restore();
    }
  };
}
