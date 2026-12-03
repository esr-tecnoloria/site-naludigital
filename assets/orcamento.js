// Funil de orçamento: descreve → (planilha) → API calcula → WhatsApp com o valor.
(() => {
  const API = 'https://nalu-orcamento-api-600698482888.southamerica-east1.run.app/orcamentos';
  const WHATS = '5511943033112';
  const XLSX_SRC = '../assets/vendor/xlsx-0.20.3.full.min.js';
  const $ = (id) => document.getElementById(id);
  const form = $('form'), painel = $('painel'), carregando = $('carregando'), resultado = $('resultado');
  const descricao = $('descricao'), erroDescricao = $('erro-descricao');
  let planilha = null;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const reais = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  const whats = (texto) => `https://wa.me/${WHATS}?text=${encodeURIComponent(texto)}`;

  // Exemplos
  document.querySelectorAll('[data-ex]').forEach((b) =>
    b.addEventListener('click', () => { descricao.value = b.dataset.ex; descricao.focus(); validar(); }));

  // Planilha: lida aqui, só estrutura sai do navegador
  const arquivo = $('arquivo'), soltar = $('soltar');
  let xlsxPronto = null;
  const carregarXlsx = () => xlsxPronto ??= new Promise((ok, falha) => {
    const s = document.createElement('script');
    s.src = XLSX_SRC; s.onload = () => ok(window.XLSX); s.onerror = () => { xlsxPronto = null; falha(new Error('xlsx')); };
    document.head.appendChild(s);
  });
  const mascarar = (v) => String(v).slice(0, 60)
    .replace(/[^\s@]+@[^\s@]+/g, 'email@exemplo')
    .replace(/\d[\d.\-\s()/]{7,}\d/g, '########');

  async function lerPlanilha(file) {
    if (file.size > 10 * 1024 * 1024) throw new Error('A planilha passa de 10 MB.');
    const XLSX = await carregarXlsx();
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
    const abas = wb.SheetNames.slice(0, 15).map((nome) => {
      const linhas = XLSX.utils.sheet_to_json(wb.Sheets[nome], { header: 1, blankrows: false, defval: '', raw: false });
      const iCab = linhas.findIndex((l) => l.filter((c) => String(c).trim()).length >= 2);
      if (iCab < 0) return { nome: nome.slice(0, 80), linhas: linhas.length, colunas: [] };
      const cab = linhas[iCab].map((c) => String(c).trim().slice(0, 80));
      const usadas = cab.map((c, i) => (c ? i : -1)).filter((i) => i >= 0).slice(0, 60);
      return {
        nome: nome.slice(0, 80),
        linhas: linhas.length - iCab - 1,
        colunas: usadas.map((i) => cab[i]),
        exemplo: linhas.slice(iCab + 1, iCab + 4).map((l) => usadas.map((i) => mascarar(l[i] ?? ''))),
      };
    }).filter((a) => a.colunas.length || a.linhas);
    if (!abas.length) throw new Error('Não encontramos dados nessa planilha.');
    return { nome: file.name.slice(0, 160), abas };
  }

  function mostrarPlanilha() {
    $('planilha').hidden = !planilha;
    soltar.hidden = !!planilha;
    if (!planilha) return;
    $('planilha-resumo').innerHTML = `<b>${esc(planilha.nome)}</b><ul>${planilha.abas.slice(0, 5).map((a) =>
      `<li>${esc(a.nome)}: ${a.linhas} ${a.linhas === 1 ? 'linha' : 'linhas'}, ${a.colunas.length} ${a.colunas.length === 1 ? 'coluna' : 'colunas'}</li>`).join('')}${planilha.abas.length > 5 ? `<li>e mais ${planilha.abas.length - 5} abas</li>` : ''}</ul>`;
  }
  async function escolher(file) {
    if (!file) return;
    soltar.querySelector('strong').textContent = 'Lendo a planilha…';
    try { planilha = await lerPlanilha(file); }
    catch (e) { planilha = null; alertaPlanilha(e.message === 'xlsx' ? 'Não conseguimos abrir o leitor de planilhas. Tente de novo.' : e.message || 'Não conseguimos ler essa planilha.'); }
    soltar.querySelector('strong').textContent = 'Enviar planilha';
    arquivo.value = '';
    mostrarPlanilha();
  }
  function alertaPlanilha(msg) {
    soltar.querySelector('span').textContent = msg;
    soltar.querySelector('span').style.color = '#b23a0c';
  }
  arquivo.addEventListener('change', () => escolher(arquivo.files[0]));
  ['dragenter', 'dragover'].forEach((t) => soltar.addEventListener(t, (e) => { e.preventDefault(); soltar.classList.add('sobre'); }));
  ['dragleave', 'drop'].forEach((t) => soltar.addEventListener(t, () => soltar.classList.remove('sobre')));
  soltar.addEventListener('drop', (e) => { e.preventDefault(); escolher(e.dataTransfer.files[0]); });
  $('tirar').addEventListener('click', () => { planilha = null; mostrarPlanilha(); arquivo.focus(); });

  // Envio
  function validar() {
    const ok = descricao.value.trim().length >= 20;
    descricao.setAttribute('aria-invalid', ok ? 'false' : 'true');
    erroDescricao.hidden = ok;
    erroDescricao.textContent = ok ? '' : 'Conte um pouco mais: o que você controla hoje e o que quer que o sistema faça.';
    return ok;
  }

  const ETAPAS = ['Lendo o seu pedido…', 'Separando as partes do sistema…', 'Calculando o valor…'];
  let timer;
  function estado(qual) {
    form.hidden = qual !== 'form';
    carregando.hidden = qual !== 'carregando';
    resultado.hidden = qual !== 'resultado';
    clearInterval(timer);
    if (qual === 'carregando') {
      let i = 0; $('etapa').textContent = ETAPAS[0];
      timer = setInterval(() => { i = Math.min(i + 1, ETAPAS.length - 1); $('etapa').textContent = ETAPAS[i]; }, 3500);
    }
    painel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validar()) { descricao.focus(); return; }
    const dados = new FormData(form);
    const corpo = {
      descricao: descricao.value.trim(),
      ...(dados.get('negocio')?.trim() && { negocio: dados.get('negocio').trim() }),
      usuarios: dados.get('usuarios'),
      plataforma: dados.get('plataforma'),
      ...(planilha && { planilha }),
    };
    estado('carregando');
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(90000) });
      const json = await r.json().catch(() => null);
      if (!r.ok) throw new Error(json?.error?.message || 'Não conseguimos calcular agora.');
      mostrarResultado(json, corpo);
    } catch (err) {
      mostrarErro(err.name === 'TimeoutError' ? 'Demorou mais que o normal.' : err.message, corpo);
    }
  });

  function acoes(link, rotulo) {
    return `<div class="res-acoes"><a class="botao" href="${esc(link)}">${rotulo}</a><button type="button" data-refazer>Mudar a descrição</button></div>`;
  }

  function mostrarResultado(o, corpo) {
    const faixa = (x) => `${reais(x.minCents)} a ${reais(x.maxCents)}`;
    const lista = (itens) => `<ul class="res-itens">${itens.map((m) => `<li><b>${esc(m.nome)}</b><span>${esc(m.descricao)}</span></li>`).join('')}</ul>`;
    const base = `Olá! Fiz o orçamento ${o.codigo} no site da Nalu (${o.tipo}).`;
    let html = `<p class="res-codigo">Orçamento ${esc(o.codigo)}</p>`;
    if (!o.entendido) {
      html += `<h2 class="res-tipo">Não conseguimos entender bem o pedido</h2>
        <p style="margin-top:12px">Conte com outras palavras o que você controla hoje e o que quer que o sistema faça. Ou mande direto para a gente.</p>
        ${acoes(whats(`Olá! Quero um sistema para o meu negócio: ${corpo.descricao}`), 'Explicar no WhatsApp')}`;
    } else {
      html += `<h2 class="res-tipo">${esc(o.tipo)}</h2><p class="res-resumo">${esc(o.resumo)}</p>`;
      if (o.opcoes.length) html += `<h3 class="res-escolha">Escolha por onde começar</h3>`;
      o.opcoes.forEach((op, i) => {
        const msg = `${base} Tenho interesse na opção ${op.nome} (${faixa(op)}) e quero ver o protótipo.`;
        html += `<article class="opcao${op.atendeTudo ? ' destaque' : ''}">
          ${op.atendeTudo ? '<p class="selo">A mais completa</p>' : ''}
          <header><h4>${esc(op.nome)}</h4><strong>${faixa(op)}</strong></header>
          ${i ? `<p class="mais">Tudo do ${esc(o.opcoes[i - 1].nome)}, mais:</p>` : ''}
          ${lista(op.itens)}
          <a class="botao" href="${esc(whats(msg))}">Quero o ${esc(op.nome)}</a>
        </article>`;
      });
      if (o.conversa.length) {
        const msg = `${base} Quero agendar uma conversa sobre: ${o.conversa.map((c) => c.nome).join(', ')}.`;
        html += `<article class="opcao conversa">
          <header><h4>Sob medida</h4><strong>Acima de ${reais(15_000_00)}</strong></header>
          <p class="mais">${o.opcoes.length ? 'Tudo das opções acima, mais o que liga o sistema a outros serviços:' : 'O que você pediu liga o sistema a outros serviços. Isso a gente acerta numa conversa:'}</p>
          ${lista(o.conversa)}
          <a class="botao" href="${esc(whats(msg))}">Agendar uma conversa</a>
        </article>`;
      }
      html += `<p class="res-aviso">Valores de referência, montados com ajuda de inteligência artificial. O valor final é fechado depois do protótipo, e você só paga na entrega.</p>`;
      if (o.duvidas.length) html += `<h3>Para escolher a opção, vale pensar</h3><ul class="res-duvidas">${o.duvidas.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>`;
      html += `<div class="res-acoes"><button type="button" data-refazer>Mudar a descrição</button></div>`;
    }
    resultado.innerHTML = html;
    estado('resultado');
    resultado.focus({ preventScroll: true });
  }

  function mostrarErro(msg, corpo) {
    resultado.innerHTML = `<h2 class="res-tipo">${esc(msg)}</h2>
      <p style="margin-top:12px">Você pode tentar de novo em instantes ou mandar o seu pedido direto para a gente. Respondemos com o valor pelo WhatsApp.</p>
      ${acoes(whats(`Olá! Quero um orçamento de sistema: ${corpo.descricao}`), 'Mandar pelo WhatsApp')}`;
    estado('resultado');
    resultado.focus({ preventScroll: true });
  }

  resultado.addEventListener('click', (e) => {
    if (!e.target.closest('[data-refazer]')) return;
    estado('form');
    descricao.focus({ preventScroll: true });
  });
})();
