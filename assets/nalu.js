/* A fita do logo são duas ondas defasadas. Cada face da fita guarda duas bordas
   (superior e inferior) e cada ponto existe em dois lugares: na onda e no logo.
   A animação só interpola entre eles. Coordenadas do logo: as de nalu-marca.svg. */
(() => {
  const header = document.querySelector('.topo');
  const canvas = document.querySelector('#onda');
  const hero = document.querySelector('.hero');
  const texto = document.querySelector('.hero-texto');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;
  document.documentElement.classList.add('js');

  const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');
  const N = 70;
  const CX = 813.5, CY = 520, LARGURA_LOGO = 1547;
  const DURACAO = { varrer: 1500, juntar: 1900, inicioJuntar: 1250 };

  const amostrar = d => {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    const total = p.getTotalLength();
    return Array.from({ length: N + 1 }, (_, i) => {
      const q = p.getPointAtLength(total * i / N);
      return [q.x, q.y];
    });
  };
  const girar = pts => pts.map(([x, y]) => [2 * CX - x, 2 * CY - y]).reverse();
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

  const pernaA = amostrar('M40 977L390 148C400 125 415 104 440 104');
  const pernaB = amostrar('M230 977L550 208C520 130 480 104 440 104');
  const diagA = amostrar('M411 106C448 66 505 50 560 50C640 50 695 85 725 145L1085 868C1110 918 1140 937 1187 936C1200 936 1208 936 1216 934');
  const diagB = amostrar('M411 106C420 104 428 104 440 104C480 104 520 130 550 208L902 895C932 955 987 990 1067 990C1120 990 1178 976 1216 934');
  const trasA = amostrar('M335 723L372 803C385 830 400 841 428 841C460 841 480 826 490 800L652 412L680 440');
  const trasB = amostrar('M320 760L377 897C403 955 455 982 512 982C570 982 615 950 641 895L757 625L775 600');

  const corPerna = [[0, '#49dcd9'], [.33, '#2b84a3'], [.58, '#1d5a85'], [.86, '#10305f'], [1, '#061b4b']];
  const corTras = [[0, '#2a7f9f'], [.35, '#1d5a85'], [.78, '#10305f'], [1, '#05204d']];
  const corDiag = [[0, '#4ad8d2'], [.6, '#40c4cb'], [1, '#2699bf']];
  const inverter = c => c.map(([o, h]) => [1 - o, h]).reverse();
  const face = (fita, u0, u1, A, B, g, cores) =>
    ({ fita, u0, u1, A, B, g, cores: cores.map(([o, h]) => [o, rgb(h)]) });
  const g180 = ([a, b, c, d]) => [2 * CX - c, 2 * CY - d, 2 * CX - a, 2 * CY - b];
  const gPerna = [135, 977, 470, 130], gTras = [470, 982, 705, 480];

  const faces = [
    face(1, 0, .5, trasA, trasB, gTras, corTras),
    face(1, .5, 1, girar(trasB), girar(trasA), g180(gTras), inverter(corTras)),
    face(0, 0, .34, pernaA, pernaB, gPerna, corPerna),
    face(0, .66, 1, girar(pernaB), girar(pernaA), g180(gPerna), inverter(corPerna)),
    face(0, .34, .66, diagA, diagB, [560, 50, 1060, 992], corDiag)
  ];
  const COR_ONDA = [rgb('#45cfd0'), rgb('#1f6d93')];

  const limitar = v => Math.max(0, Math.min(1, v));
  const suave = v => { v = limitar(v); return v * v * v * (v * (v * 6 - 15) + 10); };
  const mix = (a, b, t) => a + (b - a) * t;

  let W = 0, H = 0, mar = 0, centro = 0, escala = 1, inicio = null, visivel = true, quadro = 0;

  function medir() {
    const r = hero.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mar = texto.getBoundingClientRect().top - r.top - Math.min(64, H * .06);
    const teto = header.offsetHeight + 12;
    const livre = mar - 40 - teto;              // céu entre o menu e a água
    // logo + nome ocupam de y=50 a y=1330 nas coordenadas do SVG
    escala = Math.min(W * .74 / LARGURA_LOGO, 620 / LARGURA_LOGO, livre / 1300);
    centro = teto + (livre - 1280 * escala) / 2 + 470 * escala;
  }

  function ondaY(x, t, fita) {
    const k = Math.PI * 2 / Math.max(W / 1.5, 420);
    const amp = Math.min(mar * .2, 110);
    return centro + amp * Math.sin(x * k - t * 1.3 + (fita ? 2.1 : 0)) + amp * .16 * Math.sin(x * k * 2.3 - t * 1.9);
  }

  function ponto(p, u, lado, fita, t, P, frente) {
    const l = suave(P * 1.4 - u * .4);
    const wx = mix(-40, W + 40, u);
    const esp = Math.min(30, W * .035) * (.65 + .35 * Math.sin(u * 8 - t + fita * 2)) * suave((frente - u) * 5);
    const wy = ondaY(wx, t, fita) + lado * esp;
    const lx = W / 2 + (p[0] - CX) * escala;
    const ly = centro + (p[1] - CY + Math.sin(p[0] / 290 - t * 1.5) * 9) * escala;
    return [mix(wx, lx, l), mix(wy, ly, l)];
  }

  function desenharFita(t, P, frente) {
    for (const f of faces) {
      const u = i => mix(f.u0, f.u1, i / N);
      const l = suave(P * 1.4 - (f.u0 + f.u1) / 2 * .4);
      const [x1, y1, x2, y2] = f.g;
      const gx = (x, uu) => mix(mix(-40, W + 40, uu), W / 2 + (x - CX) * escala, l);
      const gy = y => mix(centro, centro + (y - CY) * escala, l);
      const g = ctx.createLinearGradient(gx(x1, f.u0), gy(y1), gx(x2, f.u1), gy(y2));
      for (const [o, c] of f.cores) {
        g.addColorStop(o, `rgb(${c.map((v, i) => Math.round(mix(COR_ONDA[f.fita][i], v, l))).join(',')})`);
      }
      ctx.beginPath();
      for (let i = 0; i <= N; i++) ctx.lineTo(...ponto(f.A[i], u(i), -1, f.fita, t, P, frente));
      for (let i = N; i >= 0; i--) ctx.lineTo(...ponto(f.B[i], u(i), 1, f.fita, t, P, frente));
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
    }
  }

  function desenharNome(t, P) {
    const nome = 'NALU DIGITAL';
    const corpo = 208 * escala;
    ctx.font = `700 ${corpo}px Montserrat, sans-serif`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#0a2d5c';
    const total = ctx.measureText(nome).width;
    const base = centro + 800 * escala;
    for (let i = 0; i < nome.length; i++) {
      const a = suave((P - .72 - i * .012) / .14);
      if (!a) continue;
      ctx.globalAlpha = a;
      ctx.fillText(nome[i], W / 2 - total / 2 + ctx.measureText(nome.slice(0, i)).width, base + (1 - a) * corpo * .7);
    }
    ctx.globalAlpha = 1;
  }

  function desenharMar(t) {
    const r = Math.max(44, Math.min(W * .075, 110));
    ctx.fillStyle = '#ff7a45';
    ctx.beginPath();
    const xSol = Math.min(W - r * .4, Math.max(W * .87, W / 2 + 790 * escala + r * .9));
    ctx.arc(xSol, mar - r * .3, r, 0, Math.PI * 2);
    ctx.fill();
    [['#7fdcdc', -26, 15, 620, .5, 0], ['#2a8fb0', -6, 14, 480, -.65, 2], ['#175a86', 16, 12, 560, .8, 4], ['#0a2350', 38, 10, 430, -1, 1]]
      .forEach(([cor, dy, amp, comp, vel, fase]) => {
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= W + 8; x += 8) {
          const a = x / comp * Math.PI * 2 + t * vel + fase;
          ctx.lineTo(x, mar + dy + amp * Math.sin(a) + amp * .35 * Math.sin(a * 2.1));
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        ctx.fillStyle = cor;
        ctx.fill();
      });
  }

  function desenhar(agora) {
    quadro = 0;
    if (inicio === null) inicio = agora;
    const parado = semMovimento.matches;
    const ms = agora - inicio, t = parado ? 0 : ms / 1000;
    const frente = parado ? 2 : ms / DURACAO.varrer * 1.25;
    const montado = parado ? 1 : limitar((ms - DURACAO.inicioJuntar) / DURACAO.juntar);
    // Rolar a página devolve o logo ao mar; voltar ao topo o redesenha.
    const P = parado ? 1 : montado * (1 - limitar((scrollY - H * .06) / (H * .5)));
    ctx.clearRect(0, 0, W, H);
    desenharFita(t, P, frente);
    desenharNome(t, P);
    desenharMar(t);
    if (!parado) pedir();
  }
  function pedir() { if (!quadro && visivel) quadro = requestAnimationFrame(desenhar); }

  new ResizeObserver(() => { medir(); pedir(); }).observe(hero);
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; pedir(); }).observe(hero);
  semMovimento.addEventListener('change', pedir);
  document.fonts.ready.then(() => { medir(); pedir(); });
  canvas.addEventListener('click', () => { inicio = null; pedir(); });

  const aoRolar = () => header.classList.toggle('rolou', scrollY > innerHeight * .3);
  addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();
})();
