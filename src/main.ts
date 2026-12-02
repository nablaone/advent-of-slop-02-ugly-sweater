import './style.css';
import { CAMOS, COLS, ROWS, STITCH_H, STITCH_W, draw, knit, type Camo } from './sweater';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

app.innerHTML = `
  <header>
    <h1>Tactical Ugly Sweater</h1>
    <p class="sub">Camo meets Christmas. Pick a pattern, knit, wear it to the office party.</p>
  </header>
  <nav class="camos" aria-label="Camouflage"></nav>
  <figure>
    <canvas width="${COLS * STITCH_W}" height="${ROWS * STITCH_H}" role="img"
      aria-label="A knitted camouflage Christmas sweater that says: Now I have a machine gun. Ho-ho-ho."></canvas>
    <figcaption class="note"></figcaption>
  </figure>
  <div class="actions">
    <button type="button" id="reknit">Reknit the camo</button>
    <button type="button" id="save">Download PNG</button>
  </div>
  <footer>Text on the sweater: the sweatshirt from <em>Die Hard</em> (1988).</footer>
`;

const canvas = app.querySelector('canvas')!;
const ctx = canvas.getContext('2d')!;
const nav = app.querySelector<HTMLElement>('.camos')!;
const note = app.querySelector<HTMLElement>('.note')!;

let camo: Camo = CAMOS[0]!;
let seed = 1 + Math.floor(Math.random() * 99999);

const fromHash = /^#([a-z]+)-(\d+)$/.exec(location.hash);
if (fromHash) {
  camo = CAMOS.find((c) => c.id === fromHash[1]) ?? camo;
  seed = Number(fromHash[2]);
}

const buttons = CAMOS.map((c) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = `<span class="swatch">${c.palette.map((p) => `<i style="background:${p}"></i>`).join('')}</span>${c.name}`;
  b.addEventListener('click', () => {
    camo = c;
    render();
  });
  nav.append(b);
  return b;
});

function render(): void {
  draw(ctx, knit(camo, seed), seed);
  note.textContent = camo.note;
  buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(CAMOS[i] === camo)));
  history.replaceState(null, '', `#${camo.id}-${seed}`);
}

app.querySelector('#reknit')!.addEventListener('click', () => {
  seed = 1 + Math.floor(Math.random() * 99999);
  render();
});

app.querySelector('#save')!.addEventListener('click', () => {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ugly-sweater-${camo.id}-${seed}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
});

render();
