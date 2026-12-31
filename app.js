// NG Studio · interação da página. JS puro, um único laço de rolagem.
const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
const celular = matchMedia("(max-width: 900px)").matches;
const mouseFino = matchMedia("(hover: hover) and (pointer: fine)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const faixa = (v, a, b) => lim((v - a) / (b - a));
const suave = (k) => k * k * (3 - 2 * k);
const V = new URL(import.meta.url).searchParams.get("v") || "1";

/* ---------- WhatsApp: toda ação termina numa mensagem pronta ---------- */
const FONE = "5511925175306";
const zap = (msg) => `https://wa.me/${FONE}?text=${encodeURIComponent(msg)}`;
const MSG = {
  padrao: "Olá, NG Studio! Vim pelo site e quero conversar sobre um projeto.",
  site: "Olá, NG Studio! Vim pelo site e quero um site sob medida para a minha empresa.",
  identidade: "Olá, NG Studio! Vim pelo site e quero criar a identidade visual da minha empresa.",
  combo: "Olá, NG Studio! Vim pelo site e quero criar a identidade visual e o site da minha empresa.",
};
$$("[data-whats]").forEach((a) => (a.href = zap(MSG[a.dataset.whats] || MSG.padrao)));

/* ---------- Topo: fundo ao rolar e cor conforme a seção embaixo ---------- */
const topo = $("[data-topo]");
const temas = $$("[data-tema]");
function corDoTopo() {
  const y = 40;
  const sob = temas.find((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
  topo.classList.toggle("sobre-claro", sob?.dataset.tema === "claro");
  topo.classList.toggle("rolou", scrollY > 30);
}

/* ---------- 1. Hero: cortina 3D + mascote (carrega depois da primeira pintura) ---------- */
const hero = $("#topo");
const heroTexto = $(".hero-texto"), heroDica = $(".hero-dica"), heroMascote = $(".hero-mascote");
new ResizeObserver(() => heroMascote.style.setProperty("--titulo-topo", `${heroTexto.offsetTop}px`)).observe(heroTexto);
let gl = null;
function temWebGL() {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}
function carregar3D() { return import(`./js/ng3d.js?v=${V}`); }
function ligarHero() {
  if (!temWebGL()) return;
  carregar3D().then(({ iniciarHero }) => {
    gl = iniciarHero($("[data-gl]"), { celular, reduzido });
    document.documentElement.classList.add("gl-ok"); agendar();
    new IntersectionObserver((e) => gl.ligar(e[0].isIntersecting)).observe(hero);
    document.addEventListener("visibilitychange", () => gl.ligar(!document.hidden && hero.getBoundingClientRect().bottom > 0));
  }).catch(() => {});
}
if (document.readyState === "complete") setTimeout(ligarHero, 60); else addEventListener("load", () => setTimeout(ligarHero, 60));
if (mouseFino && !reduzido) hero.addEventListener("pointermove", (e) => gl?.mouse((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1));

/* ---------- 2. Do código ao site ---------- */
const criacao = $("#criacao");
const mundo = $("[data-mundo]"), mundoWrap = $(".mundo-wrap");
const linhas = $$("[data-codigo] .l");
const esboco = $("[data-esboco]"), real = $("[data-real]");
const passos = $$("[data-passo]"), barra = $("[data-barra]");
const pecas = Object.fromEntries($$("[data-peca]").map((el) => [el.dataset.peca, el]));
// estados da câmera: [começo, meio, fim] em px e graus, relativos à posição do CSS
const ROTEIRO = {
  mundo:     [{ ry: -17, rx: 9 }, { ry: -11, rx: 6 }, { ry: -5, rx: 3 }],
  editor:    [{ x: 30, y: 70, z: 110, o: 1 }, { x: 0, y: 0, z: 0, o: 1 }, { x: -40, y: -20, z: -260, o: 1 }],
  navegador: [{ x: 120, y: 80, z: -300, o: .3 }, { x: 20, y: 10, z: 30, o: 1 }, { x: -170, y: -80, z: 190, o: 1 }],
  cores:     [{ z: -520, o: 0 }, { z: 40, o: 1 }, { x: -30, y: 10, z: 110, o: 1 }],
  fonte:     [{ z: -520, o: 0 }, { z: 70, o: 1 }, { x: 40, y: -30, z: 60, o: .9 }],
  celular:   [{ z: -640, o: 0 }, { z: -120, o: .5 }, { x: -70, y: -90, z: 250, o: 1 }],
  whats:     [{ y: 40, z: -300, o: 0 }, { y: 30, z: -220, o: 0 }, { x: -190, y: -70, z: 330, o: 1 }],
};
if (celular) { ROTEIRO.editor[0].x += 170; ROTEIRO.editor[1].x += 110; ROTEIRO.navegador[1].x -= 40; } // a cena vaza pelos lados no celular
function estado(chave, p) {
  const [a, b, c] = ROTEIRO[chave];
  const [de, ate, k] = p < 0.5 ? [a, b, suave(p / 0.5)] : [b, c, suave((p - 0.5) / 0.5)];
  const v = (n, padrao = 0) => (de[n] ?? padrao) + ((ate[n] ?? padrao) - (de[n] ?? padrao)) * k;
  return { x: v("x"), y: v("y"), z: v("z"), ry: v("ry"), rx: v("rx"), o: v("o", 1) };
}
function escalarMundo() {
  const r = mundoWrap.getBoundingClientRect();
  // no celular a cena pode vazar pelos lados: vale a largura do navegador, não a do mundo inteiro
  const e = celular ? Math.min(r.width / 640, r.height / 560) : Math.min(r.width / 1040, r.height / 700, 1.05);
  mundo.style.setProperty("--escala", e.toFixed(3));
}
function pintarCriacao(p) {
  const m = estado("mundo", p);
  mundo.style.transform = `scale(var(--escala, 1)) rotateX(${m.rx}deg) rotateY(${m.ry}deg)`;
  for (const [nome, el] of Object.entries(pecas)) {
    const s = estado(nome, p);
    el.style.transform = `translate3d(${s.x}px, ${s.y}px, ${s.z}px)`;
    el.style.opacity = reduzido && nome === "editor" ? 1 : s.o.toFixed(3);
  }
  const dig = faixa(p, 0.03, 0.42) * linhas.length;
  linhas.forEach((l, i) => {
    const k = lim(dig - i);
    l.style.setProperty("--k", k.toFixed(3));
    l.classList.toggle("digitando", k > 0 && k < 1);
  });
  esboco.style.setProperty("--c", suave(faixa(p, 0.42, 0.64)).toFixed(3));
  const ro = suave(faixa(p, 0.66, 0.84));
  real.style.opacity = ro.toFixed(3);
  esboco.style.opacity = (1 - ro).toFixed(3);
  esboco.style.visibility = ro > 0.98 ? "hidden" : "";   // com a tela real inteira, o esboço sai (no Chrome o 3D ignora o z-index)
  const ativo = p < 0.38 ? 0 : p < 0.7 ? 1 : 2;
  passos.forEach((el, i) => el.classList.toggle("ativo", i === ativo));
  barra.style.transform = `scaleX(${p.toFixed(3)})`;
}

/* ---------- 3. Manifesto: palavras acendem com a leitura ---------- */
const manifesto = $("[data-manifesto]");
manifesto.innerHTML = manifesto.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
const palavras = $$(".w", manifesto);
let acesas = -1;
function pintarManifesto(r = manifesto.getBoundingClientRect()) {
  const p = reduzido ? 1 : faixa(innerHeight * 0.82 - r.top, 0, r.height + innerHeight * 0.25);
  const n = Math.round(p * palavras.length);
  if (n === acesas) return; acesas = n;
  palavras.forEach((w, i) => w.classList.toggle("on", i < n));
}

/* ---------- Laço único de rolagem ---------- */
let pedido = 0;
function agendar() { if (!pedido) pedido = requestAnimationFrame(quadro); }
function quadro() {
  pedido = 0;
  // 1º só leituras (evita forçar layout no meio das escritas)
  const hr = hero.getBoundingClientRect(), hAlt = hero.offsetHeight;
  const cr = criacao.getBoundingClientRect(), cAlt = criacao.offsetHeight;
  const mr = manifesto.getBoundingClientRect();
  const H = innerHeight;
  const sr = sobre.getBoundingClientRect(), sAlt = sobre.offsetHeight;
  const perto = sr.top < H * 1.5 && sr.bottom > -H * 0.5;
  const kr = perto && crachasEl.getBoundingClientRect(), tr = perto && sobreTexto.getBoundingClientRect();
  const kt = perto && sobre.classList.contains("fixa-cel") && crachasTrilho.getBoundingClientRect();
  corDoTopo();
  // 2º escritas
  if (hr.bottom > 0) {
    const p = reduzido ? 0 : faixa(-hr.top, 0, hAlt - H);
    gl?.progresso(p);
    if (!reduzido) { const k = faixa(p, 0.3, 0.95); heroMascote.style.setProperty("--meio", (k * k * (3 - 2 * k)).toFixed(4)); }
    heroTexto.style.opacity = (1 - faixa(p, 0.05, 0.45)).toFixed(3);
    heroTexto.style.transform = `translateY(${(-p * 60).toFixed(1)}px)`;
    heroDica.style.opacity = (1 - faixa(p, 0, 0.15)).toFixed(3);
  }
  if (!reduzido && cr.top < H && cr.bottom > 0) pintarCriacao(faixa(-cr.top, 0, cAlt - H));
  if (mr.top < H && mr.bottom > 0) pintarManifesto(mr);
  if (perto) pintarSobre(sr, sAlt, kr, tr, kt, H);
}
addEventListener("scroll", agendar, { passive: true });
addEventListener("resize", () => { escalarMundo(); montarAnel(); agendar(); });
escalarMundo();
if (reduzido) pintarCriacao(1);
agendar();

/* ---------- 4. Trabalhos: anel 3D ---------- */
const TRABALHOS = [
  { id: "koenigsegg-conceito", nome: "Koenigsegg em movimento", tipo: "Conceito não oficial", url: "https://ngstudio.cc/koenigsegg-conceito/",
    desc: "Seis carros da Koenigsegg em 3D. A pessoa troca de modelo pelo câmbio, segue o carro por um túnel de luz até o salão, gira a câmera e abre a página de cada um. Feito pela NG, sem vínculo com a marca.",
    tags: ["Carros em 3D", "Percurso na rolagem", "Página por modelo"] },
  { id: "roen-sushi", nome: "ROEN Sushi", tipo: "Projeto conceitual", url: "https://ngstudio.cc/roen-sushi/",
    desc: "Omakase com oito lugares no balcão. A faca corta o nome da casa na rolagem, a pessoa escolhe o assento, vê a vista que terá dali e manda a reserva pronta pelo WhatsApp.",
    tags: ["Corte na rolagem", "Escolha do lugar", "Reserva no WhatsApp"] },
  { id: "bocarra", nome: "Bocarra", tipo: "Projeto conceitual", url: "https://ngstudio.cc/bocarra/",
    desc: "Loja de cookies em que a pessoa passa a esteira com a mão, puxa os cookies para a caixa e vê o total na registradora. Dá para montar kits, escolher a fornada e mandar o pedido pelo WhatsApp.",
    tags: ["Monte a sua caixa", "Pedido no WhatsApp", "Fotos com IA"] },
  { id: "kori-sumi", nome: "Kōri & Sumi", tipo: "Projeto conceitual", url: "https://ngstudio.cc/kori-sumi/",
    desc: "Restaurante de sushi na Liberdade. O cardápio vira página como um livro, a tinta cobre o gelo na rolagem e a reserva chega pronta no WhatsApp. Identidade visual de Matilde Mestre.",
    tags: ["Reserva no WhatsApp", "Cardápio que vira página", "Fotos com IA"] },
  { id: "natal-conceito", nome: "Natal no estilo Noel", tipo: "Projeto conceitual", url: "https://ngstudio.cc/natal-conceito/",
    desc: "Site que conta a história do Natal. Um Noel de moletom, criado com IA, gira na rolagem, e no fim há uma árvore de Natal acesa e a contagem até o dia 25.",
    tags: ["Personagem 3D com IA", "Vídeo na rolagem", "Contagem ao vivo"] },
  { id: "natal", nome: "Cartão de Natal da NG", tipo: "Boas festas 2026", url: "https://ngstudio.cc/natal/",
    desc: "O cartão de boas festas da NG para os clientes. O Noel de moletom anda com a rolagem, o cartão chama a pessoa pelo nome e, embaixo da árvore, cada presente aberto guarda uma surpresa.",
    tags: ["Cartão com o nome de quem recebe", "Árvore com presentes", "Contagem até o Natal"] },
  { id: "melitta-conceito", nome: "Melitta, página de vendas", tipo: "Conceito não oficial", url: "https://ngstudio.cc/melitta-conceito/",
    desc: "Estudo de página de vendas com a caixa de café em 3D, loja e carrinho de demonstração. Feito pela NG, sem vínculo com a Melitta.",
    tags: ["Produto em 3D", "Loja e carrinho", "Palavra gigante por capítulo"] },
  { id: "isotopo-conceito", nome: "ISÓTOPO", tipo: "Projeto conceitual", url: "https://ngstudio.cc/isotopo-conceito/",
    desc: "Studio criativo fictício guiado pelo robô Rádio, criado com IA. O robô vira vídeo na rolagem e há um reator que monta uma identidade ao vivo.",
    tags: ["Mascote 3D com IA", "Vídeo na rolagem", "Reator de marca ao vivo"] },
  { id: "luxo-interiores", nome: "Luxo Interiores", tipo: "Projeto conceitual", url: "https://ngstudio.cc/luxo-interiores/",
    desc: "Estúdio de interiores. Um filme atravessa a porta pivotante enquanto a pessoa rola. Identidade visual de Matilde Mestre.",
    tags: ["Vídeo na rolagem", "Imagens com IA", "Formulário no WhatsApp"] },
  { id: "bibas-sorveteria", nome: "Biba's Sorveteria", tipo: "Projeto conceitual", url: "https://ngstudio.cc/bibas-sorveteria/",
    desc: "Sorveteria artesanal com tema claro, mascotes da marca e faixas que correm entre as seções. Identidade visual de Matilde Mestre.",
    tags: ["Mascotes", "Faixas animadas", "Vídeo na rolagem"] },
  { id: "ferraritech", nome: "Ferraritech", tipo: "Projeto conceitual", url: "https://ngstudio.cc/ferraritech/",
    desc: "Assistência técnica de fogões com layout técnico, linha do tempo e um formulário em forma de ordem de serviço. Identidade visual de Matilde Mestre.",
    tags: ["Ordem de serviço", "Linha do tempo", "Vídeo na rolagem"] },
  { id: "matilde-mestre", nome: "Matilde Mestre", tipo: "No ar", real: true, url: "https://matildemestre.cc/",
    desc: "Portfólio da Matilde, cofundadora da NG e designer das nossas identidades visuais, com domínio próprio e os cases das marcas.",
    tags: ["Portfólio", "Domínio próprio", "Faixa de marcas"] },
];
const anel = $("[data-anel]"), anelArea = $("[data-anel-area]");
const PASSO = 360 / TRABALHOS.length;
let rot = 0, atual = 0, raio = 0;
anel.innerHTML = TRABALHOS.map((t, i) => `
  <li class="anel-item" style="--a:${i * PASSO}deg" data-i="${i}">
    <button class="tela" type="button" tabindex="-1">
      <span class="janela-barra"><i></i><i></i><i></i><span translate="no">${t.url.replace(/^https:\/\//, "").replace(/\/$/, "")}</span></span>
      <img src="assets/trabalhos/${t.id}-640.webp" srcset="assets/trabalhos/${t.id}-640.webp 640w, assets/trabalhos/${t.id}-1200.webp 1200w"
        sizes="(max-width: 560px) 78vw, 600px" width="1200" height="750" alt="Imagem do site ${t.nome}" loading="lazy" decoding="async" draggable="false">
    </button>
  </li>`).join("");
const itens = $$(".anel-item", anel);
function montarAnel() {
  const larg = anel.offsetWidth || 600; // largura de layout (não sofre a rotação)
  raio = Math.round((larg / 2 + (celular ? 14 : 40)) / Math.tan(Math.PI / TRABALHOS.length));
  anel.style.setProperty("--r", `${raio}px`);
  pintarAnel();
}
function pintarAnel() {
  anel.style.transform = `translate3d(0, 0, ${-raio}px) rotateY(${rot}deg)`;
  itens.forEach((it, i) => {
    let d = Math.abs((((i * PASSO + rot) % 360) + 540) % 360 - 180);
    it.style.opacity = d < 12 ? 1 : d < 75 ? (0.85 - (d - 12) / 90).toFixed(2) : d < 110 ? 0.12 : 0;
    it.style.visibility = d < 110 ? "visible" : "hidden";
    it.classList.toggle("frente", d < 12);
    it.toggleAttribute("aria-hidden", d >= 12); // só o cartão da frente é lido; os de trás são cenário
    $(".tela", it).tabIndex = d < 12 ? 0 : -1;
  });
}
function irPara(i, animar = true) {
  const n = TRABALHOS.length;
  // menor caminho até o item i
  const alvoBase = -i * PASSO;
  const voltas = Math.round((rot - alvoBase) / 360);
  const alvo = alvoBase + voltas * 360;
  atual = ((i % n) + n) % n;
  mostrarInfo();
  if (!animar || reduzido) { rot = alvo; return pintarAnel(); }
  const de = rot, t0 = performance.now(), ms = 700;
  const passo = (t) => { const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 4); rot = de + (alvo - de) * e; pintarAnel(); if (k < 1) requestAnimationFrame(passo); };
  requestAnimationFrame(passo);
}
const info = { nome: $("[data-info-nome]"), tipo: $("[data-info-tipo]"), desc: $("[data-info-desc]"), tags: $("[data-info-tags]"), link: $("[data-info-link]") };
function mostrarInfo() {
  const t = TRABALHOS[atual];
  info.nome.textContent = t.nome;
  info.tipo.textContent = t.tipo;
  info.tipo.className = "selo" + (t.real ? "" : " selo--conceito");
  info.desc.textContent = t.desc;
  info.tags.innerHTML = t.tags.map((x) => `<li>${x}</li>`).join("");
  info.link.href = t.url;
  $("[data-contador]").textContent = atual + 1;
}
$("[data-total]").textContent = TRABALHOS.length;
$("[data-anel-ant]").addEventListener("click", () => irPara(atual - 1));
$("[data-anel-prox]").addEventListener("click", () => irPara(atual + 1));
anelArea.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") { e.preventDefault(); irPara(atual - 1); }
  if (e.key === "ArrowRight") { e.preventDefault(); irPara(atual + 1); }
});
// arrastar para girar; toque curto abre ou traz para a frente
let arraste = null;
anelArea.addEventListener("pointerdown", (e) => {
  if (e.target.closest(".anel-seta")) return;
  arraste = { x: e.clientX, rot0: rot, moveu: false, id: e.pointerId };
});
anelArea.addEventListener("pointermove", (e) => {
  if (!arraste) return;
  const dx = e.clientX - arraste.x;
  if (!arraste.moveu && Math.abs(dx) > 6) { arraste.moveu = true; anelArea.setPointerCapture(arraste.id); anelArea.classList.add("arrastando"); }
  if (arraste.moveu) { rot = arraste.rot0 + dx * (celular ? 0.32 : 0.2); pintarAnel(); }
});
const soltarAnel = (e) => {
  if (!arraste) return;
  const a = arraste; arraste = null; anelArea.classList.remove("arrastando");
  if (a.moveu) return irPara(Math.round(-rot / PASSO));
  const it = e.target.closest?.(".anel-item");
  if (!it) return;
  const i = +it.dataset.i;
  if (i === atual) abrirVisor(); else irPara(i);
};
anelArea.addEventListener("pointerup", soltarAnel);
anelArea.addEventListener("pointercancel", () => { if (arraste?.moveu) irPara(Math.round(-rot / PASSO)); arraste = null; anelArea.classList.remove("arrastando"); });
anel.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.closest(".frente")) { e.preventDefault(); abrirVisor(); } });
montarAnel(); irPara(0, false);

/* Visor: o site de verdade numa janela */
const visor = $("[data-visor]"), frame = $("[data-visor-frame]");
function abrirVisor() {
  const t = TRABALHOS[atual];
  $("[data-visor-titulo]").textContent = `${t.nome} (${t.tipo.toLowerCase()})`;
  $("[data-visor-link]").href = t.url;
  frame.title = `Site ${t.nome}`;
  frame.src = t.url;
  visor.showModal();
}
$("[data-abrir]").addEventListener("click", abrirVisor);
$("[data-visor-fechar]").addEventListener("click", () => visor.close());
visor.addEventListener("click", (e) => { if (e.target === visor) visor.close(); });
visor.addEventListener("close", () => { frame.src = "about:blank"; });

/* ---------- 5. Capacidades: abas com demonstração ---------- */
const abas = $$("[data-cap]");
const iniciados = new Set();
function abrirAba(aba, foco = false) {
  abas.forEach((a) => {
    const sim = a === aba;
    a.setAttribute("aria-selected", sim); a.tabIndex = sim ? 0 : -1;
    $(`#${a.getAttribute("aria-controls")}`).hidden = !sim;
  });
  if (foco) aba.focus();
  if (celular) aba.scrollIntoView({ block: "nearest", inline: "center", behavior: reduzido ? "auto" : "smooth" });
  iniciarDemo(aba.dataset.cap);
}
abas.forEach((a, i) => {
  a.addEventListener("click", () => abrirAba(a));
  a.addEventListener("keydown", (e) => {
    const mapa = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let j = null;
    if (e.key in mapa) j = (i + mapa[e.key] + abas.length) % abas.length;
    if (e.key === "Home") j = 0; if (e.key === "End") j = abas.length - 1;
    if (j !== null) { e.preventDefault(); abrirAba(abas[j], true); }
  });
});
function iniciarDemo(qual) {
  if (iniciados.has(qual)) return; iniciados.add(qual);
  ({ filme: demoFilme, caixa: demoCaixa, ia: () => demoGaleria("ia"), id: () => demoGaleria("id"), whats: demoWhats, google: demoGoogle })[qual]?.();
}
// o primeiro painel começa a carregar quando a seção chega perto
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); iniciarDemo("filme"); } }, { rootMargin: "300px" }).observe($("#capacidades"));

/* ---------- Quem somos: crachás em 3D que giram com a rolagem ---------- */
// um crachá gira sozinho, depois o outro, e por fim os dois juntos flutuando com o texto do lado
// computador: a seção inteira fica presa | celular: só os crachás ficam presos, e o texto vem depois
let crachas = null, sobreGL = temWebGL() && !reduzido;
const sobre = $("[data-sobre]"), sobreTexto = $("[data-sobre-texto]"), crachasEl = $("[data-crachas]"), crachasTrilho = $("[data-crachas-trilho]");
const mqFixa = matchMedia("(min-width: 901px) and (min-height: 600px)"), mqCel = matchMedia("(max-width: 900px)");
function modoSobre() {
  sobre.classList.toggle("fixa", sobreGL && mqFixa.matches);
  sobre.classList.toggle("fixa-cel", sobreGL && mqCel.matches);
  requestAnimationFrame(areaSobre);
}
// onde os dois param no fim: ao lado do texto (computador presa) ou no meio (resto)
function areaSobre() {
  if (!crachas) return;
  if (sobre.classList.contains("fixa")) {
    const c = crachasEl.getBoundingClientRect(), tx = sobreTexto.getBoundingClientRect();
    const w = Math.max(0.3, (tx.left - c.left - 24) / c.width);
    crachas.area(w / 2, w);
  } else crachas.area(0.5, 1);
}
modoSobre();
mqFixa.addEventListener("change", () => { modoSobre(); agendar(); });
mqCel.addEventListener("change", () => { modoSobre(); agendar(); });
addEventListener("resize", areaSobre);
function pintarSobre(sr, sAlt, kr, tr, kt, H) {
  let p = 1, t = 1;
  if (!reduzido && sobre.classList.contains("fixa")) {
    p = faixa(H * 0.6 - sr.top, 0, sAlt - H + H * 0.6);
    t = faixa(p, 0.8, 0.94);
  } else if (!reduzido && kt) {
    p = faixa(H * 0.6 - kt.top, 0, kt.height - H + H * 0.6);
    t = faixa(H * 0.92 - tr.top, 0, H * 0.3);
  } else if (!reduzido) {
    p = faixa(H - kr.top, 0, H * 0.95);
    t = faixa(H * 0.92 - tr.top, 0, H * 0.3);
  }
  crachas?.progresso(p);
  sobreTexto.style.opacity = t.toFixed(3);
  sobreTexto.style.translate = `0 ${((1 - t) * 28).toFixed(1)}px`;
}
new IntersectionObserver((e, o) => {
  if (!e[0].isIntersecting) return;
  o.disconnect();
  if (!temWebGL()) return;
  carregar3D().then(({ iniciarCrachas }) => iniciarCrachas(crachasEl, {
    pessoas: [{ nome: "Marcio Lima", cargo: "CEO e fundador" }, { nome: "Matilde Mestre", cargo: "CEO e fundadora" }],
    ngUrl: "assets/marca/ng.svg", logoUrl: "assets/marca/logo.svg", reduzido, celular,
  })).then((api) => { crachas = api; areaSobre(); agendar(); })
    .catch(() => { sobreGL = false; modoSobre(); agendar(); });   // sem 3D: ficam as fotos, sem prender a seção
}, { rootMargin: "500px" }).observe(crachasEl);

// o filme da Luxo anda com a rolagem da página: começa quando o quadro entra na tela e termina quando ele sai.
// arrastar o quadro ou a régua também move o filme (até a próxima rolagem). No celular vai um quadro sim, outro não.
function demoFilme() {
  const caixa = $(".demo-filme"), tela = $("[data-filme]"), ctx = tela.getContext("2d"), regua = $("[data-filme-regua]");
  const painel = $("[data-painel=filme]"), grade = $(".cap-grade"), TOTAL = 90, PULO = celular ? 2 : 1, N = Math.ceil(TOTAL / PULO);
  const imgs = [];
  let atual = 0, alvo = 0, desenhado = -1, anim = 0;
  regua.max = N - 1;
  function desenhar(i) {
    // usa o quadro pedido ou, enquanto ele carrega, o mais perto que já chegou
    for (let d = 0; d < N; d++) for (const j of [i - d, i + d]) {
      const im = imgs[j];
      if (im?.complete && im.naturalWidth) { if (j !== desenhado) { ctx.drawImage(im, 0, 0, tela.width, tela.height); desenhado = j; } return; }
    }
  }
  for (let i = 0; i < N; i++) {
    const im = new Image(); im.decoding = "async";
    im.onload = () => { if (i === 0) caixa.classList.add("pronto"); desenhado = -1; desenhar(Math.round(atual)); };
    im.src = `assets/demo/filme/${String(i * PULO).padStart(2, "0")}.webp`; imgs.push(im);
  }
  // segue o alvo com uma mola leve, para o filme deslizar em vez de pular de quadro em quadro
  function seguir() {
    atual += (alvo - atual) * 0.2;
    if (Math.abs(alvo - atual) < 0.02) atual = alvo;
    const q = Math.round(atual); regua.value = q; desenhar(q);
    anim = atual !== alvo ? requestAnimationFrame(seguir) : 0;
  }
  const ir = (q, ja = false) => { alvo = lim(q, 0, N - 1); if (ja) atual = alvo; if (!anim) anim = requestAnimationFrame(seguir); };
  function pelaRolagem() {
    if (reduzido || painel.hidden) return;
    // mede pela grade inteira: no computador o quadro gruda na tela por um trecho e, medido por ele, o filme pararia
    const r = grade.getBoundingClientRect(), H = innerHeight;
    if (r.bottom < -H || r.top > H * 2) return;
    ir(faixa(H * 0.85 - r.top, 0, H * 0.3 + r.height) * (N - 1));
  }
  addEventListener("scroll", pelaRolagem, { passive: true });
  addEventListener("resize", pelaRolagem);
  new MutationObserver(pelaRolagem).observe(painel, { attributes: true, attributeFilter: ["hidden"] });
  pelaRolagem();
  regua.addEventListener("input", () => ir(+regua.value, true));
  let arr = null;
  caixa.addEventListener("pointerdown", (e) => { arr = { x: e.clientX, q: alvo }; caixa.setPointerCapture(e.pointerId); });
  caixa.addEventListener("pointermove", (e) => { if (arr) ir(arr.q + ((e.clientX - arr.x) / caixa.clientWidth) * N); });
  caixa.addEventListener("pointerup", () => (arr = null));
  caixa.addEventListener("pointercancel", () => (arr = null));
}
function demoCaixa() {
  const el = $("[data-caixa]");
  if (!temWebGL()) return;
  carregar3D().then(({ iniciarCaixa }) => iniciarCaixa(el, { pasta: "assets/demo/caixa", reduzido })).catch(() => {});
}
function demoGaleria(qual) {
  const painel = $(`[data-painel="${qual}"]`), imgs = $$("[data-galeria] img", painel), mini = $("[data-miniaturas]", painel);
  imgs[0].classList.add("on");
  mini.innerHTML = imgs.map((im, i) => `<button type="button" aria-pressed="${i === 0}" aria-label="Ver imagem ${i + 1}: ${im.alt}"><img src="${im.dataset.mini}" alt="" width="76" height="48" loading="lazy"></button>`).join("");
  $$("button", mini).forEach((b, i) => b.addEventListener("click", () => {
    imgs.forEach((im, j) => im.classList.toggle("on", i === j));
    $$("button", mini).forEach((x, j) => x.setAttribute("aria-pressed", i === j));
  }));
}
function demoWhats() {
  const f = $("[data-monta]"), msg = $("[data-monta-msg]"), link = $("[data-monta-link]");
  const atualizar = () => {
    const d = new FormData(f);
    const texto = `Olá, NG Studio! Tenho ${d.get("negocio")} e quero ${d.get("pedido")}. Vi a demonstração no site de vocês.`;
    msg.textContent = texto; link.href = zap(texto);
  };
  f.addEventListener("change", atualizar); atualizar();
}
function demoGoogle() {
  $("[data-serp-titulo]").textContent = document.title;
  $("[data-serp-desc]").textContent = $('meta[name="description"]').content;
}
iniciarDemo("whats"); iniciarDemo("google"); // são leves: já ficam prontos

/* ---------- 8. Formulário: monta a mensagem e abre o WhatsApp ---------- */
const form = $("[data-form]"), nota = $("[data-form-nota]");
function marcarErro(campo, ok) {
  const el = form.elements[campo], er = $(`#e-${campo}`);
  el.setAttribute("aria-invalid", !ok); er.hidden = ok;
  if (!ok) el.setAttribute("aria-describedby", `e-${campo}`); else el.removeAttribute("aria-describedby");
  return ok;
}
["nome", "empresa"].forEach((c) => form.elements[c].addEventListener("input", () => { if (form.elements[c].getAttribute("aria-invalid") === "true") marcarErro(c, form.elements[c].value.trim().length > 1); }));
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const nome = form.elements.nome.value.trim(), empresa = form.elements.empresa.value.trim();
  const okNome = marcarErro("nome", nome.length > 1), okEmpresa = marcarErro("empresa", empresa.length > 1);
  if (!okNome || !okEmpresa) { (okNome ? form.elements.empresa : form.elements.nome).focus(); nota.textContent = ""; return; }
  const precisa = form.elements.precisa.value, extra = form.elements.mensagem.value.trim();
  const texto = `Olá, NG Studio! Sou ${nome}, da ${empresa}. Preciso de ${precisa}.` + (extra ? `\n\n${extra}` : "");
  const url = zap(texto);
  const janela = window.open(url, "_blank");
  if (janela) janela.opener = null;
  nota.innerHTML = !janela
    ? `O navegador bloqueou a nova aba. <a href="${url}" target="_blank" rel="noopener">Abrir o WhatsApp com a mensagem</a>`
    : `Abrimos o WhatsApp com a sua mensagem em outra aba. É só apertar enviar.`;
});

/* ---------- Faixa do rodapé: só corre quando aparece ---------- */
const trilho = $("[data-faixa]");
new IntersectionObserver((e) => trilho.classList.toggle("pausa", !e[0].isIntersecting)).observe(trilho);
