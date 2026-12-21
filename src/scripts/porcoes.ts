const seletor = document.querySelector<HTMLElement>('.servings')!;
const [menos, mais] = seletor.querySelectorAll('button');
const saida = seletor.querySelector('output')!;
const base = Number(seletor.dataset.base);
const intervalo = saida.value.includes(' a ');
const ingredientes = Array.from(document.querySelectorAll('#ingredientes label span'), el => ({
  el, texto: el.textContent!,
}));
const fracoes: Record<string, number> = { '¼': 1/4, '½': 1/2, '¾': 3/4, '⅓': 1/3, '⅔': 2/3 };
const formato = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });

// Preserva medidas que descrevem o corte, peso unitário ou tempo de molho.
function ajustar(texto: string, fator: number) {
  if (fator === 1) return texto;
  return texto.replace(/(^|de |mais |com |ou |a |: |\()(\d+\s*[¼½¾⅓⅔]|\d+|[¼½¾⅓⅔])/g,
    (trecho, prefixo, quantidade, posicao) => {
      const resto = texto.slice(posicao + trecho.length);
      if (/^(?:,\d|\s*(?:cm|minutos|partes|triângulos))/.test(resto)) return trecho;
      if (prefixo === 'de ' && !/^(suco|raspas|sudo)/i.test(texto)) return trecho;
      const numero = parseInt(quantidade) || 0;
      const fracao = fracoes[quantidade.at(-1)] ?? 0;
      return prefixo + formato.format((numero + fracao) * fator);
    });
}

let porcoes = base;
function atualizar() {
  const fator = porcoes / base;
  saida.value = intervalo ? porcoes + ' a ' + 6 * fator : String(porcoes);
  menos.disabled = porcoes <= (intervalo ? 2 : 1);
  mais.disabled = porcoes >= 24;
  document.querySelector<HTMLElement>('#ajuste')!.hidden = fator === 1;
  for (const {el, texto} of ingredientes) el.textContent = ajustar(texto, fator);
}
menos.addEventListener('click', () => { porcoes -= intervalo ? 2 : 1; atualizar(); });
mais.addEventListener('click', () => { porcoes += intervalo ? 2 : 1; atualizar(); });
atualizar();
