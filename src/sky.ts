// Santa flies across the sky behind the page. His sleigh is pulled by FPV drones instead of reindeer.

const PX = 4; // CSS pixels per sprite pixel, drones
const SPX = 5; // the same for the sleigh: Santa is the boss

const COLORS: Record<string, string> = {
  R: '#c3172a', // red suit and sleigh
  D: '#7d0f1c', // dark red
  W: '#f4efe2', // fur, beard
  F: '#f0b48c', // face
  K: '#1b1a15', // boots, belt
  G: '#e2b33c', // gold
  B: '#7a5233', // sack
};

const SLEIGH = [
  '.............RRR........',
  '............RRRRW.......',
  '...BBB.....WWWWW........',
  '..BBBBB.....FFF.........',
  '.BBBBBBB...WWWWW........',
  '.BBBBBBB..RRWWWRR.......',
  '.BBBBBBB.RRRRKRRRR....RR',
  'RRRRRRRRRRRRRRRRRRRRRRRR',
  'RDGGGGGGGGGGGGGGGGGGGGRR',
  '.RRRRRRRRRRRRRRRRRRRRRR.',
  '..K.....K.......K....K..',
  'GGGGGGGGGGGGGGGGGGGGGGGG',
  '.......................G',
];

const DRONE_W = 18;

function sprite(ctx: CanvasRenderingContext2D, rows: string[], x: number, y: number, px: number): void {
  rows.forEach((row, dy) => {
    [...row].forEach((ch, dx) => {
      const c = COLORS[ch];
      if (c === undefined) return;
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x + dx * px), Math.round(y + dy * px), px, px);
    });
  });
}

// An FPV quad, side view, nose tilted down as it races forward. It wears antlers; the lead one has a red nose LED.
function drone(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, i: number, lead: boolean): void {
  ctx.save();
  ctx.translate(x + (DRONE_W * PX) / 2, y + 4 * PX);
  ctx.rotate(0.16 + Math.sin(t * 2.3 + i) * 0.05);
  ctx.translate((-DRONE_W * PX) / 2, -4 * PX);
  const p = (dx: number, dy: number, w: number, h: number, c: string): void => {
    ctx.fillStyle = c;
    ctx.fillRect(dx * PX, dy * PX, w * PX, h * PX);
  };
  // antlers
  p(8, -3, 1, 3, '#7a5233');
  p(7, -4, 1, 1, '#7a5233');
  p(9, -5, 1, 2, '#7a5233');
  p(11, -2, 1, 2, '#7a5233');
  p(12, -3, 1, 1, '#7a5233');
  // video antenna, at the back
  p(3, -2, 1, 4, '#2b2e30');
  p(3, -3, 1, 1, '#c3172a');
  // props: a flicker of blur over each motor
  const spin = (k: number): number => 5 + Math.round(Math.sin(t * 47 + k * 1.7 + i) * 1.5);
  ctx.globalAlpha *= 0.55;
  p(2.5 - spin(0) / 2 + 1, 0, spin(0), 1, '#d9dde0');
  p(14.5 - spin(1) / 2 + 1, 0, spin(1), 1, '#d9dde0');
  ctx.globalAlpha /= 0.55;
  // motors and arms
  p(2, 1, 3, 2, '#3a3d40');
  p(13, 1, 3, 2, '#3a3d40');
  p(1, 3, 17, 1, '#5a6066');
  // battery on top, frame, camera at the front
  p(6, 0, 6, 2, '#2f5fc4');
  p(6, 1, 6, 0.4, '#1b1a15');
  p(5, 2, 9, 3, '#4a4f55');
  p(14, 3, 2, 2, '#2b2e30');
  p(15.5, 3.5, 0.8, 0.8, '#7fd3ff');
  // arming LEDs under the frame
  p(7, 5, 1, 1, Math.sin(t * 5 + i) > 0 ? '#4cff6a' : '#1d5a26');
  p(10, 5, 1, 1, Math.sin(t * 5 + i + 2) > 0 ? '#4cff6a' : '#1d5a26');
  if (lead) p(16.5, 4.5, 1.5, 1.5, Math.sin(t * 6) > 0 ? '#ff2a3d' : '#8b0f1d');
  ctx.restore();
}

interface Spark {
  x: number;
  y: number;
  life: number;
  vx: number;
  vy: number;
}

export function startSky(onPass: () => void = () => {}): void {
  const canvas = document.createElement('canvas');
  canvas.className = 'sky';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (ctx === null) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0;
  let h = 0;
  const resize = (): void => {
    const dpr = window.devicePixelRatio || 1;
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const team = 4;
  const gap = (DRONE_W + 8) * PX;
  const sleighW = SLEIGH[0]!.length * SPX;
  const span = sleighW + 30 + team * gap; // whole convoy, sleigh at the back
  const duration = 22; // seconds per pass
  let pass = -1;
  let altitude = 0.15;
  const sparks: Spark[] = [];

  let start = -1;
  const frame = (ms: number): void => {
    if (start < 0) start = ms;
    const t = ms / 1000;
    const cycle = (ms - start) / 1000 / duration + 0.12; // first pass starts with the convoy already in view
    if (Math.floor(cycle) !== pass) {
      if (pass >= 0) window.setTimeout(onPass, 5000); // when the convoy is well in view
      pass = Math.floor(cycle);
      altitude = 0.08 + Math.random() * 0.3;
    }
    const progress = reduced ? 0.55 : cycle - pass;
    const x0 = -span + progress * (w + span * 2); // left edge of the sleigh
    const y = (yOff: number, phase: number): number => h * altitude + Math.sin(t * 1.6 + phase) * 10 + yOff;

    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = 0.85;

    const sleighY = y(-6 * SPX, 0);
    const lead = Array.from({ length: team }, (_, i) => ({
      x: x0 + sleighW + 30 + i * gap,
      y: y(-4, -0.5 - i * 0.45),
    }));

    // reins: sleigh to the first drone, then drone to drone
    ctx.strokeStyle = '#e2b33c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0 + sleighW - 2 * SPX, sleighY + 6 * SPX);
    for (const s of lead) {
      ctx.lineTo(s.x, s.y + 4 * PX);
      ctx.moveTo(s.x + DRONE_W * PX, s.y + 4 * PX);
    }
    ctx.stroke();

    lead.forEach((s, i) => drone(ctx, s.x, s.y, t, i, i === team - 1));
    sprite(ctx, SLEIGH, x0, sleighY, SPX);

    // magic dust behind the sleigh
    if (!reduced && Math.random() < 0.6) {
      sparks.push({ x: x0 + 2, y: sleighY + 11 * SPX, life: 1, vx: -0.3 - Math.random() * 0.5, vy: 0.2 + Math.random() * 0.4 });
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]!;
      s.x += s.vx;
      s.y += s.vy;
      s.life -= 0.012;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = s.life * 0.9;
      ctx.fillStyle = '#ffe9a0';
      ctx.fillRect(s.x, s.y, 2, 2);
    }
    ctx.globalAlpha = 1;

    if (!reduced) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
