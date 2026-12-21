type Preferencias = { analytics: boolean; adsense: boolean };
const raiz = document.querySelector<HTMLElement>('#cookies')!;
const { ga, ads } = raiz.dataset;
const aviso = raiz.querySelector<HTMLElement>('#aviso-cookies')!;
const dialogo = raiz.querySelector('dialog')!;
const form = dialogo.querySelector('form')!;
const analytics = form.querySelector<HTMLInputElement>('[name=analytics]')!;
const adsense = form.querySelector<HTMLInputElement>('[name=adsense]')!;
const chave = 'fazreceitas_cookies';
const validade = 180 * 24 * 60 * 60;
const negado = { analytics: false, adsense: false };

function ler(): Preferencias | null {
  const escolha = document.cookie.split('; ').find(c => c.startsWith(chave + '='))?.split('=')[1];
  if (!escolha || !/^v1\.[01]{2}$/.test(escolha)) return null;
  return { analytics: escolha[3] === '1', adsense: escolha[4] === '1' };
}

function limparCookies(padrao: RegExp) {
  // Os cookies do Google podem estar no domínio do site ou no domínio pai.
  const partes = location.hostname.split('.');
  const dominios = [''];
  for (let i = 0; i < partes.length - 1; i++) dominios.push('; Domain=' + partes.slice(i).join('.'));
  for (const par of document.cookie.split('; ')) {
    const nome = par.split('=')[0];
    if (padrao.test(nome)) {
      for (const dominio of dominios) document.cookie = nome + '=; Max-Age=0; Path=/' + dominio;
    }
  }
}

function carregar(src: string, anuncio = false) {
  const script = document.createElement('script');
  script.async = true;
  if (anuncio) script.crossOrigin = 'anonymous';
  script.src = src;
  document.head.appendChild(script);
}

const google = window as Window & {
  dataLayer?: IArguments[];
  gtag?: (...args: unknown[]) => void;
};

function consentimento(p: Preferencias) {
  const anuncios = p.adsense && ads ? 'granted' : 'denied';
  return {
    analytics_storage: p.analytics && ga ? 'granted' : 'denied',
    ad_storage: anuncios, ad_user_data: anuncios, ad_personalization: anuncios,
  };
}

function ativar(p: Preferencias, anterior: Preferencias) {
  if (!(p.analytics && ga) && !(p.adsense && ads)) return;
  if (!google.gtag) {
    google.dataLayer ??= [];
    google.gtag = function () { google.dataLayer!.push(arguments); };
    google.gtag('consent', 'default', consentimento(negado));
  }
  google.gtag('consent', 'update', consentimento(p));
  if (ga && p.analytics && !anterior.analytics) {
    const opcoes = {
      cookie_expires: validade,
      cookie_update: false,
      page_location: location.origin + location.pathname,
      page_referrer: document.referrer.split(/[?#]/)[0],
    };
    if (ga.startsWith('GTM-')) {
      google.gtag('set', opcoes);
      google.gtag('js', new Date());
      carregar('https://www.googletagmanager.com/gtm.js?id=' + ga);
    } else {
      google.gtag('js', new Date());
      google.gtag('config', ga, opcoes);
      carregar('https://www.googletagmanager.com/gtag/js?id=' + ga);
    }
  }
  if (ads && p.adsense && !anterior.adsense) {
    carregar('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ads, true);
  }
}

let atual = ler();
aviso.hidden = atual !== null;
if (atual) ativar(atual, negado);

function aplicar(proxima: Preferencias | null) {
  const antes = atual ?? negado;
  const depois = proxima ?? negado;
  const revogou = (antes.analytics && !depois.analytics) || (antes.adsense && !depois.adsense);
  aviso.hidden = proxima !== null;
  atual = proxima;
  if (!depois.analytics) limparCookies(/^(_ga(_.*)?|_gid|_gat(_.*)?)$/);
  if (!depois.adsense) limparCookies(/^(__gads|__gpi|__eoi|_gcl_.*)$/);
  if (revogou && google.gtag) {
    google.gtag('consent', 'update', consentimento(depois));
    location.reload();
    return;
  }
  ativar(depois, antes);
}

function salvar(p: Preferencias) {
  const valor = 'v1.' + Number(p.analytics) + Number(p.adsense);
  const seguro = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = chave + '=' + valor + '; Path=/; SameSite=Lax; Max-Age=' + validade + seguro;
  dialogo.close();
  aplicar(ler() ?? negado);
}

document.querySelectorAll('[data-cookies-open]').forEach(botao => {
  botao.addEventListener('click', () => {
    const p = atual ?? negado;
    analytics.checked = p.analytics;
    adsense.checked = p.adsense;
    dialogo.showModal();
  });
});
raiz.querySelector('#fechar-cookies')!.addEventListener('click', () => dialogo.close());
raiz.querySelector('#recusar-cookies')!.addEventListener('click', () => salvar(negado));
raiz.querySelector('#aceitar-cookies')!.addEventListener('click', () => salvar({ analytics: true, adsense: true }));
form.addEventListener('submit', evento => {
  evento.preventDefault();
  salvar({ analytics: analytics.checked, adsense: adsense.checked });
});

// Revalida a escolha ao voltar de outra aba ou do cache de navegação.
function sincronizar() {
  const proxima = ler();
  if (proxima?.analytics !== atual?.analytics || proxima?.adsense !== atual?.adsense) aplicar(proxima);
}
window.addEventListener('pageshow', sincronizar);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) sincronizar();
});
