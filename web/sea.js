// The background: one shader that draws the sky over the sea, the water below, and the crossing between them.
const FRAG = `precision highp float;
uniform vec2 R; uniform float T, D, S, K, U, HR, LS; uniform vec4 H; uniform vec2 L; uniform vec3 C, G;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .15; }
vec3 sky(vec2 q, float y) {
  vec3 c = mix(vec3(1., .86, .66), vec3(.985, .70, .56), smoothstep(.28, .72, y));
  c = mix(c, vec3(.86, .55, .60), smoothstep(.62, 1.05, y));
  float cloud = smoothstep(.5, .85, fbm(vec2(q.x * 1.1 + T * .008, y * 5.5)));
  c = mix(c, vec3(1., .91, .80), cloud * .5);
  float d = length(q - vec2(0., .40));
  c += vec3(1., .72, .38) * .30 * exp(-d * d * 9.);
  return mix(c, vec3(1., .955, .82), smoothstep(.206, .201, d));
}
vec3 surface(vec2 q, float y) {
  float hz = .27, d = hz - y;
  if (d < 0.) return sky(q, y);
  float z = .1 / (d + .014), far = smoothstep(0., .07, d);
  float n = noise(vec2(q.x * z * 7., z * 11. + T * .55)) * .6 + noise(vec2(q.x * z * 15. - T * .3, z * 23. + T * .8)) * .4;
  vec3 c = mix(vec3(.05, .40, .42), vec3(.02, .20, .25), smoothstep(0., hz, d));
  c = mix(c, vec3(.93, .62, .52), (1. - far) * .62 + far * smoothstep(.55, .9, n) * .30);
  float path = smoothstep(.02, .13, y) * exp(-pow(q.x / (.13 + d * .75), 2.));
  return c + vec3(1., .80, .50) * path * mix(.35, smoothstep(.54, .78, n) * .75, far);
}
vec3 water(vec2 q, float y) {
  vec3 top = mix(vec3(.04, .42, .42), vec3(.015, .17, .22), smoothstep(0., .8, D));
  vec3 low = mix(vec3(.02, .32, .36), vec3(.008, .07, .11), smoothstep(0., .8, D));
  vec3 c = mix(low, top, smoothstep(-.1, 1.1, y));
  vec2 v = vec2(q.x + .25, 1.55 - y); float a = atan(v.x, v.y);
  float ray = noise(vec2(a * 9., T * .13)) * noise(vec2(a * 21. + 5., T * .19 + 3.));
  c += vec3(.55, .85, .70) * ray * smoothstep(-.1, 1.1, y) * .42 * (1. - smoothstep(.05, .75, D));
  for (int i = 0; i < 3; i++) {
    float f = float(i), s = 5. + f * 4.;
    vec2 g = vec2(q.x + f * .37 + sin(T * .15 + f) * .02, y - S * (.55 - f * .14) - T * (.012 - f * .002)) * s, id = floor(g);
    float h = hash(id + f * 17.);
    vec2 o = vec2(hash(id + 3.1), hash(id + 8.7)) * .7 + .15;
    float r = .012 + h * .035, e = length(fract(g) - o), on = step(.8, h) * .6;
    c += mix(vec3(.75, .95, .90), C, step(.9, h) * D) * on * smoothstep(r, r * .25, e) * (.25 + .35 * sin(T * (.4 + h) + h * 40.) * D + .2);
  }
  float bed = (D - .72) * .75 + fbm(vec2(q.x * 1.6 + 4., 1.)) * .17 - .08;
  c = mix(c, vec3(.006, .045, .07), smoothstep(.02, -.02, y - bed) * step(.72, D) * .85);
  vec2 l = (vec2(gl_FragCoord.x, R.y - gl_FragCoord.y) - L) / R.y; float ld = dot(l, l);
  return c + (C * exp(-ld * 9.) * .20 + G * exp(-ld * 3.5) * .09) * LS;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y);
  float y = 1. - p.y / R.y; vec2 q = vec2((p.x - .5 * R.x) / R.y, y);
  vec2 b = abs(p - H.xy - H.zw * .5) - H.zw * .5 + HR;
  float under = max(U, smoothstep(1., -1., length(max(b, 0.)) + min(max(b.x, b.y), 0.) - HR) * step(1., H.z));
  float line = p.y / R.y - (K * 1.14 - .07) + sin(q.x * 6. + T * 1.1) * .012 + sin(q.x * 13. - T * 1.7) * .006;
  if (K > 0.) under *= smoothstep(-.002, .002, line);
  vec3 c = under <= 0. ? surface(q, y) : under >= 1. ? water(q, y) : mix(surface(q, y), water(q, y), under);
  if (K > 0. && K < 1.) c += vec3(1., .95, .85) * (exp(-abs(line) * 260.) * .8 + exp(-max(line, 0.) * 22.) * .22 * step(0., line));
  gl_FragColor = vec4(c + (hash(p + fract(T)) - .5) * .012, 1.);
}`;

export function sea(canvas, still, view) { // view(now) gives the camera for this frame
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  const build = () => {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0, 1); }'], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
    return Object.fromEntries('R T D S K U HR LS H L C G'.split(' ').map(n => [n, gl.getUniformLocation(prog, n)]));
  };
  let u = gl && build();
  if (!u) { document.documentElement.classList.add('no-sea'); return () => {}; } // CSS gradients take over

  let scale = Math.min(devicePixelRatio, 1.25) * .8, slow = 0, last = 0, frozen = still;
  const draw = now => {
    const w = Math.round(innerWidth * scale), h = Math.round(innerHeight * scale);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const v = view(), px = a => a.map(n => n * scale);
    gl.uniform2f(u.R, w, h); gl.uniform1f(u.T, frozen ? 40 : now / 1000 + 40);
    gl.uniform1f(u.D, v.depth); gl.uniform1f(u.S, v.scroll); gl.uniform1f(u.K, v.rise); gl.uniform1f(u.U, v.under ? 1 : 0);
    gl.uniform4f(u.H, ...px(v.hole)); gl.uniform1f(u.HR, v.radius * scale);
    gl.uniform2f(u.L, ...px(v.lamp)); gl.uniform1f(u.LS, v.glow); gl.uniform3f(u.C, ...v.tint); gl.uniform3f(u.G, ...v.halo);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // Weak graphics: draw fewer pixels first, then stop animating and only redraw on scroll.
  const loop = now => {
    if (frozen) return;
    slow = slow * .95 + Math.min(now - last, 200) * .05; last = now;
    if (slow > 27 && now > 2500) { if (scale > .3) { scale *= .75; slow = 16; } else frozen = slow > 60; }
    draw(now); requestAnimationFrame(loop);
  };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); frozen = true; });
  canvas.addEventListener('webglcontextrestored', () => { u = build(); frozen = still; frozen ? draw(0) : requestAnimationFrame(loop); });
  frozen ? draw(0) : requestAnimationFrame(loop);
  return () => { if (frozen && !gl.isContextLost()) draw(0); };
}
