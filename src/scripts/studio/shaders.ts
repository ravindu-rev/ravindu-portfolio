import { CELLS, PORTRAIT, SIDE } from "./formations";

const n = (value: number) => value.toFixed(5);

/** How far apart the first and the last point start, and how long each one flies. Together one whole step. */
export const START = 0.58, FLIGHT = 0.42;

const cells = `
const float CELLS = ${n(CELLS)}, PORTRAIT = ${n(PORTRAIT)};
float hash(uvec2 c) {
  uint h = c.x * 374761393u + c.y * 668265263u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  return float((h ^ (h >> 16u)) & 65535u) / 65535.;
}
// When a cell of the portrait lets go: the edge of the body first, the face last.
float leave(vec2 cell) {
  float far = min(distance((cell + .5) / CELLS, vec2(.4565, .1993)) / 1.7, 1.);
  return (1. - far) * .42 + hash(uvec2(cell)) * .16;
}
uniform sampler2D uPhoto;
// The browser picks one of three sizes of the photo. The numbers here are for the one that is 720 wide.
vec4 blurred(vec2 uv, float level) { return textureLod(uPhoto, uv, max(0., level + log2(float(textureSize(uPhoto, 0).x) / 720.))); }`;

/**
 * Light on the person. The photo already holds the light of the studio lamp at REST. What a lamp somewhere else
 * would add or take away is worked out from the relief, so with a white lamp at REST the photo stays as it is.
 */
const relight = `
uniform sampler2D uRelief;
uniform vec3 uSpot;  // the lamp, in heights of the portrait from its top left corner
uniform vec3 uLight; // the colour of the lamp
const vec3 REST = vec3(.395, .079, .885);
float key(vec3 n, vec3 p, vec3 lamp, out float rim) {
  vec3 v = lamp - p;
  float far = dot(v, v), fall = 2. / (1. + 1.58 * far);
  v /= sqrt(far);
  rim = .9 * pow(1. - n.z, 1.3) * max(dot(n.xy, v.xy), 0.) * fall;
  return 1.5 * max((dot(n, v) + .15) / 1.15, 0.) * fall;
}
vec3 relight(vec3 c, vec2 uv) {
  vec3 r = textureLod(uRelief, uv, 0.).rgb;
  vec2 s = r.xy * 2. - 1.;
  vec3 n = vec3(s, sqrt(max(.04, 1. - dot(s, s)))), p = vec3(uv.x / PORTRAIT, uv.y, r.z * .26);
  float rim0, rim1, k0 = key(n, p, REST, rim0), k1 = key(n, p, uSpot, rim1);
  return c * (.34 * (.75 + .25 * uLight) + k1 * uLight) / (.34 + k0) + max(rim1 * uLight - rim0, 0.) * .32;
}`;

const screen = `
const vec2 corners[3] = vec2[3](vec2(-1., -1.), vec2(3., -1.), vec2(-1., 3.));
void main() { gl_Position = vec4(corners[gl_VertexID], 0., 1.); }`;

/** The studio wall: plaster, the painted letters, the light of the lamp and the shadow of the person. */
export const wall = {
  vertex: screen,
  fragment: `${cells}
uniform sampler2D uLeft, uRight;
uniform vec3 uLamp, uLight;           // in CSS pixels, from the top left corner of the window
uniform float uDensity, uHeight, uScroll, uAway, uBody;
uniform vec4 uPerson, uBoxLeft, uBoxRight; // left, top, width, height
out vec4 color;

vec2 slope(vec2 p) { // of a soft, uneven surface
  vec2 i = floor(p), f = p - i, u = f * f * (3. - 2. * f), d = 6. * f * (1. - f);
  uvec2 at = uvec2(ivec2(i) + 65536);
  float a = hash(at), b = hash(at + uvec2(1, 0)), c = hash(at + uvec2(0, 1)), e = hash(at + 1u);
  return d * (vec2(b - a, c - a) + (a - b - c + e) * u.yx);
}

float shadow(vec2 p) {
  vec2 q = p + (uLamp.xy - p) * uAway / uLamp.z, uv = (q - uPerson.xy) / uPerson.zw;
  if (uv.x < -.2 || uv.x > 1.2 || uv.y < -.2) return 0.;
  float sum = 0.;
  for (int i = 0; i < 16; i++) {
    float r = sqrt((float(i) + .5) / 16.), a = float(i) * 2.39996;
    sum += blurred(uv + vec2(cos(a) * PORTRAIT, sin(a)) * r * .036, 3.6).a;
  }
  return sum / 16.;
}

float ink(sampler2D words, vec4 box, vec2 p) {
  vec2 uv = (p - box.xy) / box.zw;
  return uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1. ? 0. : textureLod(words, uv, 0.).r;
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uHeight - gl_FragCoord.y) / uDensity, on = p + vec2(0., uScroll);
  vec2 d = uLamp.xy - p;
  vec3 dir = normalize(vec3(d, uLamp.z));
  vec3 plaster = normalize(vec3(slope(on / 5.5) * .05 + slope(on / 61.) * .035, 1.));
  float dark = 0.;
  if (uBody > 0.) {
    vec2 uv = (p - uPerson.xy) / uPerson.zw;
    dark = shadow(p) * .84;
    if (uv.x > -.3 && uv.x < 1.3 && uv.y > -.3) dark = 1. - (1. - dark) * (1. - .16 * blurred(uv + vec2(0., -.012), 5.5).a);
    dark *= uBody;
  }
  float lamp = max(dot(plaster, dir), 0.) * dir.z * dir.z * (1. - dark);
  vec3 light = .26 * (.8 + .2 * uLight) * (1. - .25 * dark) + .70 * lamp * uLight;
  vec3 c = vec3(.800, .817, .803) * light;

  float letters = ink(uLeft, uBoxLeft, p) + ink(uRight, uBoxRight, p);
  if (letters > 0.) { // paint shines a little where it mirrors the lamp
    float shine = pow(max(dot(plaster, normalize(dir + vec3(0., 0., 1.))), 0.), 26.) * (1. - dark);
    c = mix(c, vec3(.0052, .0055, .0053) + .005 * light + .010 * shine * uLight, letters);
  }
  float grain = hash(uvec2(gl_FragCoord.xy)) - .5;
  color = vec4(pow(c, vec3(1. / 2.2)) + grain * .011, 1.);
}`,
};

/** The person in front of the wall. Cells whose point has left, or has not come yet, are not drawn. */
export const person = {
  vertex: `
uniform vec4 uPerson;
uniform vec2 uView;
out vec2 vUv;
void main() {
  vUv = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 p = (uPerson.xy + vUv * uPerson.zw) / uView * 2. - 1.;
  gl_Position = vec4(p.x, -p.y, 0., 1.);
}`,
  fragment: `${cells}${relight}
uniform float uStep; // of the way from the portrait, or to it
uniform bool uComing;
in vec2 vUv;
out vec4 color;
void main() {
  vec4 t = texture(uPhoto, vUv);
  vec2 cell = floor(vec2(vUv.x, vUv.y * PORTRAIT) * CELLS);
  float start = leave(cell), near = uComing ? 1. - smoothstep(0., .10, uStep - start - ${n(FLIGHT)}) : smoothstep(-.10, 0., uStep - start);
  if (uComing ? uStep < start + ${n(FLIGHT)} : uStep > start) discard;
  if (near > 0.) t = mix(t, blurred((cell + .5) / CELLS / vec2(1., PORTRAIT), 2.6), near); // turns into one plain tile first
  vec3 c = pow(t.rgb / max(t.a, .001), vec3(2.2));
  color = vec4(pow(clamp(relight(c, vUv), 0., 1.), vec3(1. / 2.2)) * t.a, t.a);
}`,
};

/** 14,400 points on their way from one picture to the next. Drawn twice: first the shadows on the wall, then the points. */
export const points = {
  vertex: `${cells}${relight}
uniform highp sampler2DArray uPoints;
uniform int uFrom, uTo;
uniform float uStep, uDensity, uFlow, uAway, uFaint;
uniform bool uShadow;
uniform vec3 uBoxFrom, uBoxTo; // left, top, width
uniform vec4 uTurn;            // angles of the two pictures, for those that stand in space
uniform vec2 uView;
uniform vec3 uLamp;
flat out vec4 vColor;
flat out vec3 vLamp;
flat out vec3 vShape; // 0 square to 1 round, edge of the point in the sprite, softness of the edge

vec3 stand(vec4 place, vec3 box, vec2 turn, out float near) {
  vec3 p = place.xyz;
  near = 0.;
  if (turn != vec2(0.)) {
    vec3 q = p - vec3(.5, .43, 0.);
    vec2 s = sin(turn), c = cos(turn);
    q = vec3(c.x * q.x + s.x * q.z, q.y, c.x * q.z - s.x * q.x);
    q = vec3(q.x, c.y * q.y + s.y * q.z, c.y * q.z - s.y * q.y);
    near = q.z;
    p = vec3(vec2(.5, .43) + q.xy / (1. - q.z * .5), .012);
  }
  return vec3(box.xy + p.xy * box.z, p.z * box.z);
}

void main() {
  ivec2 at = ivec2(gl_VertexID % ${SIDE}, gl_VertexID / ${SIDE});
  vec4 a = texelFetch(uPoints, ivec3(at, uFrom * 2), 0), b = texelFetch(uPoints, ivec3(at, uTo * 2), 0);
  vec4 ax = texelFetch(uPoints, ivec3(at, uFrom * 2 + 1), 0), bx = texelFetch(uPoints, ivec3(at, uTo * 2 + 1), 0);
  float h = hash(uvec2(at)), g = hash(uvec2(at) + 311u);
  bool person = uFrom == 0, coming = uTo == 0;
  float start = person ? leave(floor(a.xy * CELLS)) : coming ? leave(floor(b.xy * CELLS)) : mix(h, bx.z, .84) * ${n(START)};
  float t = clamp((uStep - start) / ${n(FLIGHT)}, 0., 1.), way = t * t * t * (t * (6. * t - 15.) + 10.), air = 4. * t * (1. - t);

  float nearA, nearB;
  vec3 from = stand(a, uBoxFrom, uTurn.xy, nearA), to = stand(b, uBoxTo, uTurn.zw, nearB);
  if (person) from.z = uAway;
  if (coming) to.z = uAway;
  vec3 p = mix(from, to, way);
  vec2 across = vec2(from.y - to.y, to.x - from.x);
  p.xy += air * (across * (g - .5) * .34 + vec2(cos(h * 6.283), sin(h * 6.283)) * (8. + 26. * g));
  p.z += air * (14. + 60. * h);

  float ra = a.w * uBoxFrom.z * (1. + nearA * .9), rb = b.w * uBoxTo.z * (1. + nearB * .9), r = mix(ra, rb, way);
  if (ra > 0. && rb > 0.) r = mix(r, max(r, .85), min(1., air * 3.));
  // events on their way to the readers
  float beat = mix(ax.y, bx.y, step(.5, way));
  if (beat >= 0.) r *= 1. + 1.5 * smoothstep(.72, .96, fract(beat - uFlow)) * (1. - smoothstep(.97, 1., fract(beat - uFlow)));

  // a cell of the photo that is still in its place, or has arrived, is drawn with the photo
  bool resting = (person && t <= 0.) || (coming && t >= 1.);
  float ball = person ? smoothstep(0., .35, t) : coming ? 1. - smoothstep(.65, 1., t) : 1.;

  float shade = mix(ax.x, bx.x, way) + clamp(-mix(nearA, nearB, way), 0., .4) * .9;
  vec3 c = mix(vec3(.0072, .0075, .0072), vec3(.42, .43, .42) * (.5 + .5 * uLight), clamp(shade, 0., .85));
  float photo = person ? 1. - smoothstep(.12, .75, t) : coming ? smoothstep(.25, .88, t) : 0.;
  if (photo > 0.) {
    vec2 uv = (person ? a.xy : b.xy) / vec2(1., PORTRAIT);
    vec4 s = blurred(uv, 2.6);
    c = mix(c, relight(pow(s.rgb / max(s.a, .001), vec3(2.2)), uv), photo);
  }

  vec2 to2 = p.xy - uLamp.xy;
  float grow = 0.;
  float seen = 1. - uFaint * air * (1. - photo); // paler on the way, because the way leads behind the text
  vColor = vec4(c, seen);
  if (uShadow) {
    p.xy += to2 * p.z / max(uLamp.z - p.z, 60.);
    grow = .6 + p.z * .05;
    vColor = vec4(vec3(.012, .014, .013), .42 / (1. + p.z * .035) * (person || coming ? 1. - photo : 1.) * seen);
  }
  r += grow;
  vLamp = normalize(vec3(-to2, uLamp.z));
  float size = 2. * r * uDensity + (uShadow ? 0. : 1.5);
  vShape = vec3(ball, size / max(2. * r * uDensity, .01), min(1., .75 / max(r * uDensity, .01)));
  vec2 clip = p.xy / uView * 2. - 1.;
  gl_Position = resting || r - grow <= 0.02 ? vec4(2., 2., 2., 1.) : vec4(clip.x, -clip.y, 0., 1.);
  gl_PointSize = size;
}`,
  fragment: `
uniform bool uShadow;
uniform vec3 uLight;
flat in vec4 vColor;
flat in vec3 vLamp;
flat in vec3 vShape;
out vec4 color;
void main() {
  vec2 q = (gl_PointCoord * 2. - 1.) * vShape.y;
  float far = mix(max(abs(q.x), abs(q.y)), length(q), vShape.x);
  float a = uShadow ? vColor.a * (1. - smoothstep(.1, 1., far)) : 1. - smoothstep(1. - vShape.z, 1. + vShape.z, far);
  if (!uShadow) a *= vColor.a;
  if (a <= .002) discard;
  vec3 c = vColor.rgb;
  if (!uShadow && vShape.x > .5) { // a small dark ball that mirrors the lamp
    vec3 n = vec3(q, sqrt(max(0., 1. - dot(q, q))));
    c += uLight * pow(max(dot(n, normalize(vLamp + vec3(0., 0., 1.))), 0.), 14.) * .10;
  }
  color = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)) * a, a);
}`,
};
