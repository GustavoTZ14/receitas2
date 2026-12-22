# fazreceitas

O Astro gera as páginas estáticas em `dist/`. O [Worker](worker.ts) encaminha `/api/avaliacoes` para a [API de avaliações](functions/api/avaliacoes.ts), que usa um banco Cloudflare D1 vinculado como `DB`. Cada receita tem um arquivo na coleção [receitas](src/content/receitas).

## Adicionar ou editar receitas

1. Em `src/content/receitas/`, edite o arquivo Markdown desejado ou copie [frango-frito-no-forno.md](src/content/receitas/frango-frito-no-forno.md). Use um nome único em minúsculas, sem acentos e com hífens, como `arroz-de-forno.md`.
2. Defina `ordem` com o próximo número disponível. A opção “Mais recentes” exibe os números maiores primeiro. Para uma receita nova, use um `slug` único começando com o valor exato de `categoria`, por exemplo `Massas/arroz-de-forno`. Mantenha os slugs das receitas existentes para preservar links, favoritos e avaliações.
3. No cabeçalho YAML, entre as linhas `---`, preencha título, categoria, tempo de preparo (por exemplo `40min`, `2h` ou `1h e 10min`), rendimento (por exemplo `4 porções`), nível (`Fácil`, `Médio` ou `Difícil`), ingredientes e etapas de preparo. Escreva cada ingrediente ou etapa em uma linha iniciada com dois espaços e um hífen. Os campos `molho`, `acompanhamento`, `resumo`, `dica` e `titulosPreparo` são opcionais. Se informar títulos, use um por etapa.
4. Depois do segundo `---`, escreva a descrição em Markdown. Você pode separar parágrafos com uma linha em branco e usar **negrito** ou *itálico*. O site já exibe o título e as listas do cabeçalho.
5. Coloque a foto em `src/assets/receitas/`, usando o mesmo nome do arquivo Markdown e a extensão `.webp`. O campo `imagem` aceita uma URL de reserva. Remova ou substitua a URL da receita copiada.
6. Execute `pnpm run build`. O [esquema da coleção](src/content.config.ts) valida os dados. A página, a categoria e o índice de busca são gerados automaticamente. Os destaques e as ocasiões são selecionados por nome de arquivo, sem extensão, em [catalogo.ts](src/data/catalogo.ts).

Para creditar uma referência, inclua `fonte` no cabeçalho. Use `imagemIA: true` para identificar uma ilustração gerada por IA. Os dois campos são independentes e aparecem depois do modo de preparo. Veja o [exemplo do bolo de cenoura](src/content/receitas/bolo-de-cenoura-com-ganache-de-chocolate.md) e os [prompts das ilustrações](docs/prompts-receitas.md).

O índice publicado em `/indice-receitas.json` contém apenas slug, título, categoria e ingredientes. O navegador o busca quando há uma pesquisa. A API usa o mesmo índice via `ASSETS` para validar os slugs. Refaça o build e reinicie o Wrangler para testar avaliações de receitas novas localmente.

## SEO e dados estruturados

O [gerador de JSON-LD](src/data/schema.ts) usa o domínio configurado em `astro.config.mjs` e os dados do catálogo. O campo `tempoPreparo` representa o tempo total da receita, incluindo esperas como marinada e geladeira. A descrição da receita usa `resumo` ou combina o título, o tempo e a primeira frase da introdução. Quando essa combinação ultrapassa 170 caracteres, o site usa uma versão com o rendimento. A média e a quantidade de avaliações entram no JSON-LD quando a API retorna votos para a receita.

As introduções de categorias e os endereços das seleções ficam em [colecoes.ts](src/data/colecoes.ts). As sete ocasiões usam os grupos de [catalogo.ts](src/data/catalogo.ts). A seleção de até 30 minutos usa o tempo total. Cada seleção tem HTML próprio e entra no sitemap. Endereços antigos com parâmetros continuam funcionando.

Para prévias grandes, prefira originais em orientação horizontal com pelo menos 1200 px de largura. A imagem principal mantém o arquivo local no Open Graph e oferece versões menores ao navegador. As imagens das listas usam a primeira receita da seleção. O autor institucional em [Sobre](src/pages/sobre.astro) usa o nome de responsável configurado para o site.

Depois de `pnpm run build`, execute `node --test tests/schema.test.mjs` para conferir metadados, navegação e dados estruturados no HTML de `dist/`.

### Redirecionamento do domínio

O [script de redirecionamento](scripts/redirecionamento.mjs) configura uma [regra na zona Cloudflare](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/create-api/) separadamente do deploy. A regra envia o domínio sem www e as requisições HTTP de www para `https://www.fazreceitas.org` com status 308, preservando caminho e parâmetros. Os dois nomes precisam estar com o proxy da Cloudflare ativo.

1. Confira a regra com `node scripts/redirecionamento.mjs`. Esse comando funciona sem rede.
2. Para ativá-la, disponibilize `CLOUDFLARE_API_TOKEN` apenas no ambiente do terminal com leitura da zona e permissão de edição de Single Redirects (Dynamic URL Redirects) em fazreceitas.org. Execute `node scripts/redirecionamento.mjs --aplicar`. O script acrescenta a regra sem substituir outras regras e interrompe em caso de conflito de referência ou expressão.
3. Verifique com `curl.exe -I "http://fazreceitas.org/Bolos?origem=teste"`. O destino esperado é `https://www.fazreceitas.org/Bolos?origem=teste`. Confira também se o endereço final responde 200 sem redirecionamento adicional.

## Testar no computador

Use Node.js 22.12 ou superior e execute na raiz do projeto.

```sh
pnpm install --frozen-lockfile
pnpm run worker:dev
```

Abra [o site com as avaliações](http://127.0.0.1:8788/Carnes/frango-ao-limao-no-forno#avaliacoes). O comando compila o site e inicia o Wrangler. Os dados locais ficam em `.wrangler/state/`, separados do banco da conta Cloudflare.

Para editar as páginas com recarga automática, mantenha o Wrangler ativo e execute `npm run dev -- --background`. O Astro encaminha os pedidos de avaliações de `localhost:4321` para o Wrangler. Use `npm run astro -- dev stop` para encerrar o Astro.

Com o Wrangler ativo, rode em outro terminal:

```sh
npm run test:avaliacoes
```

Os testes usam apenas a API em `127.0.0.1` e removem as avaliações que criam. Para testar em outra porta, configure `TEST_PORT` (padrão 8788).

## Privacidade, termos e serviços do Google

A [Política de Privacidade](src/pages/politica-de-privacidade.astro) e os [Termos de Uso](src/pages/termos-de-uso.astro) usam o contato definido em [site.ts](src/data/site.ts). Antes de publicar, confira os textos, o nome do controlador e os prazos de retenção conforme a operação real do site.

Copie `.env.example` para `.env` e preencha os valores públicos. Na Cloudflare com integração Git, cadastre-os também como variáveis de build no ambiente de produção. Se publicar pelo Wrangler, os valores devem estar disponíveis no computador que gera o build.

| Variável | Valor |
| --- | --- |
| `PUBLIC_RESPONSAVEL` | Nome completo ou razão social do responsável. Por padrão aparece fazreceitas. |
| `PUBLIC_GA_ID` | Contêiner do Google Tag Manager (padrão `GTM-MP5N5ZQH`) ou ID de medição direto do GA4 (`G-`). Defina o valor vazio para desativar as estatísticas. |
| `PUBLIC_ADSENSE_CLIENT` | ID de editor do Google AdSense, começando com `ca-pub-` e seguido de 16 dígitos |

Os IDs são públicos. Não inclua chaves privadas nesses campos. Refaça o build depois de alterar os valores. Para medir visitas pelo Tag Manager, configure e publique a tag do GA4 no contêiner. O site carrega o contêiner somente com autorização para estatísticas. Para exibir anúncios automáticos, confirme a aprovação do domínio e a configuração dos anúncios na conta do AdSense.

O aviso usa o [modo de consentimento básico do Google](https://developers.google.com/tag-platform/security/guides/consent). Na primeira visita, nenhuma tag opcional é carregada. O visitante pode gerenciar as duas finalidades pelo rodapé. Ao retirar uma permissão ativa, a página recarrega para encerrar a execução da tag. O cookie de escolha vale 180 dias.

O aviso próprio não é uma plataforma certificada pelo Google. Antes de veicular anúncios personalizados no Espaço Econômico Europeu, Reino Unido ou Suíça, [configure uma CMP certificada integrada ao TCF](https://support.google.com/adsense/answer/13554116?hl=pt-BR) e coordene a exibição dos avisos.

## Publicar com Cloudflare Workers Builds

O [wrangler.jsonc](wrangler.jsonc) configura o Worker `receitas2`, o diretório de arquivos estáticos `dist/` e o vínculo D1. Confira se `name` corresponde ao Worker conectado ao repositório.

| Campo no painel | Valor |
| --- | --- |
| Diretório raiz | Raiz do repositório |
| Build command | `pnpm run build` |
| Deploy command | `npx wrangler deploy` |

Para verificar o pacote localmente, execute `pnpm run build` e depois `npx wrangler deploy --dry-run`. A simulação não publica o site nem testa permissões da conta. Para uma publicação manual, use `npx wrangler login` e `pnpm run worker:deploy`.

### Banco de avaliações

O nome configurado é `receitaria-avaliacoes`. Sem `database_id`, o Wrangler pode [vincular ou provisionar o D1 durante o deploy](https://developers.cloudflare.com/workers/wrangler/configuration/#automatic-provisioning). A credencial de publicação precisa ter permissão para gerenciar o banco. Se já existe um D1 com avaliações, confira o nome e informe o UUID real em `database_id` dentro de `d1_databases[0]` antes da publicação. Reserve outro banco para testes.

Na primeira consulta em um banco vazio, a API usa [o esquema inicial](migrations/0001_avaliacoes.sql) para criar a tabela e o índice. A criação pode ser repetida sem apagar dados. Para aplicar migrações futuras, use `npm run db:local` no computador e `npm run db:remote` com o banco da conta configurado.

Após o deploy, abra `/api/avaliacoes` no domínio publicado. Um banco vazio responde com `{"resumos":[]}`. Abra uma receita, envie uma nota e confira o resultado em uma janela anônima.

### Alternativa para um projeto Cloudflare Pages existente

O modo Pages usa a pasta `functions/`. Configure o vínculo D1 `DB` no [painel do Pages](https://developers.cloudflare.com/pages/functions/bindings/#d1-databases). Use `npm run pages:dev` para testes locais ou `npm run pages:deploy` para publicar no projeto Pages `receitas2`. O envio manual da pasta `dist/` pelo painel não compila a API.

## Como funcionam as avaliações

- A nota de 1 a 5 é obrigatória. O nome e o comentário são opcionais e públicos. Comentários aparecem assim que são enviados, sem fila de moderação.
- Um cookie privado identifica o navegador por até um ano. Cada navegador pode atualizar ou remover a própria avaliação por receita enquanto mantiver o cookie. Limpar cookies remove a possibilidade de editar, mas mantém a publicação. Esse mecanismo não identifica uma pessoa em navegadores diferentes.
- A API usa o slug completo como chave da receita. Ao renomear um slug, atualize também a coluna `receita` na tabela `avaliacoes`.
- Favoritos continuam no navegador. Avaliações antigas salvas em `localStorage` permanecem privadas e não são enviadas ao D1.
- Para remover um comentário pelo painel D1, confirme o registro com `SELECT id, receita, nome, comentario FROM avaliacoes ORDER BY id DESC LIMIT 30` e remova somente o ID identificado. A média será recalculada na próxima consulta.
