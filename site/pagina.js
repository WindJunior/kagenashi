{
// A noite vira dia conforme a página desce até a demo.
const virada = document.getElementById('virada'), dia = document.getElementById('dia');
let marcado = false;
const amanhecer = () => {
  marcado = false;
  const r = virada.getBoundingClientRect(), curso = r.height - innerHeight * .55;
  dia.style.opacity = Math.max(0, Math.min(1, (innerHeight * .45 - r.top) / curso));
};
addEventListener('scroll', () => { if (!marcado) { marcado = true; requestAnimationFrame(amanhecer); } }, { passive: true });
addEventListener('resize', amanhecer); amanhecer();

// Lugares: setas e botões
const trilho = document.getElementById('trilho');
const andar = lado => {
  const passo = trilho.children[1].offsetLeft - trilho.children[0].offsetLeft;
  trilho.scrollBy({ left: lado * passo, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
};
const volta = document.getElementById('volta'), vai = document.getElementById('vai');
volta.onclick = () => andar(-1); vai.onclick = () => andar(1);
trilho.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); andar(e.key === 'ArrowRight' ? 1 : -1); } });
const pontas = () => { volta.disabled = trilho.scrollLeft < 8; vai.disabled = trilho.scrollLeft > trilho.scrollWidth - trilho.clientWidth - 8; };
trilho.addEventListener('scroll', pontas, { passive: true }); addEventListener('resize', pontas); pontas();

// Músicas: uma de cada vez
const som = new Audio(); som.preload = 'none';
const faixas = [...document.querySelectorAll('.faixa')];
const botao = f => f.querySelector('button'), nome = f => f.querySelector('b').textContent;
let atual = null;
const mostrar = () => faixas.forEach(f => {
  const toca = f === atual && !som.paused;
  f.classList.toggle('tocando', toca);
  botao(f).setAttribute('aria-label', (toca ? 'Pausar ' : 'Tocar ') + nome(f));
  if (f !== atual) f.style.setProperty('--p', 0);
});
faixas.forEach(f => botao(f).onclick = () => {
  if (atual === f) som.paused ? som.play().catch(mostrar) : som.pause();
  else { atual = f; som.src = f.dataset.som; som.play().catch(mostrar); }
});
['play', 'pause', 'ended'].forEach(e => som.addEventListener(e, mostrar));
som.addEventListener('timeupdate', () => atual?.style.setProperty('--p', som.duration ? som.currentTime / som.duration : 0));
const filme = document.getElementById('filme');
filme.addEventListener('play', () => som.pause()); som.addEventListener('play', () => filme.pause());

// Copiar o código do arquivo
const copiar = document.getElementById('copiar');
copiar?.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(document.getElementById('codigo').textContent.trim()); copiar.textContent = 'Copiado'; }
  catch { copiar.textContent = 'Selecione e copie'; getSelection().selectAllChildren(document.getElementById('codigo')); }
  setTimeout(() => copiar.textContent = 'Copiar', 2200);
});

// Os doze marcados: a cena espera em laço até alguém guardar a espada.
const doze = document.getElementById('doze'), guardar = document.getElementById('guardar'), rotulo = guardar.querySelector('span');
const ESPERA = 3.55, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cena = 'espera', aVista = false;
doze.addEventListener('timeupdate', () => { if (cena === 'espera' && doze.currentTime > ESPERA - .3) doze.currentTime = 0; });
doze.addEventListener('ended', () => { cena = 'fim'; rotulo.textContent = 'De novo'; guardar.disabled = false; });
const usar = () => {
  if (guardar.disabled) return;
  if (cena === 'fim') { cena = 'espera'; rotulo.textContent = 'Guardar a espada'; doze.muted = true; doze.currentTime = 0; if (!quieto) doze.play().catch(() => {}); return; }
  cena = 'golpe'; guardar.disabled = true; doze.muted = false;
  const vai = () => { doze.currentTime = ESPERA; doze.play().catch(() => { doze.muted = true; doze.play().catch(() => { cena = 'espera'; guardar.disabled = false; }); }); };
  doze.readyState ? vai() : (doze.addEventListener('loadedmetadata', vai, { once: true }), doze.load());
};
guardar.addEventListener('click', usar);
addEventListener('keydown', e => { if (aVista && e.key.toLowerCase() === 'q' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input,textarea,select')) usar(); });
new IntersectionObserver(([e]) => {
  aVista = e.isIntersecting;
  if (aVista && !quieto && cena === 'espera') doze.play().catch(() => {});
  if (!aVista && cena === 'espera') doze.pause();
}, { threshold: .35 }).observe(doze);

// Golpes: mexem ao aparecer e quando alguém passa por cima
const golpes = [...document.querySelectorAll('.golpes li')];
const mexer = li => li.classList.add('mexe');
golpes.forEach(li => {
  ['pointerenter', 'focus', 'click'].forEach(e => li.addEventListener(e, () => mexer(li)));
  li.addEventListener('animationend', () => li.classList.remove('mexe'));
});
const olho = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { mexer(e.target); olho.unobserve(e.target); } }), { threshold: .6 });
golpes.forEach(li => olho.observe(li));

// Feedback
const retorno = document.getElementById('retorno'), avisoR = document.getElementById('aviso-retorno');
const relato = () => {
  const d = new FormData(retorno), v = n => (d.get(n) || '').trim();
  return { titulo: `${v('tipo')}: ${v('texto').replace(/\s+/g, ' ').slice(0, 60)}`, corpo: `${v('tipo')}\nParte do jogo: ${v('parte')}\nVersão: ${retorno.dataset.versao || 'não informada'}\n\n${v('texto')}` };
};
retorno.addEventListener('submit', async e => {
  e.preventDefault(); const { titulo, corpo } = relato();
  if (!retorno.dataset.envio) {
    const u = new URL(`https://github.com/${retorno.dataset.repo}/issues/new`);
    u.searchParams.set('title', titulo); u.searchParams.set('body', corpo.slice(0, 3000));
    open(u, '_blank', 'noopener'); avisoR.textContent = 'O GitHub abriu em outra aba. Falta confirmar o envio lá.'; return;
  }
  const b = retorno.querySelector('[type=submit]'); b.disabled = true; avisoR.textContent = 'Enviando';
  const dados = new FormData(retorno); dados.set('versao', retorno.dataset.versao || 'não informada'); dados.set('_subject', `KAGENASHI: ${titulo}`);
  if (!dados.get('email')) dados.delete('email');
  try {
    const r = await fetch(retorno.dataset.envio, { method: 'POST', body: dados, headers: { accept: 'application/json' } });
    if (!r.ok) throw 0; retorno.reset(); avisoR.textContent = 'Recebido. Obrigado por jogar.';
  } catch { avisoR.textContent = 'Não foi enviado. O seu texto continua aqui: tente de novo ou copie.'; }
  b.disabled = false;
});
document.getElementById('copiar-retorno').addEventListener('click', async () => {
  if (!retorno.reportValidity()) return;
  try { await navigator.clipboard.writeText(relato().corpo); avisoR.textContent = 'Texto copiado.'; } catch { avisoR.textContent = 'O navegador não deixou copiar. Selecione o texto e copie.'; }
});
}
