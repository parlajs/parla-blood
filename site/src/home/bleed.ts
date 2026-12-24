import { fluid } from './fluid.ts';
import type { Drop, Ledge } from './fluid.ts';
import { paint } from './paint.ts';

/** Seconds since the last click: blood dries, stays, flakes off, and is gone. */
const DRIES = 6;
const DRY = 15;
const FLAKES = 16.5;
const GONE = 24;

/** The click from which it comes from the top of the page too, and the one that lets it all go. */
const SEEPS = 4;
const POURS = 5;

const LEDGES = '.home-buttons a, .home-typed-call, .feature-card, .starlight-aside, .expressive-code';

const between = (from: number, to: number): number => from + Math.random() * (to - from);

const ramp = (at: number, from: number, to: number): number => Math.min(1, Math.max(0, (at - from) / (to - from)));

/** Drops a second for a while, from wherever `drop` says. */
interface Source {
  readonly drop: () => Drop;
  readonly rate: number;
  until: number;
  owed: number;
}

/** Points along the logo's letters, on the page. */
function letters(logo: HTMLElement): Array<DOMPoint> {
  const word = logo.querySelector<SVGPathElement>('.wordmark');
  const matrix = word?.getScreenCTM();
  if (!word || !matrix) {
    return [];
  }
  const length = word.getTotalLength();
  return Array.from({ length: 120 }, (_, index) => {
    const { x, y } = word.getPointAtLength((index / 119) * length).matrixTransform(matrix);
    return new DOMPoint(x + scrollX, y + scrollY);
  });
}

function bleeding(logo: HTMLElement, ended: () => void) {
  const page = { width: document.documentElement.clientWidth, height: Math.min(4096, document.documentElement.scrollHeight) };
  const canvas = paint(page);
  if (!canvas) {
    return undefined;
  }
  const ledges = Array.from(document.querySelectorAll(LEDGES), (element): Ledge => {
    const { left, top, right, bottom } = element.getBoundingClientRect();
    return { left: left - 3, top: top + scrollY - 4, right: right + 3, bottom: bottom + scrollY + 3 };
  });
  const blood = fluid(page.width, page.height, ledges);
  const points = letters(logo);
  const sources: Array<Source> = [];
  let clicks = 0;
  let now = 0;
  let clicked = 0;
  let dry = 0;
  let last = performance.now();
  let slow = 0;

  const wound = (): { x: number; y: number } => {
    const { left, top, width, height } = logo.getBoundingClientRect();
    // The drop's centre in the logo's own box
    return { x: left + width * 0.271, y: top + scrollY + height * 0.77 };
  };

  const burst = (): void => {
    const { x, y } = wound();
    for (let i = 0; i < 90; i += 1) {
      const angle = between(-Math.PI * 1.05, Math.PI * 0.05);
      const speed = between(0.15, 1) ** 1.6 * 620;
      blood.add({
        x: x + between(-5, 5),
        y: y + between(-5, 5),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        // Mostly specks, a few heavy enough to run
        size: 0.14 + 1.1 * Math.random() ** 3.2,
        air: between(0.1, 0.45),
      });
    }
    sources.push({ drop: () => ({ x: x + between(-6, 6), y: y + between(0, 8), size: 1.1 }), rate: 60, until: now + 1.6, owed: 0 });
  };

  const seep = (): void => {
    // A few letters at a time bleed, not all alike
    const from = Array.from({ length: 5 }, () => points[Math.floor(Math.random() * points.length)]);
    for (const point of from) {
      if (point) {
        sources.push({ drop: () => ({ x: point.x + between(-2, 2), y: point.y, size: 1 }), rate: between(8, 26), until: now + between(1, 3), owed: 0 });
      }
    }
  };

  const pour = (rate: number, seconds: number): void => {
    const top = scrollY + (document.querySelector('header')?.offsetHeight ?? 0) - 12;
    const wide = page.width / 90;
    for (let i = 0; i < wide; i += 1) {
      const x = between(0, page.width);
      const share = between(0.1, 1) ** 2 * 3;
      const spread = between(4, 14);
      const start = now + between(0, seconds / 3);
      sources.push({
        drop: () => ({ x: x + between(-spread, spread), y: top + between(-6, 6), vy: 60, size: 1.1 }),
        rate: (rate * share * Math.min(1, 0.25 + page.width / 1600)) / wide,
        until: start + between(0.5, 1) * seconds,
        owed: 0,
      });
    }
  };

  const emit = (dt: number): void => {
    for (const source of sources) {
      if (now < source.until) {
        for (source.owed += source.rate * dt; source.owed >= 1; source.owed -= 1) {
          blood.add(source.drop());
        }
      }
    }
  };

  const stir = (event: PointerEvent): void => {
    blood.push(event.pageX, event.pageY, event.movementX * 14, event.movementY * 14);
  };
  addEventListener('pointermove', stir);

  let frame = 0;
  const tick = (time: number): void => {
    const passed = Math.min(0.034, Math.max(0.001, (time - last) / 1000));
    last = time;
    now += passed;
    // A slow device takes longer steps
    slow = slow * 0.95 + (passed > 0.025 ? 0.05 : 0);
    const steps = slow > 0.5 ? 1 : 2;
    const idle = now - clicked;
    // A click wets it again, not at once
    dry = Math.max(ramp(idle, DRIES, DRY), dry - passed * 2);
    emit(passed);
    if (dry < 1) {
      for (let i = 0; i < steps; i += 1) {
        blood.step(passed / steps, dry);
      }
    }
    canvas.draw({ fluid: blood, dry, flaking: Math.max(0, idle - FLAKES), span: GONE - FLAKES });
    if (idle > FLAKES) {
      // What flakes off is past wetting: the next click bleeds anew
      ended();
    }
    if (idle > GONE) {
      stop();
      return;
    }
    frame = requestAnimationFrame(tick);
  };

  const stop = (): void => {
    cancelAnimationFrame(frame);
    removeEventListener('pointermove', stir);
    removeEventListener('resize', reflow);
    canvas.remove();
    ended();
  };
  // What the blood lies on moved
  const reflow = (): void => {
    if (document.documentElement.clientWidth !== page.width) {
      stop();
    }
  };
  addEventListener('resize', reflow);
  frame = requestAnimationFrame(tick);

  return {
    click: () => {
      clicks += 1;
      clicked = now;
      burst();
      if (clicks > 1) {
        seep();
      }
      if (clicks === SEEPS) {
        pour(150, 3);
      }
      if (clicks >= POURS) {
        pour(700, 3);
      }
    },
  };
}

const shed: Array<Keyframe> = [
  { transform: 'scale(0)', easing: 'cubic-bezier(0.3, 1.5, 0.6, 1)' },
  { transform: 'none' },
];

/** What a click on the logo does, its easter egg: its drop bursts, and what it sheds runs down the page, then dries when left alone. */
export function bleeder(logo: HTMLElement): () => void {
  let blood: ReturnType<typeof bleeding>;
  return () => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      logo.toggleAttribute('data-bled');
      return;
    }
    logo.querySelector('.drop')?.animate(shed, { duration: 900, delay: 100, fill: 'backwards' });
    if (!blood) {
      const own = bleeding(logo, () => {
        blood = blood === own ? undefined : blood;
      });
      blood = own;
    }
    blood?.click();
  };
}
