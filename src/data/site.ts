export const site = 'fazreceitas';
export const responsavel = import.meta.env.PUBLIC_RESPONSAVEL?.trim() || site;
export const email = 'gterrrindev@gmail.com';

function identificador(valor: string | undefined, formato: RegExp, nome: string) {
  const id = valor?.trim() ?? '';
  if (id && !formato.test(id)) throw new Error('Identificador inválido em ' + nome);
  return id;
}

export const analytics = identificador(
  import.meta.env.PUBLIC_GA_ID ?? 'GTM-MP5N5ZQH',
  /^(?:GTM-[A-Z0-9]+|G-[A-Z0-9]{6,20})$/,
  'PUBLIC_GA_ID',
);
export const adsense = identificador(import.meta.env.PUBLIC_ADSENSE_CLIENT, /^ca-pub-\d{16}$/, 'PUBLIC_ADSENSE_CLIENT');
