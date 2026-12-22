// Uma regra na zona mantém os arquivos estáticos fora das invocações do Worker.
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: { aplicar: { type: 'boolean' } } });
const fase = 'http_request_dynamic_redirect';
const regra = {
  ref: 'fazreceitas_https_www',
  description: 'fazreceitas.org para HTTPS com www',
  expression: '(http.host eq "fazreceitas.org") or (http.host eq "www.fazreceitas.org" and not ssl)',
  action: 'redirect',
  action_parameters: {
    from_value: {
      target_url: { expression: 'concat("https://www.fazreceitas.org", http.request.uri.path)' },
      preserve_query_string: true,
      status_code: 308,
    },
  },
  enabled: true,
};

async function api(caminho, corpo) {
  const resposta = await fetch('https://api.cloudflare.com/client/v4' + caminho, {
    method: corpo ? 'POST' : 'GET',
    headers: {
      Authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN,
      'Content-Type': 'application/json',
    },
    body: corpo && JSON.stringify(corpo),
  });
  const dados = await resposta.json();
  if (!resposta.ok || !dados.success) throw new Error(JSON.stringify(dados.errors));
  return dados.result;
}

async function aplicar() {
  if (!process.env.CLOUDFLARE_API_TOKEN) throw new Error('Defina CLOUDFLARE_API_TOKEN no ambiente.');
  const zonas = await api('/zones?name=fazreceitas.org&status=active');
  if (zonas.length !== 1 || zonas[0].name !== 'fazreceitas.org') throw new Error('Verifique o acesso à zona fazreceitas.org.');
  const base = '/zones/' + zonas[0].id + '/rulesets';
  const conjuntos = await api(base);
  const conjunto = conjuntos.find(c => c.phase === fase && c.kind === 'zone');
  if (!conjunto) {
    await api(base, { name: 'Redirecionamentos', kind: 'zone', phase: fase, rules: [regra] });
  } else {
    const caminho = base + '/' + conjunto.id;
    const { rules = [] } = await api(caminho);
    const existente = rules.find(r => r.ref === regra.ref || r.expression === regra.expression);
    if (existente) {
      const alvo = existente.action_parameters?.from_value;
      if (existente.enabled && existente.expression === regra.expression && existente.action === regra.action &&
          alvo?.status_code === 308 && alvo.preserve_query_string &&
          alvo.target_url?.expression === regra.action_parameters.from_value.target_url.expression) {
        console.log('A regra já está configurada.');
        return;
      }
      throw new Error('Já existe uma regra diferente com essa referência ou expressão. Nenhuma regra foi alterada.');
    }
    await api(caminho + '/rules', regra);
  }
  console.log('Regra criada. Verifique os redirecionamentos no domínio público.');
}

if (values.aplicar) await aplicar();
else console.log(JSON.stringify(regra, null, 2));
