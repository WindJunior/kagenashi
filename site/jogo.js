// O cais do canal, no topo da página: os mesmos cenários e bonecos do jogo.
// Clicar faz o Kay atravessar os inimigos. Eles só caem quando a espada volta para a bainha.
{
const tela = document.getElementById('cais'), c = tela.getContext('2d');
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const CHAO = 288, AGUA = 307, img = {};

const FUNDO = [['ceu', 0], ['nuvens', .02], ['serra', .05], ['longe', .14], ['neblina1', .18], ['margem', .34]];
// quadros, milissegundos por quadro, repete
const KAY = {
  guarda: [6, 125, 1], dash: [3, 43, 0], avanco: [4, 40, 1], freada: [4, 50, 0],
  embainhar: [12, [40, 40, 40, 40, 50, 40, 120, 70, 80, 90, 90, 90], 0],
};
const COB = { parado: [10, 100, 1], andar: [12, 66, 1], queda: [14, 42, 0], 'queda-2': [14, 42, 0], 'queda-3': [18, 50, 0] };
const nomes = [...FUNDO.map(f => f[0]), 'agua_fundo', 'plano', 'frente', 'serra_luzes', 'longe_luzes', 'margem_luzes', 'plano_luzes',
  ...Object.keys(KAY).map(k => 'k-' + k), ...'abc'.split('').flatMap(e => Object.keys(COB).map(a => `c${e}-${a}`)),
  'rastro-dash', 'corte-dash', 'poeira-freada'];

let W = 480, H = 360, S = 3, topo = 0, cam = 300, luaX = 330, t = 0, antes = 0, visivel = true, ligado = false;
const kay = { x: 500, dir: 1, a: 'guarda', t: 0, alvo: 0, tremor: 0 };
let homens = [], efeitos = [], proximaLeva = 0, tocou = false;
const gotas = Array.from({ length: 70 }, () => [Math.random(), Math.random(), .7 + Math.random() * .6]);
const lanternas = Array.from({ length: 9 }, (_, i) => [260 + i * 96 + Math.random() * 40, 322 + Math.random() * 24, 2 + Math.random() * 3]);

function leva(andando) {
  homens = [600, 652, 704, 756, 808].map((x, i) => ({
    alvo: x, x: andando ? Math.max(1010, cam + W + 30) + i * 44 : x, e: 'abcab'[i], dir: -1, a: andando ? 'andar' : 'parado', t: i * 170, marca: 0, op: 1,
  }));
}
leva(false);

function medir() {
  const r = tela.getBoundingClientRect(), d = devicePixelRatio || 1;
  S = Math.max(1, Math.ceil(Math.max(r.width / 640, Math.min(r.height / 360, r.width / 260)) * d) / d);
  W = Math.ceil(r.width / S); H = Math.ceil(r.height / S); topo = H - 360;
  tela.width = W; tela.height = H; c.imageSmoothingEnabled = false;
  luaX = W < 340 ? W * .6 : W * .74;
  cam = mirar(); if (ligado) desenhar();
}
const limite = (v, a, b) => Math.max(a, Math.min(b, v));
function mirar() { return limite(kay.x + (W < 340 ? 40 : 110) - W / 2, 200, Math.max(200, 1060 - W)); }

function quadro([n, ms, laco], tempo) {
  if (typeof ms === 'number') { const q = Math.floor(tempo / ms); return laco ? q % n : Math.min(q, n - 1); }
  let q = 0; while (q < n - 1 && tempo >= ms[q]) tempo -= ms[q++];
  return q;
}
const duracao = ([n, ms]) => typeof ms === 'number' ? n * ms : ms.reduce((a, b) => a + b);
const CLIQUE = 370;

function atacar(px) {
  if (!ligado) return;
  tocou = true;
  if (kay.a === 'dash' || kay.a === 'avanco') return;
  kay.dir = px < kay.x ? -1 : 1;
  kay.alvo = limite(kay.x + kay.dir * 330, 330, 940);
  if (Math.abs(kay.alvo - kay.x) < 40) { kay.dir *= -1; kay.alvo = limite(kay.x + kay.dir * 330, 330, 940); }
  kay.a = 'dash'; kay.t = 0;
}
function cair() {
  const caem = homens.filter(h => h.marca);
  caem.forEach((h, i) => { h.a = ['queda', 'queda-2', 'queda-3'][i % 3]; h.t = -i * 45; h.marca = 0; h.morto = 1; });
  if (caem.length && !calmo.matches) kay.tremor = 160;
  if (homens.every(h => h.morto)) proximaLeva = 2600;
}

function passo(dt) {
  t += dt; kay.t += dt; kay.tremor = Math.max(0, kay.tremor - dt);
  if (kay.a === 'dash' && kay.t >= 130) { kay.a = 'avanco'; kay.t = 0; }
  if (kay.a === 'avanco') {
    const de = kay.x; kay.x += kay.dir * dt * 1.15;
    if ((kay.alvo - kay.x) * kay.dir <= 0) kay.x = kay.alvo;
    const a = Math.min(de, kay.x) - 6, b = Math.max(de, kay.x) + 6;
    for (const h of homens) if (!h.morto && !h.marca && h.x >= a && h.x <= b) { h.marca = 1; h.t = 0; }
    if (kay.x === kay.alvo) {
      kay.a = 'freada'; kay.t = 0;
      efeitos.push({ n: 'corte-dash', q: 5, ms: 55, w: 320, h: 64, ex: 276, py: 61, x: kay.x, dir: kay.dir, t: 0 },
        { n: 'poeira-freada', q: 8, ms: 62, w: 160, h: 64, ex: 56, py: 60, x: kay.x, dir: kay.dir, t: 0 });
    }
  }
  if (kay.a === 'freada') { kay.x = limite(kay.x + kay.dir * dt * .07, 320, 950); if (kay.t >= 200) { kay.a = 'embainhar'; kay.t = 0; } }
  if (kay.a === 'embainhar') {
    if (kay.t >= CLIQUE && kay.t - dt < CLIQUE) cair();
    if (kay.t >= duracao(KAY.embainhar)) { kay.a = 'guarda'; kay.t = 0; }
  }
  for (const h of homens) {
    h.t += dt;
    if (h.a === 'andar') { h.x -= dt * .085; if (h.x <= h.alvo) { h.x = h.alvo; h.a = 'parado'; } }
    if (!h.morto && !h.marca && h.a === 'parado') h.dir = kay.x < h.x ? -1 : 1;
  }
  if (proximaLeva && (proximaLeva -= dt) <= 0) proximaLeva = 0, leva(true);
  if (proximaLeva && proximaLeva < 700) homens.forEach(h => h.op = proximaLeva / 700);
  efeitos.forEach(e => e.t += dt); efeitos = efeitos.filter(e => e.t < e.q * e.ms);
  const m = mirar(); cam += (m - cam) * Math.min(1, dt * .0045);
}

function camada(n, f, v = 0) {
  const i = img[n]; if (!i) return;
  if (n === 'ceu') { c.drawImage(i, Math.round(limite(luaX - 330, W - 640, 0)), Math.round(topo < 0 ? topo * .3 : topo)); return; }
  if (n === 'nuvens' || n === 'neblina1') {
    const x = -Math.round(((cam * f + t / 1000 * v) % 1280 + 1280) % 1280), y = topo + (n === 'nuvens' ? 20 : 150);
    c.drawImage(i, x, y); c.drawImage(i, x + 1280, y); return;
  }
  c.drawImage(i, -Math.round(cam * f), topo);
}
// Repete de cabeça para baixo o que já foi desenhado acima da linha y0.
function espelho(y0, y1, estica, cor, forca) {
  const o = calmo.matches ? 0 : t / 1000, a = topo + y0;
  for (let y = 0; y < y1 - y0; y++) {
    const dx = Math.round(Math.sin(y * .8 + o * 1.9) * (1 + y / 16));
    c.drawImage(tela, 0, Math.round(a - 1 - y * estica), W, 1, dx, a + y, W, 1);
  }
  c.fillStyle = cor; c.globalAlpha = forca; c.fillRect(0, a, W, y1 - y0); c.globalAlpha = 1;
}
function boneco(i, w, h, ex, py, q, x, dir) {
  if (!i) return;
  c.save(); c.translate(Math.round(x - cam), topo + CHAO); c.scale(dir, 1);
  c.drawImage(i, q * w, 0, w, h, -ex, -py, w, h); c.restore();
}
function desenhar() {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.fillStyle = '#182234'; c.fillRect(0, 0, W, H);
  if (kay.tremor) c.translate(0, Math.round(Math.sin(t) * 1.5));
  for (const [n, f] of FUNDO) { camada(n, f, n === 'nuvens' ? 5 : -4); if (img[n + '_luzes']) camada(n + '_luzes', f); }
  espelho(243, 290, 2.1, '#223048', .42);
  camada('agua_fundo', .55);
  camada('plano', 1); camada('plano_luzes', 1);
  for (const h of homens) {
    const i = img[`c${h.e}-${h.a}`]; if (!i) continue;
    const q = quadro(COB[h.a], Math.max(0, h.marca ? 0 : h.t));
    c.globalAlpha = h.op;
    boneco(h.marca ? i.vermelho : i, 128, 80, 72, 78, q, h.x, h.dir);
    c.globalAlpha = 1;
  }
  espelho(AGUA, 360, 2, '#151d2e', .4);
  const brilho = calmo.matches ? 0 : t / 1000;
  const lx = Math.round(limite(luaX - 330, W - 640, 0)) + 330;
  c.fillStyle = '#c9d3d8';
  for (let y = -9; y < 10; y++) {
    const m = Math.sqrt(1 - (y / 10) ** 2) * 44 * (.72 + .28 * Math.sin(y * 2.1 + brilho * 2.3));
    c.globalAlpha = .62; c.fillRect(Math.round(lx - m), topo + 335 + y, Math.round(m * 2), 1);
  }
  c.globalAlpha = 1;
  if (img.plano) { const x = Math.round(cam); c.drawImage(img.plano, x, AGUA - 6, W, 59, 0, topo + AGUA - 6, W, 59); }
  for (const [x, y, v] of lanternas) {
    const X = Math.round(x - cam + (brilho * v) % 90), Y = Math.round(topo + y + Math.sin(brilho + x) * .8);
    c.fillStyle = '#f2a53a'; c.globalAlpha = .16; c.fillRect(X - 6, Y - 4, 16, 11); c.fillRect(X - 3, Y - 7, 10, 17);
    c.globalAlpha = 1; c.fillRect(X, Y - 2, 4, 5); c.fillStyle = '#ffe2a0'; c.fillRect(X + 1, Y - 1, 2, 3);
  }
  // O Kay entra depois da água. A água não mostra o Kay.
  const F = KAY[kay.a];
  if (kay.a === 'avanco' && img['rastro-dash']) boneco(img['rastro-dash'], 256, 96, 182, 93, Math.floor(kay.t / 40) % 4, kay.x, kay.dir);
  boneco(img['k-' + kay.a], 192, 128, 96, 110, quadro(F, kay.t), kay.x, kay.dir);
  for (const e of efeitos) boneco(img[e.n], e.w, e.h, e.ex, e.py, Math.min(e.q - 1, Math.floor(e.t / e.ms)), e.x, e.dir);
  for (const h of homens) if (h.marca && img.shi) c.drawImage(img.shi, Math.round(h.x - cam - img.shi.width / 2), topo + CHAO - 90);
  camada('frente', 1.3);
  c.fillStyle = '#b9cbe0'; c.globalAlpha = .3;
  for (const [x, y, v] of gotas) {
    const Y = ((y * H + brilho * 330 * v) % (H + 20)) - 10, X = ((x * W - Y * .12 - cam * .4) % W + W) % W;
    c.fillRect(Math.round(X), Math.round(Y), 1, 6);
  }
  c.globalAlpha = 1;
}

function ciclo(agora) {
  if (!visivel) { antes = 0; return; }
  const dt = antes ? Math.min(50, agora - antes) : 16; antes = agora;
  passo(dt); desenhar(); requestAnimationFrame(ciclo);
}
new IntersectionObserver(([e]) => {
  const era = visivel; visivel = e.isIntersecting;
  if (visivel && !era && ligado) requestAnimationFrame(ciclo);
}).observe(tela);
new ResizeObserver(medir).observe(tela);

const hero = document.getElementById('topo');
hero.addEventListener('pointerdown', e => {
  if (e.target.closest('a,button') || e.button) return;
  atacar((e.clientX - tela.getBoundingClientRect().left) / S + cam);
});
document.getElementById('atacar').addEventListener('click', () => {
  const vivos = homens.filter(h => !h.morto && !h.marca);
  const lado = vivos.reduce((s, h) => s + Math.sign(h.x - kay.x), 0);
  atacar(kay.x + (lado < 0 ? -1 : 1));
});

Promise.all([...nomes.map(n => [n, 'webp']), ['shi', 'png']].map(([n, x]) => new Promise(ok => {
  const i = new Image(); i.onload = () => { img[n] = i; ok(); }; i.onerror = ok; i.src = `arte/${n}.${x}`;
}))).then(() => {
  for (const e of 'abc') for (const a of ['parado', 'andar']) {
    const i = img[`c${e}-${a}`]; if (!i) continue;
    const v = document.createElement('canvas'); v.width = i.width; v.height = i.height;
    const g = v.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(200,18,52,.82)'; g.fillRect(0, 0, v.width, v.height); i.vermelho = v;
  }
  ligado = true; medir(); tela.classList.add('pronto'); requestAnimationFrame(ciclo);
  // Uma demonstração só, para mostrar a regra. Quem clicar antes dispensa.
  if (!calmo.matches) setTimeout(() => { if (!tocou) atacar(kay.x + 1); }, 1700);
});
}
