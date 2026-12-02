import './style.css';
import { startBabushka } from './babushka';
import { startSky } from './sky';
import { CAMOS, COLS, ROWS, STITCH_H, STITCH_W, draw, knit, type Camo } from './sweater';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

const options = CAMOS.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');

app.innerHTML = `
  <header>
    <h1>Tactical Ugly Sweater</h1>
    <p class="sub">Camo meets Christmas. Mix two patterns, knit, wear it to the office party.</p>
  </header>
  <section class="mixer" aria-label="Camouflage mixer">
    <label class="pick"><span class="swatch" id="swatch-a"></span><select id="camo-a" aria-label="First camo">${options}</select></label>
    <input id="mix" type="range" min="0" max="100" step="1" value="0" aria-label="Mix between the two camos" />
    <label class="pick"><select id="camo-b" aria-label="Second camo">${options}</select><span class="swatch" id="swatch-b"></span></label>
  </section>
  <p class="mix-label" id="mix-label"></p>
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

const $ = <T extends Element>(sel: string): T => {
  const el = app.querySelector<T>(sel);
  if (el === null) throw new Error(`Missing ${sel}`);
  return el;
};

const canvas = $<HTMLCanvasElement>('canvas');
const ctx = canvas.getContext('2d')!;
const selA = $<HTMLSelectElement>('#camo-a');
const selB = $<HTMLSelectElement>('#camo-b');
const slider = $<HTMLInputElement>('#mix');
const mixLabel = $<HTMLElement>('#mix-label');
const note = $<HTMLElement>('.note');

const byId = (id: string | undefined): Camo | undefined => CAMOS.find((c) => c.id === id);

let a: Camo = CAMOS[0]!;
let b: Camo = CAMOS[1]!;
let mix = 50;
let seed = 1 + Math.floor(Math.random() * 99999);

// #a-b-mix-seed, for example #rys-woodland-50-4242
const fromHash = /^#([a-z]+)-([a-z]+)-(\d+)-(\d+)$/.exec(location.hash);
if (fromHash) {
  a = byId(fromHash[1]) ?? a;
  b = byId(fromHash[2]) ?? b;
  mix = Math.min(100, Number(fromHash[3]));
  seed = Number(fromHash[4]);
}

const swatch = (c: Camo): string => c.palette.map((p) => `<i style="background:${p}"></i>`).join('');

function sync(): void {
  selA.value = a.id;
  selB.value = b.id;
  slider.value = String(mix);
  $('#swatch-a').innerHTML = swatch(a);
  $('#swatch-b').innerHTML = swatch(b);
  slider.style.setProperty('--a', a.palette[a.base] ?? '#888');
  slider.style.setProperty('--b', b.palette[b.base] ?? '#888');
  mixLabel.textContent =
    a === b || mix === 0 ? `100% ${a.name}` : mix === 100 ? `100% ${b.name}` : `${100 - mix}% ${a.name} · ${mix}% ${b.name}`;
  note.textContent = mix < 50 ? a.note : b.note;
}

// Knitting is not free, so slider drags redraw at most once per frame.
let queued = false;
function render(): void {
  sync();
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    draw(ctx, knit(a, b, mix / 100, seed), seed);
    history.replaceState(null, '', `#${a.id}-${b.id}-${mix}-${seed}`);
  });
}

selA.addEventListener('change', () => {
  a = byId(selA.value) ?? a;
  render();
  babushka.camo(a, b, mix, 'a');
});
selB.addEventListener('change', () => {
  b = byId(selB.value) ?? b;
  render();
  babushka.camo(a, b, mix, 'b');
});
slider.addEventListener('input', () => {
  mix = Number(slider.value);
  render();
});
// she comments when you let go, not on every step of the drag
slider.addEventListener('change', () => babushka.camo(a, b, mix, 'mix'));

$('#reknit').addEventListener('click', () => {
  seed = 1 + Math.floor(Math.random() * 99999);
  render();
  babushka.reknit();
});

$('#save').addEventListener('click', () => {
  babushka.save();
  canvas.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ugly-sweater-${a.id}-${b.id}-${mix}-${seed}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
});

const babushka = startBabushka();
render();
startSky(() => babushka.santa());
window.setTimeout(() => babushka.hello(), 1200);
