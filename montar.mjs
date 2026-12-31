// Monta o site em ./publicar com os dados da última demo publicada em Releases.
// Uso: node montar.mjs            (no GitHub, sem nada a configurar)
//      node montar.mjs --exemplo  (prévia com dados de exemplo)
import { cp, readFile, writeFile, rm, stat, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const cfg = JSON.parse(await readFile('config.json', 'utf8'));
const repo = cfg.repositorio || process.env.GITHUB_REPOSITORY;
const exemplo = process.argv.includes('--exemplo');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const aviso = m => console.log(`::warning::${m}`);

async function ultimaDemo() {
  if (exemplo) return JSON.parse(await readFile('exemplo-release.json', 'utf8'));
  if (!repo) return null;
  const r = await fetch(`${process.env.GITHUB_API_URL || 'https://api.github.com'}/repos/${repo}/releases/latest`, {
    headers: { accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN && { authorization: `Bearer ${process.env.GITHUB_TOKEN}` }) },
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`O GitHub respondeu ${r.status} ao procurar a demo. O site no ar continua como está.`);
  return r.json();
}

// Sem release publicada, vale a demo guardada na pasta demo/ deste repositório.
async function demoDaPasta() {
  let d; try { d = JSON.parse(await readFile('demo/demo.json', 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
  const caminho = `demo/${d.arquivo}`, hash = createHash('sha256').update(await readFile(caminho)).digest('hex');
  return { copiar: caminho, name: d.versao, published_at: `${d.data}T12:00:00Z`, body: [...d.novidades, `${d.virustotal || ''} ${d.antivirus || ''}`].join('\n'),
    assets: [{ name: d.arquivo, size: (await stat(caminho)).size, digest: `sha256:${hash}`, browser_download_url: `baixar/${encodeURIComponent(d.arquivo)}` }] };
}

export async function dadosDaDemo(rel, baixarArquivo = async u => (await fetch(u)).body) {
  if (!rel) return null;
  const arquivo = (rel.assets || []).filter(a => /\.(zip|exe)$/i.test(a.name)).sort((a, b) => b.size - a.size)[0];
  if (!arquivo) { aviso('A última release não tem .zip nem .exe. O site saiu sem o botão de baixar.'); return null; }
  let hash = /^sha256:([0-9a-f]{64})$/i.exec(arquivo.digest || '')?.[1]?.toLowerCase();
  if (!hash) {
    const h = createHash('sha256');
    for await (const parte of await baixarArquivo(arquivo.browser_download_url)) h.update(parte);
    hash = h.digest('hex');
  }
  const texto = (rel.body || '').replace(/\r/g, '');
  const vt = /virustotal\.com\/gui\/file\/([0-9a-f]{64})/i.exec(texto)?.[1]?.toLowerCase();
  if (vt && vt !== hash) aviso('O link do VirusTotal é de outro arquivo, não desta demo. O site saiu sem ele.');
  // Placar escrito ao lado do link, como 0/63. O selo de "livre de vírus" só sai com zero.
  const placar = /virustotal\.com\S*\s+(\d+)\s*\/\s*(\d+)/i.exec(texto);
  const linhas = texto.split('\n').map(l => l.trim()).filter(l => l && !/virustotal/i.test(l));
  return {
    versao: rel.name || rel.tag_name, arquivo: arquivo.name, url: arquivo.browser_download_url, hash,
    vt: vt === hash ? `https://www.virustotal.com/gui/file/${hash}` : '',
    limpos: vt === hash && placar && +placar[1] === 0 && +placar[2] > 0 ? +placar[2] : 0,
    tamanho: `${Math.round(arquivo.size / 1e6).toLocaleString('pt-BR')} MB`,
    data: new Date(rel.published_at).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' }),
    novidades: linhas.map(l => l.replace(/^([-*•]|#+)\s*/, '').replace(/\*\*|`/g, '')),
  };
}

export function pedacos(d) {
  if (!d) return {
    chamada: '<a class="baixar" href="#teaser"><b>Ver o teaser</b><small>A demo para Windows sai em breve</small></a>',
    secao: '<div><h2>A demo sai em breve</h2><p class="breve">Ela vai para esta página, de graça, para Windows. Traz o prólogo e o capítulo 1.</p></div>',
  };
  const vt = exemplo ? 'https://www.virustotal.com/' : d.vt, fora = 'rel="noopener" target="_blank"';
  const selo = !d.vt ? '' : `<aside class="selo" aria-label="Verificação de vírus">
      ${d.limpos ? `<h3>Livre de vírus</h3><p class="placar">Nenhum dos ${d.limpos} antivírus encontrou ameaças</p>` : '<h3>Verificada por antivírus</h3>'}
      <p>A análise foi feita pelo VirusTotal, um serviço do Google, neste mesmo arquivo que você vai baixar.</p>
      <a class="relatorio" href="${esc(vt)}" ${fora}><b>Ver o relatório no VirusTotal</b><small>Abre www.virustotal.com em outra aba</small></a></aside>`;
  const exe = /\.exe$/i.test(d.arquivo);
  return {
    chamada: `<div class="acoes"><a class="baixar" href="#demo"><b>Baixar a demo</b><small>Grátis, para Windows, ${esc(d.tamanho)}</small></a><a class="ver" href="#teaser">Ver o teaser</a></div>${d.limpos ? `<p class="limpa"><b>Livre de vírus</b> <span>Nenhum dos ${d.limpos} antivírus encontrou ameaças.</span> <a href="${esc(vt)}" ${fora}>Ver no VirusTotal</a></p>` : ''}`,
    secao: `${exemplo ? '<p class="exemplo">Prévia: versão, tamanho, novidades e código abaixo são exemplos. O botão ainda não baixa nada.</p>' : ''}
  <div class="duas"><div><h2>Baixe a demo</h2>
      <a class="baixar" ${exemplo ? 'href="#demo"' : `href="${esc(d.url)}"`}><b>Baixar para Windows</b><small>${esc(d.versao)}, ${esc(d.tamanho)}</small></a>
      <p class="origem">${esc(d.arquivo)}, direto ${/^https?:/.test(d.url) ? 'do GitHub' : 'deste site'}</p></div>${selo}</div>
  <div class="duas resto"><div>
    <div class="bloco"><p>A demo traz o prólogo e o capítulo 1, com cinco noites em Kirisame. É grátis e não precisa instalar: ${exe ? 'baixe e abra' : 'extraia o arquivo e abra'} o KAGENASHI.</p><p>Publicada em ${esc(d.data)}, para Windows de 64 bits.</p></div>
    ${d.novidades.length ? `<div class="bloco"><h3>Novidades desta versão</h3><ul>${d.novidades.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : ''}
  </div><div>
    <div class="bloco"><h3>Confira o arquivo</h3>
      <p>Este é o código SHA-256 do arquivo. Se o seu der igual, você tem o mesmo arquivo que publicamos.${d.vt ? ' É o mesmo código que aparece no relatório do VirusTotal.' : ''}</p>
      <div class="codigo"><code id="codigo">${esc(d.hash)}</code><button id="copiar" type="button" aria-live="polite">Copiar</button></div></div>
    <div class="bloco"><h3>Se o Windows mostrar um aviso</h3><p>O Windows pode dizer que não reconhece o programa, porque a demo ainda não tem assinatura digital. Confira o código acima. Se estiver igual, clique em “Mais informações” e depois em “Executar assim mesmo”.</p></div>
  </div></div>`,
  };
}

const lancada = await ultimaDemo() || await demoDaPasta();
const demo = await dadosDaDemo(lancada);
const p = pedacos(demo);
const [dono, nome] = (repo || '/').split('/');
const base = cfg.endereco || (repo ? `https://${dono.toLowerCase()}.github.io/${nome === `${dono}.github.io` ? '' : nome + '/'}` : '');
const redes = Object.entries(cfg.redes).filter(([, u]) => /^https:\/\//.test(u)).map(([n, u]) => `<a href="${esc(u)}">${esc(n)}</a>`);
if (cfg.contato) redes.push(`<a href="mailto:${esc(cfg.contato)}">${esc(cfg.contato)}</a>`);
let html = await readFile('site/index.html', 'utf8');
// Com "feedback" no config.json (endereço de um serviço de formulários), o site envia direto. Sem ele, abre um relato no GitHub.
const direto = /^https:\/\//.test(cfg.feedback || '');
for (const [m, v] of [
  ['feedback:dados', direto ? `data-envio="${esc(cfg.feedback)}"` : `data-repo="${esc(repo || '')}"`].map((v, i) => i ? `${v} data-versao="${esc(demo?.versao || '')}"` : v),
  ['feedback:nota', direto ? '<p>O envio passa pelo Formspree e chega ao e-mail de quem faz o jogo. Só o texto é obrigatório.</p>' : '<p>O envio abre um relato já preenchido no GitHub, que é público e pede uma conta gratuita. Não escreva dados pessoais.</p>'],
  ['feedback:contato', direto ? '<label class="campo">E-mail, se quiser resposta<input type="email" name="email" autocomplete="email"></label><input type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true" hidden>' : ''],
  ['feedback:botao', direto ? 'Enviar' : 'Continuar no GitHub'], ['demo:chamada', p.chamada], ['demo:secao', p.secao], ['redes', redes.length ? `<nav aria-label="Redes">${redes.join('')}</nav>` : ''],
  ['og', base ? `<meta property="og:image" content="${esc(new URL('arte/compartilhar.jpg', base))}">\n<meta name="twitter:card" content="summary_large_image">` : '']])
  html = html.replace(`<!--${m}-->`, () => v);
await rm('publicar', { recursive: true, force: true });
await cp('site', 'publicar', { recursive: true });
await writeFile('publicar/index.html', html);
if (lancada?.copiar) { await mkdir('publicar/baixar'); await cp(lancada.copiar, `publicar/baixar/${demo.arquivo}`); }
console.log(demo ? `Site montado com a demo ${demo.versao} (${demo.arquivo}, ${demo.tamanho}). VirusTotal: ${demo.vt ? 'sim' : 'não'}.` : 'Site montado sem demo.');
