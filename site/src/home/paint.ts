import type { Fluid } from './fluid.ts';

const DOTS = `#version 300 es
layout(location = 0) in vec4 drop;
uniform vec2 size;
uniform float top, reach;
void main() {
  // A drop in the air is nearer to the eye
  float radius = reach * sqrt(drop.z) * (1. + .25 * drop.w);
  gl_Position = vec4(drop.x / size.x * 2. - 1., 1. - (drop.y - top) / size.y * 2., drop.w > .5 && reach < 16. ? 2. : 0., 1.);
  gl_PointSize = 2. * radius;
}`;

const BLOB = `#version 300 es
precision highp float;
out vec4 color;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  float k = max(0., 1. - dot(p, p));
  color = vec4(k * k);
}`;

const SCREEN = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.);
}`;

const LIQUID = `#version 300 es
precision highp float;
uniform sampler2D field, trail;
uniform vec2 size, page;
uniform float top, scale, dry, gone;
out vec4 color;

float hash(vec2 p) {
  vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1)), f.x), f.y);
}
// The flake a point is on: its own number, and how far its edge is
vec2 flake(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  float first = 9., second = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 c = vec2(x, y);
    vec2 o = c + vec2(hash(i + c), hash(i + c + 71.7)) - f;
    float d = dot(o, o);
    if (d < first) { second = first; first = d; id = hash(i + c + 13.1); }
    else second = min(second, d);
  }
  return vec2(id, sqrt(second) - sqrt(first));
}
float wet(vec2 at) { return texture(field, vec2(at.x, size.y - at.y) / size).r; }
// Flat where it is deep, round at its edge, as a liquid's skin is
float skin(float f) { return 1. - exp(-.85 * max(0., f - .22)); }

// The slow swell of a pool, seen from further away
float swell(vec2 at) { return log(1. + wet(at)); }

void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y * scale - gl_FragCoord.y) / scale;
  vec2 on = at + vec2(0., top);
  float f = wet(at);
  float body = smoothstep(.3, .3 + .16 / scale, f);
  float film = texture(trail, vec2(on.x, page.y - on.y) / page).r;
  float grain = noise(on * .35) * .6 + noise(on * .09) * .4;

  float step = 1.5;
  vec2 slope = vec2(skin(wet(at + vec2(step, 0.))) - skin(wet(at - vec2(step, 0.))),
                    skin(wet(at + vec2(0., step))) - skin(wet(at - vec2(0., step)))) / (2. * step);
  vec2 broadly = vec2(swell(at + vec2(9., 0.)) - swell(at - vec2(9., 0.)), swell(at + vec2(0., 9.)) - swell(at - vec2(0., 9.)));
  slope += broadly * .038 * (1. - .6 * dry);
  slope += dry * dry * dry * .05 * (vec2(noise(on * .5), noise(on * .5 + 40.)) - .5);
  vec3 n = normalize(vec3(-slope * mix(9., 4., dry), 1.));
  float deep = 1. - exp(-.55 * f);

  // Light goes through its thin edge, and hardly through the rest
  vec3 blood = mix(vec3(.74, .02, .05), vec3(.47, .0, .028), deep);
  blood *= .72 + .42 * max(0., dot(n, normalize(vec3(-.35, -.65, .7))));
  vec3 r = reflect(vec3(0., 0., -1.), n);
  float window = smoothstep(.16, .24, -r.y) * smoothstep(.86, .66, -r.y) * smoothstep(.62, .42, abs(r.x + .18));
  float spark = pow(max(0., dot(r, normalize(vec3(-.42, -.62, .66)))), 90.);
  float rim = pow(1. - n.z, 2.);
  float gloss = (1. - dry) * (1. - dry);
  blood += gloss * (window * vec3(.40, .20, .21) + spark * .85 + rim * vec3(.16, .02, .03));

  // A trail is a film: darker where it dried at its edge
  float broad = noise(on * vec2(.12, .03));
  float smear = smoothstep(.2, .42, film + (broad - .5) * .3);
  float ring = smoothstep(.62, .34, film) * smear;
  vec3 stain = vec3(.60, .0, .03);
  float thin = smear * (.4 + .14 * ring + .1 * broad) * (1. + .35 * dry);

  vec3 crust = mix(vec3(.24, .055, .04), vec3(.33, .09, .06), grain);
  float over = body;
  vec3 mixed = mix(blood, crust * (.7 + .5 * n.z * (1. - .35 * deep)), dry);
  vec3 under = mix(stain, crust * 1.15, dry);
  float alpha = over + (1. - over) * thin;
  vec3 rgb = mixed * over + under * thin * (1. - over);

  // It lifts off the page
  float shade = .3 * smoothstep(.25, 1.3, wet(at - vec2(2., 5.))) * (1. - alpha);

  if (dry > .4) {
    vec2 cell = flake(on / 9. + .35 * vec2(noise(on * .1), noise(on * .1 + 9.)));
    float crack = smoothstep(.0, .11, cell.y - .05 * (dry - .4));
    rgb *= mix(1., .45 + .55 * crack, smoothstep(.4, 1., dry));
    // Flakes come off one by one, each shrinking from its edge
    float left = smoothstep(0., .07, cell.x * .85 + cell.y * .2 + .16 - gone * 1.25);
    rgb *= left;
    alpha *= left;
    shade *= left;
  }
  color = vec4(rgb, alpha + shade);
}`;

export interface Paint {
  readonly draw: (scene: { fluid: Fluid; dry: number; gone: number }) => void;
  readonly remove: () => void;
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
    return {
      use: () => gl.useProgram(linked),
      at: (name: string) => gl.getUniformLocation(linked, name),
    };
  };
  const dots = program(DOTS, BLOB);
  const liquid = program(SCREEN, LIQUID);

  const target = (format: number, width: number, height: number) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
      gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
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
  const field = target(gl.RGBA16F, view.width, view.height);
  const trail = target(gl.RGBA8, page.width, page.height);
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
    draw: ({ fluid, dry, gone }) => {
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

      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      liquid.use();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, field.texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, trail.texture);
      gl.uniform1i(liquid.at('field'), 0);
      gl.uniform1i(liquid.at('trail'), 1);
      gl.uniform2f(liquid.at('size'), view.width, view.height);
      gl.uniform2f(liquid.at('page'), page.width, page.height);
      gl.uniform1f(liquid.at('top'), scrollY);
      gl.uniform1f(liquid.at('scale'), scale);
      gl.uniform1f(liquid.at('dry'), dry);
      gl.uniform1f(liquid.at('gone'), gone);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    remove: () => {
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
