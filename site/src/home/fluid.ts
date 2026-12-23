/** Px the particles feel each other from: they rest about half of it apart. */
const REACH = 18;
const REST = 2.2;
const MAX = 2600;

const GRAVITY = 1500;
/** A thick stream slides; a thin film clings to the page. */
const SLIP = 5;
const CLING = 60;
/** Px a drop alone, and a stream, run before the trail they leave has used them up. */
const DROP_RUNS = 220;
const STREAM_RUNS = 1800;

/** What blood runs on, in page px. */
export interface Ledge {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface Drop {
  readonly x: number;
  readonly y: number;
  readonly vx?: number;
  readonly vy?: number;
  readonly size?: number;
  /** Seconds it flies before it lands on the page. */
  readonly air?: number;
}

export interface Fluid {
  /** Per particle: x, y, size, and 1 while it flies. */
  readonly data: Float32Array;
  readonly count: () => number;
  readonly add: (drop: Drop) => void;
  readonly step: (dt: number, dry: number) => void;
  readonly push: (x: number, y: number, vx: number, vy: number) => void;
}

/** A slope that changes slowly over the page, so streams wander. */
const wander = (x: number, y: number): number => Math.sin(x * 0.031 + y * 0.017) + Math.sin(x * 0.013 - y * 0.043 + 2);

/** How the page holds the liquid from place to place, so a front breaks into fingers. */
const grip = (x: number, y: number): number =>
  Math.exp(0.9 * Math.sin(x * 0.21 + 2.1 * Math.sin(y * 0.019)) + 0.7 * Math.sin(x * 0.083 + y * 0.037 + 1));

/** Viscous liquid on a wall: Clavet's double density relaxation, with a drag that a thicker film overcomes. */
export function fluid(width: number, height: number, ledges: ReadonlyArray<Ledge>): Fluid {
  const data = new Float32Array(MAX * 4);
  const [x, y, vx, vy, px, py, size, air, density, near] = Array.from({ length: 10 }, () => new Float32Array(MAX));
  const columns = Math.ceil(width / REACH) + 2;
  const rows = Math.ceil(height / REACH) + 2;
  const heads = new Int32Array(columns * rows);
  const next = new Int32Array(MAX);
  let count = 0;

  const cell = (at: number, limit: number): number => Math.min(limit - 1, Math.max(0, Math.floor(at / REACH) + 1));

  const remove = (i: number): void => {
    count -= 1;
    for (const field of [x, y, vx, vy, px, py, size, air, density, near]) {
      field[i] = field[count];
    }
  };

  /** Calls `meet` with each landed neighbour that comes after `i`, so each pair meets once. */
  const neighbours = (i: number, meet: (j: number, dx: number, dy: number, distance: number) => void): void => {
    const column = cell(x[i], columns);
    const row = cell(y[i], rows);
    for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r += 1) {
      for (let c = Math.max(0, column - 1); c <= Math.min(columns - 1, column + 1); c += 1) {
        for (let j = heads[r * columns + c]; j >= 0; j = next[j]) {
          if (j > i) {
            const dx = x[j] - x[i];
            const dy = y[j] - y[i];
            const squared = dx * dx + dy * dy;
            if (squared < REACH * REACH) {
              meet(j, dx, dy, Math.sqrt(squared));
            }
          }
        }
      }
    }
  };

  const collide = (i: number): void => {
    for (const { left, top, right, bottom } of ledges) {
      if (x[i] > left && x[i] < right && y[i] > top && y[i] < bottom) {
        const sides = [x[i] - left, right - x[i], y[i] - top, bottom - y[i]];
        const nearest = sides.indexOf(Math.min(...sides));
        if (nearest === 0) {
          x[i] = left;
        } else if (nearest === 1) {
          x[i] = right;
        } else if (nearest === 2) {
          y[i] = top;
        } else {
          y[i] = bottom;
        }
      }
    }
  };

  const step = (dt: number, dry: number): void => {
    heads.fill(-1);
    for (let i = count - 1; i >= 0; i -= 1) {
      px[i] = x[i];
      py[i] = y[i];
      if (air[i] > 0) {
        air[i] -= dt;
        vy[i] += GRAVITY * 0.6 * dt;
        if (air[i] <= 0) {
          vx[i] *= 0.12;
          vy[i] *= 0.12;
        }
      } else {
        const thick = density[i] / REST;
        // Weight grows faster than the edge that holds it: a speck sticks, a drop runs
        const drag = ((SLIP + CLING * Math.exp(-2 * thick)) * grip(x[i], y[i])) / size[i] ** 2 + 220 * dry * dry;
        vx[i] += wander(x[i], y[i]) * 90 * dt;
        vy[i] += GRAVITY * dt;
        vx[i] /= 1 + drag * dt;
        vy[i] /= 1 + drag * dt;
      }
      x[i] += vx[i] * dt;
      y[i] += vy[i] * dt;
      density[i] = 0;
      near[i] = 0;
      if (y[i] > height || size[i] < 0.12) {
        remove(i);
      }
    }
    for (let i = 0; i < count; i += 1) {
      if (air[i] <= 0) {
        const at = cell(y[i], rows) * columns + cell(x[i], columns);
        next[i] = heads[at];
        heads[at] = i;
      }
    }
    for (let i = 0; i < count; i += 1) {
      if (air[i] <= 0) {
        neighbours(i, (j, _dx, _dy, distance) => {
          const q = 1 - distance / REACH;
          density[i] += q * q;
          density[j] += q * q;
          near[i] += q * q * q;
          near[j] += q * q * q;
        });
      }
    }
    const pace = Math.min(1, dt * 120);
    for (let i = 0; i < count; i += 1) {
      if (air[i] <= 0) {
        neighbours(i, (j, dx, dy, distance) => {
          const q = 1 - distance / REACH;
          // Pulls together under the rest density, which rounds a stream's end into a drop; pushes apart over it
          const pressure = Math.max(-0.1, 0.055 * ((density[i] + density[j]) / 2 - REST));
          const shift = pace * (pressure * q + 0.11 * (near[i] + near[j]) * q * q);
          const ux = distance > 0.01 ? dx / distance : Math.random() - 0.5;
          const uy = distance > 0.01 ? dy / distance : Math.random() - 0.5;
          // Viscosity: neighbours drag each other along
          const share = 0.1 * q * pace * dt;
          const sx = ux * shift - (vx[j] - vx[i]) * share;
          const sy = uy * shift - (vy[j] - vy[i]) * share;
          x[i] -= sx;
          y[i] -= sy;
          x[j] += sx;
          y[j] += sy;
        });
      }
    }
    for (let i = 0; i < count; i += 1) {
      if (air[i] <= 0) {
        collide(i);
        vx[i] = Math.max(-900, Math.min(900, (x[i] - px[i]) / dt));
        vy[i] = Math.max(-900, Math.min(900, (y[i] - py[i]) / dt));
        const runs = DROP_RUNS + (STREAM_RUNS - DROP_RUNS) * Math.min(1, density[i] / REST);
        size[i] -= Math.hypot(x[i] - px[i], y[i] - py[i]) / runs;
      }
      data[i * 4] = x[i];
      data[i * 4 + 1] = y[i];
      data[i * 4 + 2] = size[i];
      data[i * 4 + 3] = air[i] > 0 ? 1 : 0;
    }
  };

  return {
    data,
    count: () => count,
    add: (drop) => {
      if (count === MAX) {
        return;
      }
      x[count] = drop.x;
      y[count] = drop.y;
      vx[count] = drop.vx ?? 0;
      vy[count] = drop.vy ?? 0;
      size[count] = drop.size ?? 1;
      air[count] = drop.air ?? 0;
      density[count] = 0;
      near[count] = 0;
      count += 1;
    },
    step,
    push: (atX, atY, byX, byY) => {
      for (let i = 0; i < count; i += 1) {
        const pull = 1 - Math.hypot(x[i] - atX, y[i] - atY) / 48;
        if (pull > 0 && air[i] <= 0) {
          vx[i] += byX * pull;
          vy[i] += byY * pull;
        }
      }
    },
  };
}
