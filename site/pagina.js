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
const filme = document.querySelector('video');
filme.addEventListener('play', () => som.pause()); som.addEventListener('play', () => filme.pause());

// Copiar o código do arquivo
const copiar = document.getElementById('copiar');
copiar?.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(document.getElementById('codigo').textContent.trim()); copiar.textContent = 'Copiado'; }
  catch { copiar.textContent = 'Selecione e copie'; getSelection().selectAllChildren(document.getElementById('codigo')); }
  setTimeout(() => copiar.textContent = 'Copiar', 2200);
});
}
