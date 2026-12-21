export function ler<T>(chave: string, inicial: T): T {
  try {
    return JSON.parse(localStorage.getItem('receitaria:' + chave) ?? 'null') ?? inicial;
  } catch {
    return inicial;
  }
}

export function gravar(chave: string, valor: unknown) {
  try {
    localStorage.setItem('receitaria:' + chave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

export const salvas = () => ler<string[]>('salvas', []);
