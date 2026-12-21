# fazreceitas

O Astro gera as páginas estáticas em `dist/`. A [Pages Function](functions/api/avaliacoes.ts) atende somente `/api/avaliacoes` e usa um banco Cloudflare D1 vinculado como `DB`. As receitas continuam em [receitas.json](src/data/receitas.json).

## Testar no computador

Use Node.js 22.12 ou superior e execute na raiz do projeto.

```sh
npm ci
npm run pages:dev
```

Abra [o site com as avaliações](http://127.0.0.1:8788/Carnes/frango-ao-limao-no-forno#avaliacoes). O comando compila o site, aplica as migrações locais e inicia o Wrangler. Os dados locais ficam em `.wrangler/state/`, separados do banco da conta Cloudflare. O identificador de zeros do arquivo de configuração funciona para testes locais.

Para editar as páginas com recarga automática, mantenha o Wrangler ativo e execute `npm run dev -- --background`. O Astro encaminha os pedidos de avaliações de `localhost:4321` para o Wrangler. Use `npm run astro -- dev stop` para encerrar o Astro.

Com o Wrangler ativo, rode em outro terminal:

```sh
npm run test:avaliacoes
```

Os testes usam apenas a API em `127.0.0.1:8788` e removem as avaliações que criam.

## Privacidade, termos e serviços do Google

A [Política de Privacidade](src/pages/politica-de-privacidade.astro) e os [Termos de Uso](src/pages/termos-de-uso.astro) usam o contato definido em [site.ts](src/data/site.ts). Antes de publicar, confira os textos, o nome do controlador e os prazos de retenção conforme a operação real do site.

Copie `.env.example` para `.env` e preencha os valores públicos. No Cloudflare Pages com integração Git, cadastre-os também como variáveis de build no ambiente de produção. Se publicar pelo Wrangler, os valores devem estar disponíveis no computador que gera o build.

| Variável | Valor |
| --- | --- |
| `PUBLIC_RESPONSAVEL` | Nome completo ou razão social do responsável. Por padrão aparece fazreceitas. |
| `PUBLIC_GA_ID` | ID de medição do fluxo Web do Google Analytics 4, começando com `G-` |
| `PUBLIC_ADSENSE_CLIENT` | ID de editor do Google AdSense, começando com `ca-pub-` e seguido de 16 dígitos |

Os IDs são públicos. Não inclua chaves privadas nesses campos. Refaça o build depois de alterar os valores. Sem o ID correspondente, cada tag fica inativa mesmo após o aceite. Para exibir anúncios automáticos, confirme a aprovação do domínio e a configuração dos anúncios na conta do AdSense.

O aviso usa o [modo de consentimento básico do Google](https://developers.google.com/tag-platform/security/guides/consent). Na primeira visita, nenhuma tag opcional é carregada. O visitante pode gerenciar as duas finalidades pelo rodapé. Ao retirar uma permissão ativa, a página recarrega para encerrar a execução da tag. O cookie de escolha vale 180 dias.

O aviso próprio não é uma plataforma certificada pelo Google. Antes de veicular anúncios personalizados no Espaço Econômico Europeu, Reino Unido ou Suíça, [configure uma CMP certificada integrada ao TCF](https://support.google.com/adsense/answer/13554116?hl=pt-BR) e coordene a exibição dos avisos.

## Configurar a Cloudflare pela primeira vez

1. Entre na conta que vai hospedar o site e crie o banco.

   ```sh
   npx wrangler login
   npm run db:create
   ```

2. Copie o UUID retornado para `database_id` em [wrangler.jsonc](wrangler.jsonc). Se já existir um banco para este projeto, use o UUID dele e ajuste `database_name`. Mantenha o vínculo `DB`. Ao alterar o UUID, o Wrangler também passa a usar outro banco local.
3. Confira o campo `name`. O valor sugerido é `receitas2`. Se o projeto já existir no Cloudflare Pages, use o nome real e confira os vínculos e variáveis existentes antes de publicar. Se for um projeto novo para envio direto, crie-o com `npx wrangler pages project create receitas2` e selecione sua branch de produção.
4. Aplique o esquema ao banco da conta.

   ```sh
   npm run db:remote
   ```

5. Para publicar pelo Wrangler, execute na raiz do projeto, na branch de produção.

   ```sh
   npm run pages:deploy
   ```

   Se usar integração com o GitHub, inclua o arquivo de configuração atualizado e a pasta `functions/` no repositório. Configure o build como `npm run build` e a saída como `dist`. Para isolar avaliações de testes, configure um banco D1 separado para os ambientes de prévia.

6. Acesse `/api/avaliacoes` no domínio publicado. Um banco vazio responde com `{"resumos":[]}`. Abra uma receita, envie uma nota e confira o resultado em uma janela anônima.

Apenas arrastar `dist/` para o painel publica os arquivos estáticos sem compilar a pasta `functions/`. Consulte [a documentação de upload do Pages](https://developers.cloudflare.com/pages/get-started/direct-upload/#functions) e [os vínculos do D1](https://developers.cloudflare.com/pages/functions/bindings/#d1-databases).

## Como funcionam as avaliações

- A nota de 1 a 5 é obrigatória. O nome e o comentário são opcionais e públicos. Comentários aparecem assim que são enviados, sem fila de moderação.
- Um cookie privado identifica o navegador por até um ano. Cada navegador pode atualizar ou remover a própria avaliação por receita enquanto mantiver o cookie. Limpar cookies remove a possibilidade de editar, mas mantém a publicação. Esse mecanismo não identifica uma pessoa em navegadores diferentes.
- A API usa o slug completo como chave da receita. Ao renomear um slug, atualize também a coluna `receita` na tabela `avaliacoes`.
- Favoritos continuam no navegador. Avaliações antigas salvas em `localStorage` permanecem privadas e não são enviadas ao D1.
- Para remover um comentário pelo painel D1, confirme o registro com `SELECT id, receita, nome, comentario FROM avaliacoes ORDER BY id DESC LIMIT 30` e remova somente o ID identificado. A média será recalculada na próxima consulta.
