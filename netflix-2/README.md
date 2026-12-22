# NETFLIX 2% — nova aplicação

Fundação da reconstrução em React, TypeScript e Vite. O projeto original permanece na pasta pai.

## Executar

Instale Node.js compatível com a versão do Vite instalada e execute:

```sh
npm ci
npm run dev
```

Para verificar tipos e gerar a versão de produção, execute `npm run build`. Use `npm run preview` para conferir o resultado localmente.

## Supabase

Copie `.env.example` para `.env` e preencha a URL e a chave pública do projeto. Nunca utilize uma chave secreta ou service_role em variáveis VITE. O cliente é opcional nesta fase. Autenticação, migrações e políticas RLS serão implementadas nas fases seguintes.

## Estrutura

- `src/app` reúne a aplicação, rotas e provedores.
- `src/components` contém componentes reutilizáveis.
- `src/pages` contém páginas.
- `src/services` isola integrações.
- `src/styles` contém os estilos globais.

As rotas futuras exibem uma indicação de página pendente. Configure o servidor de produção para retornar `index.html` nas rotas da aplicação. A introdução GSAP está preparada como componente e ainda não é exibida automaticamente.

