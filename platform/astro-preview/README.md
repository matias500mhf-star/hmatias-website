# HMATIAS — Protótipo tecnológico Astro

Este projeto é um protótipo isolado para avaliar uma arquitetura Astro para o website institucional. **Não é o publisher oficial e não altera o website em produção.**

## Objetivo desta fase

- Recriar a estrutura institucional com componentes Astro reutilizáveis.
- Preservar o azul institucional, o logótipo e as fotografias reais.
- Utilizar tipografia local: Manrope nos títulos, Inter no texto e IBM Plex Mono nos elementos técnicos.
- Preservar as proporções das fotografias; a galeria não impõe cortes para preencher cartões.
- Manter conteúdos e contactos em dados tipados.
- Gerar HTML estático com Astro e usar React apenas em ilhas de interação onde acrescenta valor real.
- Aplicar TypeScript ao frontend e aos dados partilhados.
- Usar Tailwind CSS 4 com prefixo local `hmtw:` para utilitários isolados, preservando o sistema visual institucional.
- Disponibilizar 29 rotas em Português (pt-AO) e 29 rotas em Inglês (58 páginas estáticas).
- Validar tipos, build e estrutura do artefacto em CI.
- Testar navegação em Chromium desktop e WebKit móvel com Playwright.
- Verificar acessibilidade automatizada com axe-core e recolher auditorias Lighthouse.

## Requisitos

- Node.js 26.13.0 (fixado em `.node-version` e alinhado com o runtime do preview).
- npm.

## Comandos

```bash
npm ci
npm run dev
npm run check
npm run build
npm run verify
npm run preview
```

O lockfile `package-lock.json` está versionado. As instalações repetíveis devem usar `npm ci`. O build produz `dist/`. O comando `verify` verifica o HTML, as rotas PT/EN, conteúdos essenciais, alternadores de idioma, fotografias, textos alternativos, ligações RFQ e recursos processados.

## Estrutura

- `src/layouts/`: layout e metadados comuns.
- `src/components/`: cabeçalho, serviços, galeria, contactos, HMATIAS Clean e páginas especializadas bilingues.
- `src/data/`: dados e tipos partilhados.
- `src/content/`: artigos PT e EN do Blog.
- `src/pages/`: rotas do website.
- `src/styles/`: tokens, tipografia local e estilos institucionais.
- `tests/e2e/`: testes de navegação, idioma, responsividade e acessibilidade.

## Decisão sobre React

**Stack implementada:** Astro 7.5.0 gera as páginas estáticas; React 19.3.1, através de `@astrojs/react`, fornece componentes interactivos pontuais; TypeScript 5.9.x assegura tipagem; Tailwind CSS 4.3.5 é integrado através do plugin Vite, com prefixo `hmtw:` para evitar conflitos com o CSS institucional. A checklist React `SupplyRequestChecklist.tsx` é usada nas páginas Supply em português e inglês e hidrata apenas quando fica próxima da área visível (`client:visible`). As restantes páginas continuam em Astro/HTML estático e não carregam React sem necessidade.\n\nA checklist permite assinalar localmente os dados reunidos antes de solicitar cotação: produto e referência, aplicação, dimensões, quantidade, destino e prazo. Não guarda nem transmite as marcações; encaminha para o Smart RFQ, que é preenchido e submetido separadamente pelo visitante. O Smart RFQ geral continua a preparar pedidos no navegador e a abrir o canal escolhido pelo utilizador, sem registar pedidos nem calcular cotações. O RFQ operacional multiartigo do SOURCE AO mantém-se separado e só regista pedidos quando existe API HTTPS de staging configurada. A HMATIAS Clean inclui um catálogo de 100 referências Taurus e carrinho de preparação multiartigo (máximo 20 itens), com envio manual por WhatsApp ou e-mail.

## Limites de publicação

- Esta pasta não está ligada ao publisher de produção.
- Não executar `wrangler deploy`, não alterar DNS e não associar o domínio oficial.
- O formulário principal de contacto continua no website oficial e, segundo confirmação do proprietário, já recebe pedidos por e-mail através do Resend. O preview abre o formulário oficial correspondente em português ou inglês, num novo separador; não replica credenciais nem altera o fluxo operacional.
- Business Services, agendamento e RFQ multi-produto operacional SOURCE AO continuam nos respectivos canais oficiais até existir equivalência validada em staging.
- O Smart RFQ geral e o pedido multiartigo HMATIAS Clean são fluxos de preparação local, com envio manual e sem submissão automática ao servidor.
- O preview mantém `noindex, nofollow`.
- O resultado só pode ser considerado candidato a migração após validação visual, acessibilidade, SEO, performance, versões linguísticas, redirecionamentos e integrações.

## Migração e rotas pendentes

Consultar [`MIGRATION-READINESS.md`](./MIGRATION-READINESS.md) para o inventário das páginas já migradas, funcionalidades preservadas no domínio oficial e bloqueios para publicação.

## Quality Engineering

O workflow `.github/workflows/astro-prototype-qa.yml` executa:

- Auditoria de dependências, Astro Check, build estático e verificação do artefacto.
- Testes automatizados do contrato e persistência do SOURCE AO.
- Playwright 1.65.0 em Chromium desktop e WebKit móvel.
- axe-core 4.14.0 nas rotas cobertas pelos testes.
- Lighthouse CI 0.16.0 nas rotas definidas em `lighthouserc.cjs`.

Os relatórios Playwright e Lighthouse são guardados como artefactos do GitHub Actions por 14 dias. As ferramentas de QA são instaladas apenas no ambiente CI e não entram no bundle do website.

**Estado atual — 14 de novembro de 2026:** o protótipo gera 58 páginas (29 PT-AO e 29 EN), com os 29 pares linguísticos verificados. No Astro prototype QA #905 passaram auditoria de dependências, type-check, build, `verify-build`, inventário de migração (37 URLs antigas e 30 destinos preview), auditoria de links e contrato/persistência RFQ. Playwright desktop/mobile e axe estão agora em execução; Lighthouse CI é o passo seguinte. Não declarar o QA integral aprovado até todos os gates terminarem.

O formulário principal oficial recebe pedidos por e-mail através do Resend, conforme confirmação do proprietário. O preview encaminha para os formulários oficiais PT/EN em novo separador, e o auditor permite apenas esses dois destinos exactos. Nenhum formulário, segredo, Worker ou configuração Resend do domínio publicado foi alterado. Business Services, agendamento e SOURCE AO continuam a exigir validação autónoma antes de qualquer migração. A revisão visual manual em desktop/tablet/mobile e a navegação integral por teclado continuam pendentes.

A proteção `noindex, nofollow` deve manter-se durante toda a avaliação.
