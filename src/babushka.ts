// Tactical babushka: sits in the corner and comments on what happens, dry as last year's bread.

const PX = 5;

const COLORS: Record<string, string> = {
  S: '#c3172a', // headscarf
  w: '#f4efe2', // polka dots, hair
  F: '#f0c09a', // face, hands
  L: '#cfd8dc', // glasses
  E: '#1b1a15', // eyes
  M: '#8b3a3a', // mouth, unimpressed
  V: '#5d6340', // plate carrier
  P: '#3e4230', // pouches
  K: '#2c2a3a', // skirt
  D: '#c3172a', // skirt flowers
  B: '#1b1a15', // boots
  Y: '#e2b33c', // yarn
  N: '#9aa0a4', // needles
};

const SPRITE = [
  '.....SSSSSS.........',
  '....SSwSSSwS........',
  '...SSSSSSSSSS.......',
  '..SSSwwwwwwSSS......',
  '..SSFFFFFFFFSS......',
  '..SSLLEFFLLESS......',
  '..SSFFFFFFFFSS......',
  '...SFFFFFFFFS.......',
  '...SSFMMMMFSS.......',
  '....SSFFFFSS........',
  '...SSSSSSSSSS.......',
  '..VVVVVVVVVVVV......',
  '.VVPPVVVVVVPPVV.....',
  '.VVPPVVVVVVPPVV..N..',
  '.VVVVVVVVVVVVVV.N...',
  'FFVVVVVVVVVVVVFFN...',
  'FFKKKKKKKKKKKKFYYY..',
  '.KKDKKKKKDKKKKYYYYY.',
  '.KKKKKDKKKKKKDYYYYY.',
  '.KKDKKKKKKDKKKKYYY..',
  '.KKKKKKKKKKKKKK.....',
  '..BBB......BBB......',
];

const LINES = {
  hello: [
    'Sit. Eat something. Then we knit camouflage.',
    'I knit for three wars and one Eurovision. Pick a pattern.',
    'Christmas sweater. Military grade. Machine wash cold.',
  ],
  camo: {
    rys: ['Ryś. New pattern. Very modern. Your grandfather would not trust it.', 'Lynx. Good animal. Also hides. Also judges you.'],
    woodland: ['Woodland. Like 1985. I still have the trousers.', 'Woodland. Perfect, if Christmas is in a forest in Ohio.'],
    pantera: ['Pantera. Thirty years in this. Washed many times. Still ugly.', 'Pantera. Retired now. Like me. We both refuse to leave.'],
    digital: ['Squares. Because round blobs were too much freedom.', 'Digital. Now even the forest needs Wi-Fi.'],
    winter: ['White. For hiding in snow. Or in hospital.', 'Snow camo. Santa will not see you. Neither will the presents.'],
    multi: ['Multi-terrain. Works everywhere. Like a cousin who needs money.', 'This one goes with everything. Except good taste.'],
    flecktarn: ['Flecktarn. German. Even the dots are on time.', 'So many dots. Somebody was paid per dot.'],
    tiger: ['Tiger stripes. Very brave. Very 1968.', 'Stripes. Like a tiger. Or like a man who sat on a radiator.'],
    desert: ['Desert. In December. In Europe. Excellent planning.', 'Sand colour. For when your Christmas is at the beach. Not mine.'],
    urban: ['Grey. For hiding in a shopping mall on 23 December.', 'Urban. Matches the sky in November. And in March.'],
    santa: ['Red camo. You hide only in a bowl of borscht.', 'Santa pattern. Not for hiding. For being seen and judged.'],
  } as Record<string, string[]>,
  same: ['The same camo twice. Very efficient. Very lazy.'],
  mixEven: ['Half and half. Like your father: never decides.', 'Fifty-fifty. A compromise. Nobody is happy. Good.'],
  mixSome: ['A little bit of {b}. Like salt. Do not overdo.', '{a} with a hint of {b}. Fancy. Like a restaurant with small plates.'],
  mixMost: ['Mostly {b} now. {a} is just a memory.', 'Still a bit of {a}. For nostalgia.'],
  pure: ['Pure {a}. Classic. Like soup.', 'One camo only. Discipline. I respect.'],
  reknit: [
    'Again? Wool is not free.',
    'Rip it all out and start over. My whole life, the same.',
    'New blobs. Same sweater. Same you.',
    'I knit this one with my eyes closed. You can tell.',
  ],
  save: ['Picture saved. Now send it to your mother. She will worry.', 'Good. Print it. Put it on the fridge. Next to the bills.'],
  santa: [
    'Santa with drones. In my day reindeer ate hay, not batteries.',
    'Drones pull the sleigh now. The reindeer went to work in Germany.',
    'Look. Santa. Flying without a permit again.',
    'Red light on the front drone. They call him Rudolph. I call him "low battery".',
  ],
  // the uncomfortable questions, every family has them
  nag: [
    'So. When are you getting married?',
    'Nice sweater. Who will knit for you when I am gone? A wife? A husband? Anybody?',
    'Your cousin has two children already. Just saying.',
    'When do I get great-grandchildren? I am not getting younger. Look at me.',
    'You are so thin. Are they paying you at that job?',
    'Still renting? At your age your grandfather built a house. With his hands.',
    'What do you even do for work? Computers? Explain again. Slowly.',
    'You are single because of this sweater. I am sure.',
    'Do you call your mother? Call your mother.',
    'Your sister brought someone home for Christmas. Where is yours?',
    'Thirty minutes on a sweater website. This is why no grandchildren.',
    'When will you get a real job? With a pension?',
    'You look tired. You go to bed late. Alone, I suppose.',
    'Are you eating? You are not eating. Eat.',
  ],
  poke: ['Do not poke babushka.', 'I am busy. Counting stitches. One. Two. You made me lose count.', 'Yes? You want tea or you want trouble?'],
  idle: [
    'You are still here. Good. Nobody visits.',
    'When I was young we had one camo. Dirt.',
    'This sweater stops no bullets. Only compliments.',
    'Now I have a machine gun. Ho-ho-ho. Who taught you this? Movies.',
    'Sweater is warm. War is cold. Stay inside.',
  ],
};

function pick(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)] ?? '';
}

function drawSprite(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (ctx === null) return;
  SPRITE.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const c = COLORS[ch];
      if (c === undefined) return;
      ctx.fillStyle = c;
      ctx.fillRect(x * PX, y * PX, PX, PX);
    });
  });
}

export interface Babushka {
  hello(): void;
  camo(a: { id: string; name: string }, b: { id: string; name: string }, mix: number, changed: 'a' | 'b' | 'mix'): void;
  reknit(): void;
  save(): void;
  santa(): void;
}

export function startBabushka(): Babushka {
  const box = document.createElement('aside');
  box.className = 'babushka';
  box.setAttribute('aria-label', 'Tactical babushka');
  box.innerHTML = `<p class="bubble" role="status" aria-live="polite"></p><canvas width="${SPRITE[0]!.length * PX}" height="${SPRITE.length * PX}" title="Tactical babushka"></canvas>`;
  document.body.append(box);
  const bubble = box.querySelector<HTMLElement>('.bubble')!;
  const canvas = box.querySelector('canvas')!;
  drawSprite(canvas);

  let typing = 0;
  let hideAt = 0;
  let lastSaid = 0;
  let idleTimer = 0;
  let nagTimer = 0;

  // sometimes, after she comments, comes the question nobody wanted
  const maybeNag = (text: string, chance: number): void => {
    window.clearTimeout(nagTimer);
    if (Math.random() < chance) nagTimer = window.setTimeout(() => say(pick(LINES.nag)), 3500 + text.length * 45);
  };

  const say = (text: string, force = true): void => {
    // she does not interrupt herself for small things
    if (!force && performance.now() - lastSaid < 6000) return;
    lastSaid = performance.now();
    window.clearInterval(typing);
    window.clearTimeout(hideAt);
    bubble.textContent = '';
    bubble.classList.add('open');
    let i = 0;
    typing = window.setInterval(() => {
      i += 1;
      bubble.textContent = text.slice(0, i);
      if (i >= text.length) window.clearInterval(typing);
    }, 28);
    hideAt = window.setTimeout(() => bubble.classList.remove('open'), 4500 + text.length * 45);
    window.clearTimeout(idleTimer);
    // when it is quiet, she has questions
    idleTimer = window.setTimeout(() => say(pick(Math.random() < 0.7 ? LINES.nag : LINES.idle)), 25000);
  };

  canvas.addEventListener('click', () => {
    const line = pick(LINES.poke);
    say(line);
    maybeNag(line, 0.8);
  });

  // say a comment, then perhaps follow up with a nag
  const comment = (text: string): void => {
    say(text);
    maybeNag(text, 0.35);
  };

  return {
    hello: () => comment(pick(LINES.hello)),
    camo: (a, b, mix, changed) => {
      const fill = (s: string): string => s.replaceAll('{a}', a.name).replaceAll('{b}', b.name);
      if (changed !== 'mix') {
        const c = changed === 'a' ? a : b;
        if (a.id === b.id) comment(pick(LINES.same));
        else comment(pick(LINES.camo[c.id] ?? LINES.pure));
        return;
      }
      if (a.id === b.id) comment(pick(LINES.same));
      else if (mix === 0) comment(fill(pick(LINES.pure)));
      else if (mix === 100) comment(pick(LINES.pure).replaceAll('{a}', b.name));
      else if (mix >= 40 && mix <= 60) comment(pick(LINES.mixEven));
      else if (mix < 40) comment(fill(pick(LINES.mixSome)));
      else comment(fill(pick(LINES.mixMost)));
    },
    reknit: () => comment(pick(LINES.reknit)),
    save: () => comment(pick(LINES.save)),
    santa: () => say(pick(LINES.santa), false),
  };
}
