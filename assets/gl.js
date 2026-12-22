// Tiny WebGL2 helpers, shared by every canvas on the site.
export const QUAD = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;

export function program(gl, vs, fs, feedback) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
  }
  if (feedback) gl.transformFeedbackVaryings(p, feedback, gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
  return { p, u };
}

export const loadImage = src => new Promise((ok, no) => {
  const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src;
});

export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const coarse = matchMedia('(pointer: coarse)').matches;

// Smoothed pointer in viewport pixels; wanders by itself when nobody is there.
export const pointer = { x: innerWidth / 2, y: innerHeight * .45, tx: innerWidth / 2, ty: innerHeight * .45, last: -1e9, down: false };
if (!still) {
  const move = e => { pointer.tx = e.clientX; pointer.ty = e.clientY; pointer.last = performance.now(); };
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerdown', move, { passive: true });
}
export function stepPointer(now, dt) {
  if (still) return;
  if (now - pointer.last > 4000) {
    const t = now / 1000;
    pointer.tx = innerWidth * (.5 + .33 * Math.sin(t * .37) * Math.cos(t * .21));
    pointer.ty = innerHeight * (.45 + .25 * Math.sin(t * .29 + 1));
  }
  const k = 1 - Math.exp(-dt * 7);
  pointer.x += (pointer.tx - pointer.x) * k; pointer.y += (pointer.ty - pointer.y) * k;
}

// One rAF loop per page. With reduced motion it only draws when asked to.
export function loop(draw) {
  let prev = 0;
  const frame = now => {
    const dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now;
    stepPointer(now, dt); draw(now / 1000, dt);
    if (!still) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  if (still) addEventListener('resize', () => requestAnimationFrame(frame));
  return () => still && requestAnimationFrame(frame);
}
