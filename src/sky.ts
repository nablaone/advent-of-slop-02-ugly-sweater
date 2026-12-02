// Santa flies across the sky behind the page. His sleigh is pulled by VPS boxes instead of reindeer.

const PX = 3; // CSS pixels per sprite pixel, servers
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

const SERVER_W = 18;
const SERVER_H = 10;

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

// A 1U box with antlers, blinking LEDs and a "VPS" label. The lead box has a red nose LED.
function server(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, i: number, lead: boolean): void {
  const p = (dx: number, dy: number, w: number, h: number, c: string): void => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x + dx * PX), Math.round(y + dy * PX), w * PX, h * PX);
  };
  // antlers
  p(4, -4, 1, 4, '#7a5233');
  p(2, -4, 2, 1, '#7a5233');
  p(3, -6, 1, 2, '#7a5233');
  p(7, -3, 1, 3, '#7a5233');
  p(8, -4, 1, 1, '#7a5233');
  // box
  p(0, 0, SERVER_W, SERVER_H, '#2b2e30');
  p(1, 1, SERVER_W - 2, SERVER_H - 2, '#8a8e91');
  p(1, 4, SERVER_W - 2, 1, '#575b5e');
  // LEDs blink at their own pace
  const on = (k: number): boolean => Math.sin(t * (3 + k + i) + k * 2.1 + i) > -0.2;
  p(2, 2, 1, 1, on(0) ? '#4cff6a' : '#1d5a26');
  p(4, 2, 1, 1, on(1) ? '#ffcf3a' : '#5a4a1d');
  p(2, 6, 1, 1, on(2) ? '#4cff6a' : '#1d5a26');
  p(4, 6, 1, 1, on(3) ? '#4cff6a' : '#1d5a26');
  // nose
  if (lead) p(SERVER_W, 3, 2, 2, Math.sin(t * 6) > 0 ? '#ff2a3d' : '#8b0f1d');
  // legs, running in the air
  const step = Math.sin(t * 10 + i) > 0 ? 1 : 0;
  p(3 + step, SERVER_H, 1, 2, '#2b2e30');
  p(13 - step, SERVER_H, 1, 2, '#2b2e30');
  // label
  ctx.fillStyle = '#f4efe2';
  ctx.font = `bold ${PX * 4}px 'Courier New', monospace`;
  ctx.textBaseline = 'middle';
  ctx.fillText('VPS', x + 7 * PX, y + 2.6 * PX);
}

interface Spark {
  x: number;
  y: number;
  life: number;
  vx: number;
  vy: number;
}

export function startSky(): void {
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
  const gap = (SERVER_W + 8) * PX;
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

    // reins: sleigh to the first box, then box to box
    ctx.strokeStyle = '#e2b33c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x0 + sleighW - 2 * SPX, sleighY + 6 * SPX);
    for (const s of lead) {
      ctx.lineTo(s.x, s.y + 5 * PX);
      ctx.moveTo(s.x + SERVER_W * PX, s.y + 5 * PX);
    }
    ctx.stroke();

    lead.forEach((s, i) => server(ctx, s.x, s.y, t, i, i === team - 1));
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
