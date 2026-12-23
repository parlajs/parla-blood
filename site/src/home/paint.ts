import type { Fluid } from './fluid.ts';
import { BLOB, DOTS, FALLING, FLAKE, LIQUID, LOOSE, SCREEN } from './shaders.ts';

export interface Paint {
  /** `dry` goes from 0 to 1; `flaking` is the seconds since it started to flake, out of `span`. */
  readonly draw: (scene: { fluid: Fluid; dry: number; flaking: number; span: number }) => void;
  readonly remove: () => void;
}

/** Each flake's place in its cell, the plate it breaks from, and when it falls: a plate's own do together, about. */
function crust(columns: number, rows: number): Float32Array {
  const spread = 3.4;
  const wide = Math.ceil(columns / spread) + 1;
  const plates = Array.from({ length: wide * (Math.ceil(rows / spread) + 1) }, (_, index) => ({
    x: ((index % wide) + Math.random()) * spread,
    y: (Math.floor(index / wide) + Math.random()) * spread,
    falls: Math.random(),
  }));
  const seeds = new Float32Array(columns * rows * 4);
  for (let cell = 0; cell < columns * rows; cell += 1) {
    const x = 0.06 + 0.88 * Math.random();
    const y = 0.06 + 0.88 * Math.random();
    let plate = 0;
    let nearest = Infinity;
    const column = Math.floor((cell % columns) / spread);
    const row = Math.floor(Math.floor(cell / columns) / spread);
    for (let near = 0; near < 9; near += 1) {
      const index = (row + Math.floor(near / 3) - 1) * wide + column + (near % 3) - 1;
      const other = plates[index];
      const distance = other ? Math.hypot(other.x - (cell % columns) - x, other.y - Math.floor(cell / columns) - y) : Infinity;
      if (distance < nearest) {
        nearest = distance;
        plate = index;
      }
    }
    seeds.set([x, y, plate, 0.72 * (plates[plate]?.falls ?? 0) + 0.28 * Math.random()], cell * 4);
  }
  return seeds;
}

/** Draws the liquid over the window, or gives `undefined` where WebGL cannot. */
export function paint(page: { readonly width: number; readonly height: number }): Paint | undefined {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') ?? gl.getExtension('EXT_color_buffer_half_float'))) {
    return undefined;
  }
  // Blending 16-bit floats needs no extension, but some drivers want this one asked for
  gl.getExtension('EXT_float_blend');

  const program = (vertex: string, fragment: string) => {
    const linked = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (shader) {
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(linked, shader);
      }
    }
    gl.linkProgram(linked);
    if (!gl.getProgramParameter(linked, gl.LINK_STATUS)) {
      throw new Error(`The blood's shader: ${gl.getProgramInfoLog(linked) ?? ''}`);
    }
    const places = new Map<string, WebGLUniformLocation | null>();
    return {
      use: () => gl.useProgram(linked),
      at: (name: string) => {
        const place = places.get(name) ?? gl.getUniformLocation(linked, name);
        places.set(name, place);
        return place;
      },
    };
  };
  const dots = program(DOTS, BLOB);
  const liquid = program(SCREEN, LIQUID);
  const loose = program(LOOSE, FALLING);

  const target = (format: number, width: number, height: number, levels = 1) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, levels, format, width, height);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
      gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { texture, frame, width, height };
  };

  canvas.ariaHidden = 'true';
  // The tallest the window gets, once a phone's address bar folds
  canvas.style.cssText = 'position:fixed;inset:0 auto auto 0;width:100vw;height:100lvh;z-index:5;pointer-events:none';
  document.body.append(canvas);
  const view = { width: canvas.clientWidth, height: canvas.clientHeight };
  const scale = Math.min(2, devicePixelRatio);
  canvas.width = Math.round(view.width * scale);
  canvas.height = Math.round(view.height * scale);
  const field = target(gl.RGBA16F, view.width, view.height, 6);
  const trail = target(gl.RGBA8, page.width, page.height);
  const columns = Math.ceil(page.width / FLAKE) + 1;
  const rows = Math.ceil(page.height / FLAKE) + 1;
  const flakes = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, flakes);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, columns, rows);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, columns, rows, gl.RGBA, gl.FLOAT, crust(columns, rows));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const vertices = gl.createVertexArray();

  const splat = (to: ReturnType<typeof target>, { top, reach, count }: { top: number; reach: number; count: number }) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
    gl.viewport(0, 0, to.width, to.height);
    gl.uniform2f(dots.at('size'), to.width, to.height);
    gl.uniform1f(dots.at('top'), top);
    gl.uniform1f(dots.at('reach'), reach);
    gl.drawArrays(gl.POINTS, 0, count);
  };

  return {
    draw: ({ fluid, dry, flaking, span }) => {
      const count = fluid.count();
      dots.use();
      gl.bindVertexArray(vertices);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, fluid.data, gl.DYNAMIC_DRAW, 0, count * 4);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      splat(trail, { top: 0, reach: 8, count });
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, field.frame);
      gl.clear(gl.COLOR_BUFFER_BIT);
      splat(field, { top: scrollY, reach: 17, count });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      for (const [unit, texture] of [field.texture, trail.texture, flakes].entries()) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
      }
      if (dry > 0) {
        gl.activeTexture(gl.TEXTURE0);
        gl.generateMipmap(gl.TEXTURE_2D);
      }

      const light = ({ use, at }: ReturnType<typeof program>): void => {
        use();
        gl.uniform1i(at('field'), 0);
        gl.uniform1i(at('trail'), 1);
        gl.uniform1i(at('flakes'), 2);
        gl.uniform2f(at('size'), view.width, view.height);
        gl.uniform2f(at('page'), page.width, page.height);
        gl.uniform1f(at('top'), scrollY);
        gl.uniform1f(at('scale'), scale);
        gl.uniform1f(at('dry'), dry);
        gl.uniform1f(at('flaking'), flaking);
        gl.uniform1f(at('span'), span);
      };
      light(liquid);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (flaking > 0) {
        light(loose);
        const first = Math.min(rows - 1, Math.floor(scrollY / FLAKE));
        const shown = Math.min(rows - first, Math.ceil(view.height / FLAKE) + 1);
        gl.uniform1i(loose.at('first'), first);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        for (const shadow of [1, 0]) {
          gl.uniform1f(loose.at('shadow'), shadow);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, columns * shown);
        }
      }
    },
    remove: () => {
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
