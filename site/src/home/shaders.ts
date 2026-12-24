/** Px across a flake, and the seconds the last ones take to fall. */
export const FLAKE = 17;
export const FALL = 1.8;

export const DOTS = `#version 300 es
layout(location = 0) in vec4 drop;
uniform vec2 size;
uniform float top, reach;
void main() {
  // A drop in the air is nearer to the eye, and leaves no trail
  float radius = reach * sqrt(drop.z) * (1. + .25 * drop.w);
  gl_Position = vec4(drop.x / size.x * 2. - 1., 1. - (drop.y - top) / size.y * 2., drop.w > .5 && reach < 16. ? 2. : 0., 1.);
  gl_PointSize = 2. * radius;
}`;

export const BLOB = `#version 300 es
precision highp float;
out vec4 color;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  float k = max(0., 1. - dot(p, p));
  color = vec4(k * k);
}`;

export const SCREEN = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.);
}`;

/** What the blood and its falling flakes are both drawn with. `dry` goes from 0 to 1, `flaking` is in seconds. */
const COMMON = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D field, trail, flakes;
uniform vec2 size, page;
uniform float top, scale, dry, flaking, span;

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
`;

const CRUST = `
// A flake: where in its cell it is, which plate it broke from, and when it falls
vec4 seedOf(ivec2 cell) { return texelFetch(flakes, clamp(cell, ivec2(0), textureSize(flakes, 0) - 1), 0); }
float fallen(vec4 seed) { return flaking - seed.w * (span - ${FALL.toFixed(2)}); }

struct Flake { ivec2 cell; vec4 seed; float edge; vec2 away; };

// The flake at a point, and its nearest crack: plates part first and widest, then each breaks up
Flake flakeAt(vec2 on, float major, float minor) {
  vec2 bent = vec2(noise(on * .07), noise(on * .07 + 31.)) * 9. + vec2(noise(on * .3 + 7.), noise(on * .3 + 50.)) * 2.6 - 5.8;
  vec2 p = (on + bent) / ${FLAKE.toFixed(1)};
  ivec2 home = ivec2(floor(p));
  Flake flake;
  vec2 mine;
  float best = 99.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 cell = home + ivec2(x, y);
    vec4 seed = seedOf(cell);
    vec2 to = vec2(cell) + seed.xy - p;
    if (dot(to, to) < best) { best = dot(to, to); mine = to; flake.cell = cell; flake.seed = seed; }
  }
  flake.edge = 99.;
  float uneven = .35 + 1.3 * noise(on * .11 + 60.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    if (x == 0 && y == 0) continue;
    ivec2 cell = flake.cell + ivec2(x, y);
    vec4 seed = seedOf(cell);
    vec2 to = vec2(cell) + seed.xy - p;
    vec2 away = normalize(to - mine);
    // Within a plate, some cracks never open
    float opens = hash(vec2(cell + flake.cell) + .5);
    float gap = seed.z == flake.seed.z ? (opens < .4 ? -1.5 : minor * opens) : major;
    float edge = dot(.5 * (to + mine), away) * ${FLAKE.toFixed(1)} - gap * uneven;
    if (edge < flake.edge) { flake.edge = edge; flake.away = away; }
  }
  return flake;
}

float wet(vec2 at) { return textureLod(field, vec2(at.x, size.y - at.y) / size, 0.).r; }
// How deep it is around a point: the middle of a pool is far from any edge
float depth(vec2 at) {
  vec2 uv = vec2(at.x, size.y - at.y) / size;
  return clamp((textureLod(field, uv, 3.5).r + textureLod(field, uv, 5.).r) / 8.6, 0., 1.);
}
// Flat where it is deep, round at its edge, as a liquid's skin is
float skin(float f) { return 1. - exp(-.85 * max(0., f - .22)); }
// The slow swell of a pool, seen from further away
float swell(vec2 at) { return log(1. + wet(at)); }
float wrinkle(vec2 p) { return noise(p * vec2(.16, .24)) + .55 * noise(p * .47 + 9.) + .25 * noise(p * 1.1 + 3.); }

// The liquid at a point of the page, drying from its edges in, with the flake it breaks into
vec4 bodyAt(vec2 on, out Flake flake) {
  vec2 at = on - vec2(0., top);
  flake.cell = ivec2(-9);
  flake.seed = vec4(0., 0., 0., 9.);
  float f = wet(at);
  if (f < .28) return vec4(0.);
  float deep = depth(at);
  float grain = noise(on * .35) * .6 + noise(on * .09) * .4;
  float d = dry <= 0. ? 0. : smoothstep(0., 1., dry * 2.3 - 1.25 * deep - .3 * (noise(on * .045 + 80.) - .3) - .08 * grain);

  // It shrinks as it dries
  float low = mix(.3, .46, d);
  float body = smoothstep(low, low + .16 / scale, f);
  if (body <= 0.) return vec4(0.);

  float step = 1.5;
  vec2 slope = vec2(skin(wet(at + vec2(step, 0.))) - skin(wet(at - vec2(step, 0.))),
                    skin(wet(at + vec2(0., step))) - skin(wet(at - vec2(0., step)))) / (2. * step);
  vec2 broadly = vec2(swell(at + vec2(9., 0.)) - swell(at - vec2(9., 0.)), swell(at + vec2(0., 9.)) - swell(at - vec2(0., 9.)));
  slope = slope * mix(1., .55, d) + broadly * .038 * (1. - .7 * d);
  float solid = 1.;
  if (d > 0.) {
    // A skin forms and wrinkles, before the rest sets
    float w = wrinkle(on);
    slope += vec2(wrinkle(on + vec2(1., 0.)) - w, wrinkle(on + vec2(0., 1.)) - w) * .16 * smoothstep(.1, .7, d);
    // Only a thick crust cracks: a drop dries whole
    float thick = smoothstep(.16, .5, deep + .2 * (grain - .5));
    float plates = smoothstep(.55, .95, d) * thick;
    float pieces = smoothstep(.8, 1., d) * thick;
    flake = flakeAt(on, 2.5 * plates, 1.1 * pieces);
    solid = mix(1., smoothstep(0., .9 / scale, flake.edge), smoothstep(0., .25, max(plates, pieces)));
    // A flake's edges curl up as it shrinks
    slope += flake.away * .17 * smoothstep(6.5, 0., flake.edge) * max(plates * .8, pieces);
  }
  vec3 n = normalize(vec3(-slope * mix(9., 6., d), 1.));

  // Light goes through a thin edge, and hardly through the rest
  vec3 fresh = mix(vec3(.74, .02, .05), vec3(.47, .0, .028), 1. - exp(-.55 * f));
  vec3 clot = mix(vec3(.40, .012, .025), vec3(.23, .004, .016), deep);
  vec3 crust = mix(vec3(.36, .075, .05), vec3(.185, .024, .02), smoothstep(.05, .75, deep + .35 * (grain - .5)));
  vec3 blood = mix(mix(fresh, clot, smoothstep(0., .5, d)), crust, smoothstep(.4, 1., d));
  blood *= mix(.72, .58, d) + mix(.42, .72, d) * max(0., dot(n, normalize(vec3(-.35, -.65, .7))));
  // What it carried to its edge dries there, darker
  blood *= 1. - .38 * d * smoothstep(low + .75, low + .1, f);

  vec3 r = reflect(vec3(0., 0., -1.), n);
  float toward = max(0., dot(r, normalize(vec3(-.42, -.62, .66))));
  float window = smoothstep(.16, .24, -r.y) * smoothstep(.86, .66, -r.y) * smoothstep(.62, .42, abs(r.x + .18));
  float gloss = (1. - d) * (1. - d);
  blood += gloss * (window * vec3(.40, .20, .21) + pow(toward, 90.) * .85 + pow(1. - n.z, 2.) * vec3(.16, .02, .03));
  // A crust keeps a dull sheen
  blood += d * pow(toward, 9.) * vec3(.10, .055, .045) * (.5 + deep);
  // Down a crack it is dark, until flakes fall and let the light in
  vec4 crack = vec4(.17, .02, .015, .8) * (1. - .8 * smoothstep(0., 1.2, flaking));
  return (vec4(blood, 1.) * solid + crack * (1. - solid)) * body;
}
`;

export const LIQUID = `${COMMON}${CRUST}
out vec4 color;
void main() {
  vec2 at = vec2(gl_FragCoord.x, size.y * scale - gl_FragCoord.y) / scale;
  vec2 on = at + vec2(0., top);
  float lifted = wet(at - vec2(2., 5.));
  float film = textureLod(trail, vec2(on.x, page.y - on.y) / page, 0.).r;
  color = vec4(0.);
  if (film < .08 && lifted < .2 && wet(at) < .28) return;

  // A trail is a film: the first to dry, to rust, darkest at its edge. It wears off last, grain by grain
  float grain = noise(on * .35) * .6 + noise(on * .09) * .4;
  float broad = noise(on * vec2(.12, .03));
  float rust = smoothstep(.02, .45, dry + .15 * (broad - .5));
  float smear = smoothstep(.2, .42, film + (broad - .5) * .3);
  float ring = smoothstep(mix(.62, .5, rust), .3, film) * smear;
  float thin = smear * mix(.4 + .14 * ring + .1 * broad, .26 + .36 * ring + .2 * grain, rust);
  float worn = flaking / span;
  thin *= 1. - smoothstep(0., .45, worn * 1.45 - .9 * (.6 * noise(on * .5) + .4 * noise(on * 1.7 + 20.)) * (.5 + .5 * broad) - .1);
  vec3 stain = mix(vec3(.60, .0, .03), mix(vec3(.50, .14, .085), vec3(.36, .065, .045), ring), rust);

  Flake flake;
  vec4 body = bodyAt(on, flake);
  if (flaking > 0. && fallen(flake.seed) > 0.) body = vec4(0.);
  // It lies on the page, and its cracks are deep
  float shade = .3 * smoothstep(.25, 1.3, lifted) * (1. - worn) * (flaking > 0. ? 1. - smoothstep(0., .25, worn) : 1.);
  vec4 under = vec4(stain, 1.) * thin;
  under += vec4(0., 0., 0., shade) * (1. - under.a);
  color = body + under * (1. - body.a);
}`;

/** A quad for each flake that came loose, falling as it tumbles. */
export const LOOSE = `${COMMON}
uniform int first;
uniform float shadow;
out vec2 from;
flat out ivec2 own;
flat out vec3 turn;
void main() {
  int columns = textureSize(flakes, 0).x;
  own = ivec2(gl_InstanceID % columns, first + gl_InstanceID / columns);
  vec4 seed = texelFetch(flakes, own, 0);
  float t = flaking - seed.w * (span - ${FALL.toFixed(2)});
  if (t <= 0. || t > ${FALL.toFixed(2)}) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec2 id = vec2(own);
  float a = hash(id + 3.), b = hash(id + 17.), c = hash(id + 41.);
  vec2 corner = (vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.) * ${(FLAKE * 1.7).toFixed(1)};
  vec2 centre = (id + seed.xy) * ${FLAKE.toFixed(1)};
  from = centre + corner;

  // It peels, tips over an axis of its own, and falls against the air
  float axis = a * 6.283;
  float tip = (2.5 + 6. * b) * t * smoothstep(0., .5, t);
  float spin = (c - .5) * 7. * t * smoothstep(0., .6, t);
  vec2 along = vec2(cos(axis), sin(axis));
  vec2 across = vec2(-along.y, along.x);
  float facing = cos(tip);
  vec2 q = along * dot(corner, along) + across * dot(corner, across) * (abs(facing) < .12 ? .12 : facing);
  q = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * q;
  float k = 1.1 + 1.6 * b;
  float drop = 1500. / k * (t - (1. - exp(-k * t)) / k);
  float sway = (sin(t * (3. + 4. * a) + c * 6.) - sin(c * 6.)) * 16. * t;
  vec2 to = centre + q * (1. + .12 * min(1., t * 3.)) + vec2(sway, drop) + shadow * vec2(3., 7.) * min(1., t * 5.);
  turn = vec3(facing, sin(tip), smoothstep(${FALL.toFixed(2)}, ${(FALL * 0.75).toFixed(2)}, t));
  gl_Position = vec4(to.x / size.x * 2. - 1., 1. - (to.y - top) / size.y * 2., 0., 1.);
}`;

export const FALLING = `${COMMON}${CRUST}
uniform float shadow;
in vec2 from;
flat in ivec2 own;
flat in vec3 turn;
out vec4 color;
void main() {
  Flake flake;
  vec4 body = bodyAt(from, flake);
  if (flake.cell != own || flake.edge < 0. || body.a <= 0.) discard;
  if (shadow > 0.) { color = vec4(0., 0., 0., .2 * body.a * turn.z); return; }
  // Its underside is flat and dull; light catches it as it tips
  vec3 back = vec3(.20, .055, .04) * body.a;
  body.rgb = (turn.x > 0. ? body.rgb : back) * (.75 + .3 * abs(turn.x)) + .09 * max(0., turn.y) * body.a * vec3(1., .7, .6);
  color = body * turn.z;
}`;
