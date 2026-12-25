{
// The paintings move: the game's own sea, drawn over the still picture. Without it (old browser, reduced motion) the still picture stays.
const POINT = 'attribute vec2 q; varying vec2 v_tex_coord; void main() { v_tex_coord = q * 0.5 + 0.5; gl_Position = vec4(q, 0.0, 1.0); }';
const HEAD = 'precision highp float;\n#define v_color_mix vec4(1.0)\nvarying vec2 v_tex_coord; uniform float u_time; uniform sampler2D u_texture, u_motion, u_water, u_sheet, u_soft, u_swash; uniform vec4 u_view, u_wind, u_moon, u_shore, u_beach, u_whirl, u_mirror; uniform vec3 u_deep, u_mid, u_lit, u_spray, u_glow;\n';
const load = src => new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = no; i.src = src; });

async function wake(still) {
  const name = still.currentSrc.replace(/.*\//, '').replace(/\..*/, ''), plan = LIVING[name]; if (!plan) return;
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', {alpha: false, antialias: false, powerPreference: 'low-power'});
  if (!gl || !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision) return;
  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, POINT)); gl.attachShader(program, shader(gl.FRAGMENT_SHADER, HEAD + plan.shader)); gl.linkProgram(program); gl.useProgram(program);
  const paint = await load(still.currentSrc), small = document.createElement('canvas'); small.width = 48; small.height = Math.round(48 * paint.naturalHeight / paint.naturalWidth);
  const brush = small.getContext('2d'); brush.imageSmoothingQuality = 'high'; brush.drawImage(paint, 0, 0, small.width, small.height);
  const [water, motion, sheet, swash] = await Promise.all([`${name}_water`, `${name}_motion`, 'sheet', `${name}_extra`].map(f => load(`/img/${f}.webp`)));
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  Object.entries({u_texture: paint, u_soft: small, u_water: water, u_motion: motion, u_sheet: sheet, u_swash: swash}).forEach(([key, image], unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    for (const size of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, size, gl.LINEAR);
    gl.uniform1i(gl.getUniformLocation(program, key), unit);
  });
  for (const [key, v] of Object.entries(plan.values)) gl[`uniform${v.length}fv`](gl.getUniformLocation(program, key), v);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const q = gl.getAttribLocation(program, 'q'); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
  // Never more than a million points: enough for the eye, light for a phone.
  const wide = Math.min(paint.naturalWidth, Math.sqrt(1e6 * paint.naturalWidth / paint.naturalHeight));
  canvas.width = Math.round(wide); canvas.height = Math.round(wide * paint.naturalHeight / paint.naturalWidth); canvas.setAttribute('aria-hidden', 'true');
  gl.viewport(0, 0, canvas.width, canvas.height);
  const clock = gl.getUniformLocation(program, 'u_time'), began = performance.now(); let seen = false, turning = false;
  const turn = now => { if (!seen || document.hidden) { turning = false; return; } gl.uniform1f(clock, (now - began) / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); requestAnimationFrame(turn); };
  const go = () => { if (seen && !turning) { turning = true; requestAnimationFrame(turn); } };
  still.parentElement.querySelectorAll('canvas').forEach(old => old.remove()); still.parentElement.append(canvas); canvas.className = 'living'; requestAnimationFrame(() => canvas.classList.add('awake'));
  new IntersectionObserver(all => { seen = all[all.length - 1].isIntersecting; go(); }).observe(canvas);
  document.addEventListener('visibilitychange', go);
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && window.LIVING)
  document.querySelectorAll('img[data-living]').forEach(still => {
    let shown = '';
    const look = () => { if (still.currentSrc && still.currentSrc !== shown) { shown = still.currentSrc; wake(still).catch(problem => console.warn('The painting stays still:', problem)); } };
    if (still.complete) look(); still.addEventListener('load', look);      // a phone turned on its side loads the other painting
  });
}
