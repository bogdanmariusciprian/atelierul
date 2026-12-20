// =========================================================
// ALBUMUL: pictorul 3D. Piesele sunt corpuri adevărate, desenate de placa video (WebGL2): au
// grosime, muchii teșite care prind lumina, spate de carton și umbre moi.
//
// NU ȘTIE NIMIC DESPRE JOC. Primește, la fiecare cadru, unde e fiecare corp și îl desenează.
// Cum se mișcă piesele hotărăște album-plansa.js.
//
// Unitatea e pixelul de pe ecran, cu y în jos și z spre ochi: un corp cu z = 0 stă exact unde
// l-ar pune și pagina. Pânza e transparentă, deci planșa rămâne HTML obișnuit, dedesubt.
// Fără biblioteci: tot ce trebuie e aici.
// =========================================================

const OCHI = `
uniform vec3 uEcran; // lățimea, înălțimea, depărtarea ochiului
uniform mat3 uMasa;  // cât e înclinată masa
vec4 peEcran(vec3 l, out vec3 m) {
  m = uMasa * vec3(l.xy - uEcran.xy * .5, l.z);
  float w = 1. - m.z / uEcran.z;
  return vec4(m.x * 2. / uEcran.x, -m.y * 2. / uEcran.y, -m.z / uEcran.z * w, w);
}`;

const CORP = `
layout(location = 0) in vec3 aLoc;
layout(location = 1) in vec3 aNor;
layout(location = 2) in vec3 aUv; // u, v, felul
uniform vec3 uLoc; uniform mat3 uRot; uniform float uMar;`;

const S_PIESA = [`${OCHI}${CORP}
out vec3 vNor; out vec3 vLoc; out vec2 vUv; out vec3 vPropriu; flat out float vFel;
void main() {
  vec3 m;
  gl_Position = peEcran(uRot * aLoc * uMar + uLoc, m);
  vNor = uMasa * (uRot * aNor); vLoc = m; vUv = aUv.xy; vFel = aUv.z; vPropriu = aLoc;
}`, `
in vec3 vNor; in vec3 vLoc; in vec2 vUv; in vec3 vPropriu; flat in float vFel;
uniform vec3 uEcran; uniform mat3 uMasa; uniform mat3 uRot; uniform vec3 uLum;
uniform sampler2D uPoza; uniform sampler2D uSpate; uniform vec2 uPozaMar; uniform float uFin;
uniform float uLatura, uGros, uTimp, uFolie, uTopit, uDunga, uAprins, uStins, uAlfa;
out vec4 iese;

/* Mărită, imaginea se citește cu Catmull-Rom: rămâne clară, nu se încețoșează. Unde nu e desen
   (piese care lipsesc), imaginea e goală: culoarea se împarte la cât desen e, ca marginea piesei să
   nu se întunece. O piesă al cărei desen n-a venit se vede ca un carton gol. */
vec3 curat(vec4 c) { return c.a < .05 ? vec3(.80, .66, .47) : clamp(c.rgb / c.a, 0., 1.); }
vec3 poza(vec2 uv) {
  if (uFin < .5) return curat(texture(uPoza, uv));
  vec2 p = uv * uPozaMar, c = floor(p - .5) + .5, f = p - c;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f);
  vec2 w = w1 + w2, a = (c - 1.) / uPozaMar, b = (c + w2 / w) / uPozaMar, d = (c + 2.) / uPozaMar;
  return curat((texture(uPoza, vec2(a.x, a.y)) * w0.x + texture(uPoza, vec2(b.x, a.y)) * w.x + texture(uPoza, vec2(d.x, a.y)) * w3.x) * w0.y
             + (texture(uPoza, vec2(a.x, b.y)) * w0.x + texture(uPoza, vec2(b.x, b.y)) * w.x + texture(uPoza, vec2(d.x, b.y)) * w3.x) * w.y
             + (texture(uPoza, vec2(a.x, d.y)) * w0.x + texture(uPoza, vec2(b.x, d.y)) * w.x + texture(uPoza, vec2(d.x, d.y)) * w3.x) * w3.y);
}
float praf(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec3 N = normalize(vNor), V = normalize(vec3(0., 0., uEcran.z) - vLoc), L = normalize(uLum), c;
  float luciu = .5;
  vec2 q = vPropriu.xy / uLatura;
  if (vFel < .5) {                       // fața; când puzzle-ul e gata, muchiile se topesc
    c = poza(vUv);
    N = normalize(mix(N, uMasa * (uRot * vec3(0., 0., 1.)), uTopit));
  } else if (vFel < 1.5) {               // marginea de carton, din foi
    float h = vPropriu.z / uGros;
    c = vec3(.82, .70, .52) * (.62 + .38 * h) * (.93 + .07 * step(.5, fract(h * 4.)));
    luciu = .04;
  } else {                               // spatele: carton și un semn de întrebare
    c = mix(vec3(.80, .66, .47), vec3(.74, .59, .40), praf(q * 46.)) * (.96 + .04 * praf(q * 17. + 3.));
    float semn = texture(uSpate, clamp(q * vec2(-.95, .95) + .5, 0., 1.)).r;
    c = mix(c, vec3(.36, .22, .12), semn * .82);
    luciu = .06;
  }
  float k = .42 + .58 * max(dot(N, L), 0.) / max(L.z, .2); // o față dreaptă rămâne cu culorile ei
  c = c * min(k, 1.45) + pow(max(dot(N, normalize(L + V)), 0.), 80.) * luciu;
  if (uFolie > 0. && vFel < .5) {        // folie care face ape, la piesa nouă
    vec3 ape = .5 + .5 * cos(6.2832 * (dot(N, V) * 2.4 + (q.x + q.y) * .5 + uTimp * .1 + vec3(0., .33, .67)));
    float banda = smoothstep(.3, 1., .5 + .5 * sin((q.x * 1.3 - q.y) * 3. + uTimp * 1.8));
    c += ape * banda * uFolie * .5;
  }
  if (vFel < .5) { float d = vUv.x + vUv.y * .6 - uDunga; c += exp(-d * d * 120.) * vec3(.46, .43, .34); }
  c += uAprins * vec3(1., .82, .42) * (.16 + pow(1. - max(dot(N, V), 0.), 1.5));
  c *= 1. - uStins * .62;
  iese = vec4(c, 1.) * uAlfa;
}`];

const S_UMBRA = [`${OCHI}${CORP}
uniform vec3 uLum;
void main() {
  vec3 l = uRot * aLoc * uMar + uLoc, m;
  gl_Position = peEcran(vec3(l.xy - uLum.xy / uLum.z * l.z, 0.), m);
}`, `
uniform float uAlfa; out vec4 iese;
void main() { iese = vec4(uAlfa); }`];

const TOT = `
out vec2 vUv;
void main() { vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(vUv * 2. - 1., 0., 1.); }`;
const S_MOALE = [TOT, `
in vec2 vUv; uniform sampler2D uTex; uniform vec2 uPas; out vec4 iese;
void main() {
  float s = texture(uTex, vUv).r * .227;
  s += (texture(uTex, vUv + uPas * 1.385).r + texture(uTex, vUv - uPas * 1.385).r) * .316;
  s += (texture(uTex, vUv + uPas * 3.231).r + texture(uTex, vUv - uPas * 3.231).r) * .0703;
  iese = vec4(s);
}`];
const S_PUNE = [TOT, `
in vec2 vUv; uniform sampler2D uTex; uniform float uTarie; out vec4 iese;
void main() { iese = vec4(vec3(.03, .02, .06), 1.) * (texture(uTex, vUv).r * uTarie); }`];

const S_SCANTEI = [`${OCHI}
layout(location = 0) in vec4 aLoc; layout(location = 1) in vec4 aCul;
uniform float uDpr; out vec4 vCul;
void main() { vec3 m; gl_Position = peEcran(aLoc.xyz, m); gl_PointSize = aLoc.w * uDpr / gl_Position.w; vCul = aCul; }`, `
in vec4 vCul; out vec4 iese;
void main() { // un miez cald și patru raze
  vec2 p = abs(gl_PointCoord * 2. - 1.);
  float r = dot(p, p), a = exp(-r * 9.) * 1.3 + (exp(-p.x * 22. - p.y * 2.6) + exp(-p.y * 22. - p.x * 2.6)) * .75 * max(0., 1. - r);
  iese = vec4(vCul.rgb * a * vCul.a, 0.); // alfa 0: lumina se adună peste ce e dedesubt
}`];
const S_CONFETI = [`${OCHI}
layout(location = 0) in vec4 aLoc; layout(location = 1) in vec3 aCul; layout(location = 2) in vec2 aRot;
out vec3 vCul;
void main() {
  vec2 q = (vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.) * aLoc.w * vec2(1., .55);
  float a = cos(aRot.x), b = sin(aRot.x), c = cos(aRot.y), s = sin(aRot.y);
  vec3 p = vec3(q.x, q.y * c, q.y * s), m;
  gl_Position = peEcran(aLoc.xyz + vec3(p.x * a - p.y * b, p.x * b + p.y * a, p.z), m);
  vCul = aCul * (.55 + .6 * abs(c)) + pow(abs(c), 24.) * .25;
}`, `
in vec3 vCul; out vec4 iese;
void main() { iese = vec4(vCul, 1.); }`];

const CAP = "#version 300 es\nprecision highp float;\n";

/** Rotația în jurul celor trei axe, ca matrice pe coloane. */
function rotatie(x, y, z) {
  const a = Math.cos(x), b = Math.sin(x), c = Math.cos(y), d = Math.sin(y), e = Math.cos(z), f = Math.sin(z);
  return new Float32Array([c * e, c * f, -d, b * d * e - a * f, b * d * f + a * e, b * c, a * d * e + b * f, a * d * f - b * e, a * c]);
}

/* „?”, scris pe spatele pieselor, cu litera jocului. */
function semnul(litera) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `800 78px ${litera || "sans-serif"}`;
  g.fillText("?", 64, 68);
  return c;
}

/** Pictorul unei pânze. `corp`: ce a făcut corpuri() din puzzle-piese.js. null = browserul n-are WebGL2. */
export function faPictorul(canvas, corp, { latura, litera }) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl) return null;
  let P, vao, texPoza, texSpate, tinte, bufScantei, vaoScantei, bufConfeti, vaoConfeti, pierdut = false;
  let poza = null, W = 1, H = 1, dpr = 1, departe = 1200;

  function program([v, f]) {
    const p = gl.createProgram();
    for (const [tip, sursa] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(tip);
      gl.shaderSource(s, CAP + sursa);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) {
      throw new Error("puzzle-3d: " + (gl.getProgramInfoLog(p) || "") + gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join(" "));
    }
    const u = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  }
  function atribute(buf, pas, lista, peInstanta = 0) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    lista.forEach(([cate, de], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, cate, gl.FLOAT, false, pas * 4, de * 4);
      gl.vertexAttribDivisor(i, peInstanta);
    });
  }
  function textura(sursa, mip) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sursa);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }

  /* Tot ce ține placa video. Se reface dacă sistemul i-a luat memoria (telefon trimis în fundal). */
  function construieste() {
    P = { piesa: program(S_PIESA), umbra: program(S_UMBRA), moale: program(S_MOALE), pune: program(S_PUNE), scantei: program(S_SCANTEI), confeti: program(S_CONFETI) };
    vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const v = gl.createBuffer(), i = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, v);
    gl.bufferData(gl.ARRAY_BUFFER, corp.varfuri, gl.STATIC_DRAW);
    atribute(v, 9, [[3, 0], [3, 3], [3, 6]]);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, corp.idx, gl.STATIC_DRAW);
    vaoScantei = gl.createVertexArray(); bufScantei = gl.createBuffer();
    gl.bindVertexArray(vaoScantei);
    atribute(bufScantei, 8, [[4, 0], [4, 4]]);
    vaoConfeti = gl.createVertexArray(); bufConfeti = gl.createBuffer();
    gl.bindVertexArray(vaoConfeti);
    atribute(bufConfeti, 9, [[4, 0], [3, 4], [2, 7]], 1);
    gl.bindVertexArray(null);
    texSpate = textura(semnul(litera), true);
    texPoza = poza && textura(poza, true);
    tinte = null;
  }
  function facTinte() {
    const l = Math.max(1, Math.round((W * dpr) / 4)), h = Math.max(1, Math.round((H * dpr) / 4));
    if (tinte?.l === l && tinte.h === h) return;
    tinte?.lista.forEach((t) => { gl.deleteFramebuffer(t.fb); gl.deleteTexture(t.tex); });
    tinte = { l, h, lista: [0, 1].map(() => {
      const tex = gl.createTexture(), fb = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, l, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { tex, fb };
    }) };
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  const laPierdere = (e) => { e.preventDefault(); pierdut = true; };
  const laIntoarcere = () => { construieste(); pierdut = false; };
  canvas.addEventListener("webglcontextlost", laPierdere);
  canvas.addEventListener("webglcontextrestored", laIntoarcere);
  construieste();

  let masa = rotatie(0, 0, 0);
  function incepe({ p, u }) {
    gl.useProgram(p);
    gl.uniform3f(u.uEcran, W, H, departe);
    gl.uniformMatrix3fv(u.uMasa, false, masa);
  }
  function locul(u, b) {
    gl.uniform3f(u.uLoc, b.x, b.y, b.z);
    gl.uniformMatrix3fv(u.uRot, false, rotatie(b.rx || 0, b.ry || 0, b.rz || 0));
    gl.uniform1f(u.uMar, b.s);
  }

  /* Umbrele unor corpuri: siluetele, mutate din lumină, încețoșate și puse peste ce e deja desenat. */
  function umbre(corpuri, lum, raza, tarie) {
    if (!corpuri.length) return;
    facTinte();
    const { l, h, lista: [a, b] } = tinte, { umbra, moale, pune } = P;
    gl.disable(gl.DEPTH_TEST);
    gl.viewport(0, 0, l, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb);
    gl.clear(gl.COLOR_BUFFER_BIT);
    incepe(umbra);
    gl.uniform3fv(umbra.u.uLum, lum);
    gl.bindVertexArray(vao);
    for (const x of corpuri) {
      locul(umbra.u, x);
      gl.uniform1f(umbra.u.uAlfa, x.alfa ?? 1);
      gl.drawElements(gl.TRIANGLES, corp.felii[x.i].umbra, gl.UNSIGNED_SHORT, corp.felii[x.i].de * 2);
    }
    gl.disable(gl.BLEND);
    gl.useProgram(moale.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(moale.u.uTex, 0);
    const pas = (raza * dpr) / 4 / 2;
    for (const k of pas > 1.6 ? [0.45, 0.9] : [1]) {
      for (const [spre, dela, x, y] of [[b, a, (pas * k) / l, 0], [a, b, 0, (pas * k) / h]]) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, spre.fb);
        gl.bindTexture(gl.TEXTURE_2D, dela.tex);
        gl.uniform2f(moale.u.uPas, x, y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
    gl.enable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(pune.p);
    gl.bindTexture(gl.TEXTURE_2D, a.tex);
    gl.uniform1i(pune.u.uTex, 0);
    gl.uniform1f(pune.u.uTarie, tarie);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function piese(corpuri, lum, timp) {
    if (!corpuri.length || !texPoza) return;
    const { u } = P.piesa;
    gl.enable(gl.DEPTH_TEST);
    incepe(P.piesa);
    gl.uniform3fv(u.uLum, lum);
    gl.uniform1f(u.uTimp, timp);
    gl.uniform1f(u.uLatura, latura);
    gl.uniform1f(u.uGros, corp.gros);
    gl.uniform2f(u.uPozaMar, poza.width, poza.height);
    gl.uniform1i(u.uPoza, 0);
    gl.uniform1i(u.uSpate, 1);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texSpate);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texPoza);
    gl.bindVertexArray(vao);
    for (const x of corpuri) {
      locul(u, x);
      gl.uniform1f(u.uFin, x.s * dpr > poza.width ? 1 : 0);
      gl.uniform1f(u.uFolie, x.folie || 0);
      gl.uniform1f(u.uTopit, x.topit || 0);
      gl.uniform1f(u.uDunga, x.dunga ?? -9);
      gl.uniform1f(u.uAprins, x.aprins || 0);
      gl.uniform1f(u.uStins, x.stins || 0);
      gl.uniform1f(u.uAlfa, x.alfa ?? 1);
      const f = corp.felii[x.i];
      gl.drawElements(gl.TRIANGLES, f.cate, gl.UNSIGNED_SHORT, f.de * 2);
    }
  }

  return {
    get dpr() { return dpr; },
    get departe() { return departe; },
    /** Imaginea (ImageBitmap ori canvas), cu goluri unde lipsesc piese. Se poate pune alta oricând. */
    poza(p) {
      poza = p;
      if (pierdut) return;
      if (texPoza) gl.deleteTexture(texPoza);
      texPoza = textura(p, true);
    },
    /** Mărimea pânzei, în pixeli de pagină. `fin`: cel mult câți pixeli de ecran la unul de pagină. */
    marime(w, h, fin = 2) {
      W = w; H = h; dpr = Math.min(window.devicePixelRatio || 1, fin);
      departe = Math.max(900, Math.hypot(w, h) * 1.25);
      const [x, y] = [Math.round(w * dpr), Math.round(h * dpr)];
      if (canvas.width !== x || canvas.height !== y) { canvas.width = x; canvas.height = y; }
    },
    /** Un cadru. `jos`: corpurile de pe masă; `sus`: cele ridicate, peste celelalte, cu umbra lor (cât
     *  de moale: `umbraSus`; 0 = fără).
     *  `lum`: încotro e lumina; `inclinat`: [rx, ry], masa; `scantei`, `confeti`: [date, câte]. */
    deseneaza({ timp = 0, lum, inclinat = [0, 0], jos = [], sus = [], umbraSus = 12, scantei, confeti }) {
      if (pierdut || gl.isContextLost()) return;
      masa = rotatie(inclinat[0], inclinat[1], 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // culori deja înmulțite cu alfa
      gl.depthFunc(gl.LEQUAL);
      umbre(jos, lum, 5, 0.5);
      piese(jos, lum, timp);
      if (sus.length) {
        if (umbraSus) umbre(sus, lum, umbraSus, 0.42);
        gl.clear(gl.DEPTH_BUFFER_BIT); // cele ridicate trec peste tot
        piese(sus, lum, timp);
      }
      gl.disable(gl.DEPTH_TEST);
      if (confeti?.[1]) {
        gl.enable(gl.DEPTH_TEST);
        incepe(P.confeti);
        gl.bindVertexArray(vaoConfeti);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufConfeti);
        gl.bufferData(gl.ARRAY_BUFFER, confeti[0], gl.DYNAMIC_DRAW);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, confeti[1]);
        gl.disable(gl.DEPTH_TEST);
      }
      if (scantei?.[1]) {
        incepe(P.scantei);
        gl.uniform1f(P.scantei.u.uDpr, dpr);
        gl.bindVertexArray(vaoScantei);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufScantei);
        gl.bufferData(gl.ARRAY_BUFFER, scantei[0], gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.POINTS, 0, scantei[1]);
      }
      gl.bindVertexArray(null);
    },
    opreste() {
      canvas.removeEventListener("webglcontextlost", laPierdere);
      canvas.removeEventListener("webglcontextrestored", laIntoarcere);
      pierdut = true;
      gl.getExtension("WEBGL_lose_context")?.loseContext(); // browserele țin puține pânze deodată
    },
  };
}

// ---------- scânteile și confeti: mici mulțimi care trăiesc câteva clipe ----------

/** Un roi de scântei. `arunca(x, y, z, câte, {…})`, `pas(dt)`, `date` = [tabelul, câte] pentru pictor. */
export function faScantei(maxim = 420) {
  const vii = [], tabel = new Float32Array(maxim * 8);
  return {
    get date() { return [tabel, vii.length]; },
    arunca(x, y, z, cate, { viteza = 170, marime = 18, viata = 0.7, culori = [[1, 0.86, 0.42], [1, 1, 0.9], [1, 0.62, 0.3]], sus = 60, gravitate = 0, unghi = null } = {}) {
      for (let i = 0; i < cate && vii.length < maxim; i++) {
        const a = unghi ?? Math.random() * 6.283, v = viteza * (0.25 + Math.random() * 0.95), t = viata * (0.5 + Math.random() * 0.8);
        vii.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: Math.random() * sus, g: gravitate, t, din: t, m: marime * (0.4 + Math.random()), c: culori[(Math.random() * culori.length) | 0] });
      }
    },
    pas(dt) {
      for (let i = vii.length - 1; i >= 0; i--) {
        const s = vii[i], f = Math.exp(-3.2 * dt);
        s.t -= dt;
        if (s.t <= 0) { vii[i] = vii[vii.length - 1]; vii.pop(); continue; }
        s.vx *= f; s.vy = s.vy * f + s.g * dt; s.vz *= f;
        s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      }
      vii.forEach((s, i) => { const k = s.t / s.din; tabel.set([s.x, s.y, s.z, s.m * (0.35 + k * 0.65), s.c[0], s.c[1], s.c[2], Math.min(1, k * 1.8)], i * 8); });
      return vii.length > 0;
    },
  };
}

/** Hârtiuțe care cad învârtindu-se. */
export function faConfeti(maxim = 260) {
  const vii = [], tabel = new Float32Array(maxim * 9);
  const CULORI = [[0.98, 0.36, 0.4], [1, 0.76, 0.2], [0.27, 0.76, 0.5], [0.25, 0.62, 0.95], [0.68, 0.43, 0.95], [1, 0.97, 0.9]];
  return {
    get date() { return [tabel, vii.length]; },
    arunca(x, y, cate, { viteza = 620, deschis = 0.9, spre = -Math.PI / 2 } = {}) {
      for (let i = 0; i < cate && vii.length < maxim; i++) {
        const a = spre + (Math.random() - 0.5) * 2 * deschis, v = viteza * (0.35 + Math.random() * 0.85);
        vii.push({ x, y, z: 30 + Math.random() * 160, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: (Math.random() - 0.3) * 160, m: 4.5 + Math.random() * 5.5, c: CULORI[(Math.random() * CULORI.length) | 0],
          a: Math.random() * 6.28, b: Math.random() * 6.28, va: (Math.random() - 0.5) * 9, vb: (Math.random() - 0.5) * 20, f: Math.random() * 6.28, t: 0 });
      }
    },
    pas(dt, jos) {
      for (let i = vii.length - 1; i >= 0; i--) {
        const s = vii[i], f = Math.exp(-1.9 * dt);
        s.t += dt;
        if (s.y > jos + 40 || s.t > 8) { vii[i] = vii[vii.length - 1]; vii.pop(); continue; }
        s.vx = s.vx * f + Math.sin(s.t * 4 + s.f) * 190 * dt; s.vy = s.vy * f + 400 * dt; s.vz *= f;
        s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
        s.a += s.va * dt; s.b += s.vb * dt;
      }
      vii.forEach((s, i) => tabel.set([s.x, s.y, s.z, s.m, ...s.c, s.a, s.b], i * 9));
      return vii.length > 0;
    },
  };
}
