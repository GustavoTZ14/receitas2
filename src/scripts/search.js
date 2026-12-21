import { buscar } from './busca';

const campo = document.querySelector('#search');
const input = campo.querySelector('input');
const lista = campo.querySelector('#sugestoes');
const pequeno = matchMedia('(max-width: 480px)');
const original = input.placeholder;
function ajustarTexto() {
  input.placeholder = pequeno.matches ? 'Receita ou ingrediente' : original;
}
pequeno.addEventListener('change', ajustarTexto);
ajustarTexto();

async function sugerir() {
  const termo = input.value.trim();
  lista.hidden = termo.length < 2;
  if (lista.hidden) return;
  lista.replaceChildren();
  let resultados;
  try {
    resultados = await buscar(termo);
  } catch {
    if (termo === input.value.trim()) lista.hidden = true;
    return;
  }
  if (termo !== input.value.trim() || lista.hidden) return;
  lista.replaceChildren();
  for (const receita of resultados.slice(0, 7)) {
    const link = document.createElement('a');
    link.href = '/' + receita.slug;
    link.textContent = receita.titulo;
    lista.append(link);
  }
  if (!lista.childElementCount) {
    const vazio = document.createElement('p');
    vazio.textContent = 'Nenhuma receita encontrada.';
    lista.append(vazio);
  }
}

input.addEventListener('input', sugerir);
input.addEventListener('focus', sugerir);
campo.addEventListener('keydown', event => {
  if (event.key === 'Escape') lista.hidden = true;
  if (event.key === 'ArrowDown' && !lista.hidden && event.target === input) {
    event.preventDefault();
    lista.querySelector('a')?.focus();
  }
});
document.addEventListener('click', event => {
  if (!campo.contains(event.target)) lista.hidden = true;
});
campo.addEventListener('focusout', event => {
  if (event.relatedTarget && !campo.contains(event.relatedTarget)) lista.hidden = true;
});
