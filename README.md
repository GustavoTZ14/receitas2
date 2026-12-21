# fazreceitas

O Astro gera as páginas estáticas em `dist/`. O [Worker](worker.ts) encaminha `/api/avaliacoes` para a [API de avaliações](functions/api/avaliacoes.ts), que usa um banco Cloudflare D1 vinculado como `DB`. As receitas continuam em [receitas.json](src/data/receitas.json).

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
| `PUBLIC_GA_ID` | ID de medição do fluxo Web do Google Analytics 4, começando com `G-` |
| `PUBLIC_ADSENSE_CLIENT` | ID de editor do Google AdSense, começando com `ca-pub-` e seguido de 16 dígitos |

Os IDs são públicos. Não inclua chaves privadas nesses campos. Refaça o build depois de alterar os valores. Sem o ID correspondente, cada tag fica inativa mesmo após o aceite. Para exibir anúncios automáticos, confirme a aprovação do domínio e a configuração dos anúncios na conta do AdSense.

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
