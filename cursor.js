// Rosto do mascote no lugar do ponteiro (só com mouse): pisca enquanto o botão está pressionado.
(() => {
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const PISCADA = 100; // ms: tempo mínimo de olhos fechados num clique rápido
  const raiz = document.documentElement;
  const urls = ["aberto", "fechado"].map((n) => new URL(`assets/mascote/cursor-ng-${n}.png`, document.currentScript.src).href);
  const carregar = (src) => new Promise((ok, erro) => Object.assign(new Image(), { onload: ok, onerror: erro, src }));

  // Campos de texto e itens desativados ficam com o cursor do sistema.
  const regra = (classe, url) => `html.${classe}, html.${classe} :not(:read-write, :disabled) { cursor: url("${url}") 24 24, auto !important; }`;

  Promise.all(urls.map(carregar)).then(() => {
    const estilo = document.createElement("style");
    estilo.textContent = regra("rosto", urls[0]) + regra("rosto.piscando", urls[1]);
    document.head.append(estilo);
    raiz.classList.add("rosto");

    let inicio = 0, espera = 0;
    const abrir = () => { clearTimeout(espera); raiz.classList.remove("piscando"); };
    addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") return;
      clearTimeout(espera);
      inicio = performance.now();
      raiz.classList.add("piscando");
    }, true);
    addEventListener("pointerup", () => {
      clearTimeout(espera);
      espera = setTimeout(abrir, Math.max(0, PISCADA - (performance.now() - inicio)));
    }, true);
    addEventListener("pointercancel", abrir, true);
    addEventListener("blur", abrir);
    document.addEventListener("visibilitychange", abrir);
  }, () => {}); // imagem falhou: continua o cursor padrão
})();
