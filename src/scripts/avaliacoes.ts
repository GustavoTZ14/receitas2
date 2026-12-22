interface Resumo { receita: string; media: number; total: number }
interface Avaliacao { id: number; nome: string; comentario: string; nota: number; data: string }
interface Dados { resumos: Resumo[]; minha: Avaliacao | null; itens: Avaliacao[]; antes: number | null }

const slug = document.querySelector<HTMLElement>('[data-receita]')?.dataset.receita;
const api = '/api/avaliacoes';
const mediaFormatada = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1 });
const estrelas = (n: number) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
const quantidade = (n: number) => n + (n === 1 ? ' avaliação' : ' avaliações');

function atualizarEstrelas(resumos: Resumo[]) {
  const porReceita = new Map(resumos.map(r => [r.receita, r]));
  document.querySelectorAll<HTMLElement>('[data-rating]').forEach(el => {
    const dados = porReceita.get(el.dataset.rating!);
    const texto = dados ? mediaFormatada.format(dados.media) + ' de 5 em ' + quantidade(dados.total) : 'Sem avaliação';
    el.textContent = estrelas(dados?.media ?? 0);
    el.title = texto;
    el.setAttribute('aria-label', texto);
    el.nextElementSibling!.textContent = dados ? mediaFormatada.format(dados.media) + ' (' + dados.total + ')' : '';
  });
}

async function requisicao(metodo = 'GET', corpo?: object, antes?: number | null): Promise<Dados> {
  const url = new URL(api, location.origin);
  if (slug) url.searchParams.set('receita', slug);
  if (antes) url.searchParams.set('antes', String(antes));
  const resposta = await fetch(url, {
    method: metodo,
    headers: corpo ? { 'Content-Type': 'application/json' } : {},
    body: corpo ? JSON.stringify(corpo) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (!resposta.headers.get('content-type')?.includes('application/json')) throw new Error();
  const dados = await resposta.json();
  if (!resposta.ok) throw new Error(dados.erro);
  return dados;
}

function atualizarSchema(totais: Resumo | undefined) {
  const schema = document.querySelector<HTMLScriptElement>('#schema');
  if (!schema?.textContent) return;
  const pagina = JSON.parse(schema.textContent);
  if (pagina.mainEntity?.['@type'] !== 'Recipe') return;
  if (totais && totais.total > 0) {
    pagina.mainEntity.aggregateRating = {
      '@type': 'AggregateRating', ratingValue: totais.media, ratingCount: totais.total,
    };
  } else {
    delete pagina.mainEntity.aggregateRating;
  }
  schema.textContent = JSON.stringify(pagina).replaceAll('<', '\\u003c');
}

function iniciarFormulario(secao: HTMLElement) {
  const form = secao.querySelector('form')!;
  const nome = form.querySelector<HTMLInputElement>('#nome-publico')!;
  const comentario = form.querySelector('textarea')!;
  const enviar = form.querySelector('button')!;
  const excluir = form.querySelector<HTMLButtonElement>('#excluir')!;
  const retorno = form.querySelector<HTMLElement>('#retorno')!;
  const estado = secao.querySelector<HTMLElement>('#estado-avaliacoes')!;
  const resumo = secao.querySelector<HTMLElement>('#resumo-notas')!;
  const lista = secao.querySelector('ul')!;
  const modelo = secao.querySelector('template')!;
  const mais = secao.querySelector<HTMLButtonElement>('#mais-avaliacoes')!;
  const recarregar = secao.querySelector<HTMLButtonElement>('#recarregar')!;
  let cursor: number | null = null;
  let enviando = false;

  function mostrar(dados: Dados, acrescentar: boolean) {
    atualizarEstrelas(dados.resumos);
    const totais = dados.resumos.find(r => r.receita === slug);
    atualizarSchema(totais);
    resumo.hidden = !totais;
    estado.textContent = totais ? '' : 'Seja a primeira pessoa a avaliar esta receita.';
    if (totais) {
      resumo.querySelector('strong')!.textContent = mediaFormatada.format(totais.media);
      resumo.querySelector('span')!.textContent = estrelas(totais.media);
      resumo.querySelector('p')!.textContent = quantidade(totais.total);
    }
    if (!acrescentar) {
      lista.replaceChildren();
      form.reset();
      form.hidden = false;
      excluir.hidden = !dados.minha;
      enviar.textContent = dados.minha ? 'Atualizar avaliação' : 'Publicar avaliação';
      if (dados.minha) {
        form.querySelector<HTMLInputElement>('input[value="' + dados.minha.nota + '"]')!.checked = true;
        nome.value = dados.minha.nome;
        comentario.value = dados.minha.comentario;
      }
    }
    for (const item of dados.itens) {
      const linha = modelo.content.cloneNode(true) as DocumentFragment;
      linha.querySelector('.avatar')!.textContent = Array.from(item.nome)[0].toUpperCase();
      linha.querySelector('strong')!.textContent = item.nome + (item.id === dados.minha?.id ? ' (você)' : '');
      linha.querySelector('time')!.dateTime = item.data;
      linha.querySelector('time')!.textContent = new Date(item.data).toLocaleDateString('pt-BR');
      linha.querySelector('.nota')!.textContent = estrelas(item.nota);
      linha.querySelector('p')!.textContent = item.comentario;
      lista.append(linha);
    }
    cursor = dados.antes;
    mais.hidden = !cursor;
  }

  async function atualizar(metodo = 'GET', corpo?: object, acrescentar = false) {
    if (enviando) return;
    enviando = true;
    form.querySelector('fieldset')!.disabled = true;
    mais.disabled = true;
    recarregar.hidden = true;
    retorno.textContent = metodo === 'GET' ? '' : 'Salvando…';
    try {
      mostrar(await requisicao(metodo, corpo, acrescentar ? cursor : null), acrescentar);
      if (metodo === 'POST') retorno.textContent = 'Avaliação publicada.';
      if (metodo === 'DELETE') retorno.textContent = 'Avaliação excluída.';
    } catch (erro) {
      if (form.hidden) {
        estado.textContent = 'Não foi possível carregar as avaliações.';
        recarregar.hidden = false;
      } else {
        retorno.textContent = erro instanceof Error && erro.message && !(erro instanceof TypeError)
          ? erro.message : 'Não foi possível concluir. Tente novamente.';
      }
    } finally {
      enviando = false;
      form.querySelector('fieldset')!.disabled = false;
      mais.disabled = false;
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const nota = Number(new FormData(form).get('nota'));
    atualizar('POST', { nota, nome: nome.value, comentario: comentario.value });
  });
  excluir.addEventListener('click', () => {
    if (confirm('Excluir sua avaliação desta receita?')) atualizar('DELETE');
  });
  mais.addEventListener('click', () => atualizar('GET', undefined, true));
  recarregar.addEventListener('click', () => atualizar());
  atualizar();
}

if (slug) {
  iniciarFormulario(document.querySelector('#avaliacoes')!);
} else if (document.querySelector('[data-rating]')) {
  // O catálogo continua disponível quando o site é servido sem Pages Functions.
  window.addEventListener('pageshow', () => {
    requisicao().then(dados => atualizarEstrelas(dados.resumos)).catch(() => {});
  });
}
