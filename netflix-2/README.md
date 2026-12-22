# NETFLIX 2%

Reconstrução da plataforma original em React, TypeScript e Vite. A versão anterior foi preservada na pasta pai. Esta pasta pode ser executada de forma independente.

## Requisitos

- Node.js compatível com Vite 8 e as dependências do lockfile.
- npm.
- Projeto Supabase para contas e sincronização.
- Supabase CLI e Docker para testar o banco localmente.

## Executar

```sh
npm ci
npm run dev
```

Abra o endereço informado pelo Vite. Sem configuração Supabase, o catálogo original e os favoritos, histórico e tema locais continuam disponíveis. Contas e administração exigem o backend.

```sh
npm run build
npm run preview
```

## Supabase

1. Crie um projeto Supabase e aplique `supabase/migrations/001_initial.sql` pelo fluxo de migrações.
2. Execute `supabase/seed/catalog.sql` no banco de destino após a migração. O seed é reexecutável e preserva valores existentes quando a origem tem campos opcionais vazios.
3. Copie `.env.example` para `.env` e preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` com os valores públicos do projeto.
4. Configure as URLs permitidas do Auth para o endereço local e de produção, incluindo `/perfil` e `/redefinir-senha`.
5. Para autorizar um administrador, insira o UUID do usuário em `public.user_roles` com a função `admin` por uma conexão administrativa ao banco. Usuários comuns não possuem permissão de escrita nessa tabela.
6. Para habilitar fotos de perfil do dispositivo, aplique `supabase/migrations/002_private_avatars.sql` depois da migração inicial. Ela cria o bucket privado `avatars` e as políticas de acesso por usuário. A interface aceita JPG, PNG e WebP de até 5 MB e gera uma prévia antes de salvar.
7. Para enviar banners e capas pelo painel, aplique `supabase/migrations/003_catalog_images.sql`. O bucket `catalog-images` serve as imagens públicas do catálogo. Somente administradores podem enviar ou remover arquivos. O limite é de 5 MB por imagem JPG, PNG ou WebP.
8. Para habilitar avaliações, aplique `supabase/migrations/004_ratings.sql`. Cada conta pode registrar uma nota inteira de 1 a 5 por série ou episódio. A função pública retorna apenas média e quantidade de votos. A porcentagem corresponde à média dividida por 5.

Os links de fotos privadas são temporários. O aplicativo guarda o caminho do arquivo e solicita um novo link ao abrir o perfil. Fotos antigas cadastradas por URL continuam disponíveis.

Nunca coloque chaves secretas ou service_role em variáveis VITE. As políticas RLS protegem os dados pessoais e validam a escrita administrativa no banco.

## Catálogo

`npm run catalog:import` lê `scripts/source/catalogo.original.js`, gera `src/data/catalog.json` e o seed SQL, e verifica os recursos visuais em `public/assets`. O processo também registra chaves auxiliares sem episódio em `scripts/source-notes.json`. O processo verifica 4 séries, 258 episódios e 257 IDs únicos. O episódio 245 de A VIDA 2% permanece sem vídeo, título personalizado ou duração. A numeração interna é preservada.

O campo `descricao` do episódio original contém títulos personalizados. A migração os armazena em `custom_title`. A chave textual `extra` do objeto original não gera um episódio e fica registrada em scripts/source-notes.json e no arquivo de origem local. O seed pode atualizar campos preenchidos de acordo com a origem. Revise mudanças administrativas antes de reexecutá-lo em produção.

## Dados e segurança

- `series`, `seasons`, `episodes` armazenam o catálogo público.
- `profiles`, `user_preferences`, `favorites`, `watch_history` e `playback_progress` pertencem ao usuário.
- `user_roles` controla a administração.
- Preferências, favoritos de séries e episódios e histórico anteriores do navegador são lidos para visitantes. Ao entrar, a conta usa seus próprios dados remotos. Não há mesclagem automática de dados locais para a conta.
- O player utiliza a API IFrame do YouTube com domínio de privacidade aprimorada. A disponibilidade depende do vídeo e das regras do YouTube. O progresso é salvo periodicamente quando a API fornece tempo e duração.

## Testes

```sh
npm test
npm run test:db
npm run build
npx playwright install chromium
npm run test:e2e
```

Os testes cobrem catálogo, pesquisa, navegação, favoritos locais e estados de indisponibilidade. O teste `test:db` executa a migração e repete o seed em PostgreSQL via PGlite, compara os 258 episódios e verifica RLS com uma implementação local de `auth.uid()`. A validação no Supabase real continua necessária. O Playwright executa cenários em desktop e celular.

Para validar RLS em um ambiente local configurado:

```sh
supabase start
supabase db reset
supabase test db
```

O reset apaga o banco local. Execute somente em um ambiente local descartável. Testes de autenticação e sincronização exigem um projeto Supabase configurado.

## Deploy

Publique a pasta `dist` após `npm run build`. O arquivo `vercel.json` configura o fallback das rotas para `index.html`. Em outros hosts, configure o mesmo fallback, mantendo arquivos estáticos acessíveis. A aplicação pressupõe publicação na raiz do domínio.

A PWA é registrada apenas em produção e requer HTTPS ou localhost. O build gera um Service Worker versionado para o conteúdo local. Vídeos do YouTube dependem de conexão e não são armazenados offline. O aviso permite aplicar atualizações disponíveis.

## Estrutura

- `src/app` contém rotas e provedores.
- `src/components` contém layout, cartões, player e animações.
- `src/pages` contém as páginas.
- `src/features` contém pesquisa e adaptação de dados locais.
- `src/services` concentra as integrações.
- `src/types` define os tipos de domínio.
- `src/styles` contém os estilos e os temas.
- `supabase` contém migrações, seed e testes de segurança.
- `tests` e `e2e` contêm os testes automatizados.

Os metadados de páginas são atualizados no navegador. Indexadores que não executam JavaScript podem exigir pré-renderização futura.
