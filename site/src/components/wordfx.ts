/**
 * Palavra gigante que ganha ondas + pontilhado (dithering 4×4, como os fundos do Paper
 * Shaders do teaser, das Coleções e da newsletter) na região do mouse.
 *
 * O texto continua no DOM (nítido, acessível, com a animação de entrada do SplitText).
 * Por onde o mouse passa ficam "marcas" circulares: dentro delas um canvas WebGL desenha
 * as letras ondulando e pontilhadas, e as mesmas marcas viram uma máscara CSS que apaga
 * o texto do DOM ali. Cada marca dura alguns segundos e encolhe até a palavra voltar a
 * ficar sólida. As duas partes somam 1, então a borda é contínua.
 */
const STAMPS = 24;
const LIFE = 3.2; // segundos até uma marca sumir

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `
precision highp float;
uniform sampler2D uText;
uniform vec2 uRes;      // px do canvas
uniform float uDpr;
uniform float uTime;
uniform vec3 uPts[${STAMPS}]; // marcas: x, y, raio (px CSS, y para baixo)
uniform vec2 uMouse;    // centro dos anéis das ondas
uniform vec3 uFront;
uniform vec3 uHot;

float bayer4(vec2 c){
  vec2 i = mod(floor(c), 4.);
  float m[16];
  m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;
  m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
  int k = int(i.y * 4. + i.x);
  float v = 0.;
  for (int j = 0; j < 16; j++) if (j == k) v = m[j];
  return (v + .5) / 16.;
}

void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr; // px CSS, y para baixo
  // 1 - produto das marcas: a mesma conta da máscara CSS do texto (borda de 40% do raio)
  float keep = 1.;
  for (int i = 0; i < ${STAMPS}; i++) {
    vec3 q = uPts[i];
    if (q.z > 0.) keep *= clamp((length(px - q.xy) - .6 * q.z) / (.4 * q.z), 0., 1.);
  }
  float m = 1. - keep;
  if (m <= 0.) { gl_FragColor = vec4(0.); return; }

  // pixel grosso do pontilhado (3 px CSS), como os fundos do site
  float cell = 3.;
  vec2 c = (floor(px / cell) + .5) * cell;

  // ondas: o texto escorre em senoides e em anéis que saem do cursor
  vec2 head = uMouse;
  float r = length(c - head);
  vec2 dir = r > 0. ? (c - head) / r : vec2(0.);
  vec2 off = vec2(sin(c.y * .035 + uTime * 2.6) * 18., cos(c.x * .022 - uTime * 2.1) * 12.);
  off += dir * sin(r * .07 - uTime * 6.) * 10.;
  vec2 uv = (c + off * m) / (uRes / uDpr);
  float a = texture2D(uText, uv).a;

  // tom com faixas que correm (o "warp" do dithering)
  float band = .5 + .5 * sin(r * .045 - uTime * 3. + sin(c.x * .01 + uTime) * 2.);
  float tone = a * mix(.35, 1., band);
  float dot = step(bayer4(px / cell), tone);

  vec3 col = mix(uFront, uHot, smoothstep(.35, .95, m) * band);
  float alpha = dot * m;
  gl_FragColor = vec4(col * alpha, alpha);
}`;

function hexRgb(h: string) {
  const n = parseInt(h.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function wordFx(word: HTMLElement, line: HTMLElement, opts: { radius?: number; front?: string; hot?: string } = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'wordfx';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' });
  word.append(canvas);
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) return { setEnabled() {}, redraw() {} };

  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const uRes = U('uRes'), uDpr = U('uDpr'), uTime = U('uTime'), uPts = U('uPts'), uMouse = U('uMouse');
  gl.uniform3fv(U('uFront'), hexRgb(opts.front ?? '#F2F0EB'));
  gl.uniform3fv(U('uHot'), hexRgb(opts.hot ?? '#FF4A1C'));
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const dpr = Math.min(devicePixelRatio, 1.5);
  let W = 0, H = 0, skewT = 0, lcy = 0;

  /** redesenha as letras num canvas 2D nas mesmas posições do DOM (sem as transformações da entrada) */
  function redraw() {
    W = word.clientWidth;
    H = word.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    const c2 = document.createElement('canvas');
    c2.width = canvas.width;
    c2.height = canvas.height;
    const ctx = c2.getContext('2d')!;
    const cs = getComputedStyle(line);
    const fs = parseFloat(cs.fontSize);
    ctx.scale(dpr, dpr);
    ctx.font = `900 ${fs}px ${cs.fontFamily}`;
    // o site usa wdth 68; o canvas só aceita palavras-chave, então desenha condensado e ajusta a largura de cada letra
    (ctx as CanvasRenderingContext2D & { fontStretch: string }).fontStretch = 'extra-condensed';
    ctx.fillStyle = '#fff';
    // skewX(-6deg) do .hero__word-line, com origem no centro da linha
    const lx = line.offsetLeft + line.offsetWidth / 2;
    const ly = line.offsetTop + line.offsetHeight / 2;
    const skew = Math.tan((parseFloat(cs.getPropertyValue('--wordfx-skew')) || -6) * (Math.PI / 180));
    skewT = skew;
    lcy = line.offsetHeight / 2;
    ctx.translate(lx, ly);
    ctx.transform(1, 0, skew, 1, 0, 0);
    ctx.translate(-lx, -ly);
    const chars = line.querySelectorAll<HTMLElement>('.char, div');
    const lh = parseFloat(cs.lineHeight) || fs * 0.8;
    chars.forEach((ch) => {
      const t = cs.textTransform === 'uppercase' ? (ch.textContent ?? '').toLocaleUpperCase('pt-BR') : (ch.textContent ?? '');
      if (!t.trim()) return;
      const m = ctx.measureText(t);
      const asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
      // a caixa do char tem a altura da linha; a linha de base fica no meio-leading + ascendente
      const pad = parseFloat(getComputedStyle(ch).paddingTop) || 0;
      // a posição do char pode ser relativa à própria linha (o SplitText a posiciona)
      const ox = ch.offsetParent === line ? line.offsetLeft : 0;
      const oy = ch.offsetParent === line ? line.offsetTop : 0;
      const base = oy + ch.offsetTop + pad + (lh - (asc + desc)) / 2 + asc;
      const sx = ch.offsetWidth / m.width;
      ctx.save();
      ctx.translate(ox + ch.offsetLeft, base);
      ctx.scale(sx, 1);
      ctx.fillText(t, 0, 0);
      ctx.restore();
    });
    gl!.bindTexture(gl!.TEXTURE_2D, tex);
    gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, c2);
  }

  // marcas: a mais nova segue o cursor; ao andar, ela fica para trás e nasce outra.
  // Cada uma vive LIFE segundos: segura o tamanho por um tempo e depois encolhe.
  const R = opts.radius ?? 150;
  type Stamp = { x: number; y: number; age: number; r: number; r0?: number };
  let stamps: Stamp[] = []; // marcas deixadas, envelhecendo
  let head: Stamp | null = null; // a marca viva, no cursor
  let drop = { x: 0, y: 0 }; // onde caiu a última marca
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  let over = false, enabled = false, raf = 0, last = performance.now();
  const arr = new Float32Array(STAMPS * 3);

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') moveTo(e.clientX, e.clientY);
  };
  // dedo: eventos de toque continuam chegando enquanto a página rola (os de ponteiro são cancelados)
  const onTouch = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) moveTo(t.clientX, t.clientY);
  };
  const moveTo = (cx: number, cy: number) => {
    const r = word.getBoundingClientRect();
    const sx = r.width / W || 1, sy = r.height / H || 1; // a palavra pode estar escalada pela rolagem
    const x = (cx - r.left) / sx, y = (cy - r.top) / sy;
    // perto das letras? (caixa da linha com folga do raio)
    const lb = line.getBoundingClientRect();
    over = cx > lb.left - R * 0.5 && cx < lb.right + R * 0.5 && cy > lb.top - R * 0.25 && cy < lb.bottom + R * 0.5;
    if (!over) return void start();
    const entering = !head;
    if (entering) {
      mouse.sx = x;
      mouse.sy = y;
      head = { x, y, age: 0, r: R * 0.4 };
      drop = { x, y };
    }
    mouse.x = x;
    mouse.y = y;
    head!.x = x;
    head!.y = y;
    // deixa marcas pelo caminho, a cada 35% do raio (mesmo com o mouse rápido, sem buracos)
    const step = R * 0.35;
    let d = Math.hypot(x - drop.x, y - drop.y);
    while (d > step) {
      drop.x += ((x - drop.x) / d) * step;
      drop.y += ((y - drop.y) / d) * step;
      stamps.unshift({ x: drop.x, y: drop.y, age: 1e-3, r: head!.r });
      d -= step;
    }
    stamps = stamps.slice(0, STAMPS - 1);
    start();
  };
  const onLeave = () => ((over = false), start());

  function frame(now: number) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!over && head) {
      // saiu da região: a marca do cursor também fica e envelhece
      head.age = 1e-3;
      stamps.unshift(head);
      head = null;
    }
    if (head) head.r += (R - head.r) * (1 - Math.pow(0.85, dt * 60)); // cresce até o raio cheio
    for (const s of stamps) {
      if (s.age === 0) continue;
      s.age += dt;
      const t = Math.min(s.age / LIFE, 1);
      // fica quase cheia por ~1/3 da vida e depois encolhe suave até sumir
      s.r0 ??= s.r;
      s.r = s.r0 * (1 - Math.pow(t, 2.2));
    }
    stamps = stamps.filter((s) => s.age < LIFE && s.r > 2);
    mouse.sx += (mouse.x - mouse.sx) * (1 - Math.pow(0.88, dt * 60));
    mouse.sy += (mouse.y - mouse.sy) * (1 - Math.pow(0.88, dt * 60));

    const all = head ? [head, ...stamps] : stamps;
    arr.fill(0);
    all.forEach((s, i) => {
      arr[i * 3] = s.x;
      arr[i * 3 + 1] = s.y;
      arr[i * 3 + 2] = s.r;
    });

    // máscara do texto do DOM: o mesmo conjunto de marcas, com buraco onde o shader desenha
    line.style.maskImage = all.length
      ? all
          .map((s) => {
            // desfaz o skew da linha: a máscara é aplicada antes da transformação
            const y = s.y - line.offsetTop;
            const x = s.x - line.offsetLeft - skewT * (y - lcy);
            return `radial-gradient(circle ${s.r}px at ${x}px ${y}px, #0000 60%, #000 100%)`;
          })
          .join(', ')
      : '';
    line.style.maskComposite = all.length > 1 ? 'intersect' : '';
    (line.style as CSSStyleDeclaration & { webkitMaskImage: string }).webkitMaskImage = line.style.maskImage;

    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.uniform2f(uRes, canvas.width, canvas.height);
    gl!.uniform1f(uDpr, dpr);
    gl!.uniform1f(uTime, now / 1000);
    gl!.uniform3fv(uPts, arr);
    gl!.uniform2f(uMouse, mouse.sx, mouse.sy);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);

    if (!all.length && !over) return void (raf = 0);
    raf = requestAnimationFrame(frame);
  }
  function start() {
    if (!enabled || raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  const host = word.parentElement ?? document.body;
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerleave', onLeave);
  host.addEventListener('touchstart', onTouch, { passive: true });
  host.addEventListener('touchmove', onTouch, { passive: true });
  host.addEventListener('touchend', onLeave);
  host.addEventListener('touchcancel', onLeave);
  let rt = 0;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = window.setTimeout(redraw, 150);
  });

  return {
    /** liga depois da entrada das letras (antes disso o canvas não bate com o DOM animado) */
    setEnabled(v: boolean) {
      enabled = v;
      if (v) redraw();
    },
    redraw,
  };
}
