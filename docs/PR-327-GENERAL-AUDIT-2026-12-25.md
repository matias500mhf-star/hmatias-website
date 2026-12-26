# PR #327 — Auditoria geral HMATIAS

Data: 25 de dezembro de 2026  
Branch: `qa-base/hmatias-astro-20261111`  
HEAD antes deste segundo lote: `8f8587baee6c8396c00adc3ffab64de3718d4676`

## Âmbito

Website Astro PT/EN, páginas de Supply e Architectural Solutions, navegação, formulários, analytics, SEO, acessibilidade, desempenho, compatibilidade de URLs, SOURCE AO, segurança do repositório e empacotamento do artefacto público.

## Correções realizadas

- Normalização da grafia PT-AO nas páginas Supply e Architectural Solutions e nos metadados Schema.org.
- Classificação de todas as subrotas `/supply/*` e `/en/supply/*` como área Supply no analytics.
- Instrumentação dos CTAs RFQ, pedidos de amostras e ligações para fichas XIAO HENG, com etiquetas fixas e sem transmitir valores de formulários ou dados pessoais.
- Inclusão das páginas Architectural Solutions e Contacto PT/EN nas recolhas Lighthouse desktop e mobile.
- Preservação dos 17 cartões de produto XIAO HENG, com ligações às fichas originais e RFQ contextual.
- Remoção dos hotlinks de fotografias do fabricante enquanto não existir autorização escrita para utilização comercial. Os espaços mantêm proporção e acessibilidade, com indicação explícita da pendência.
- Exclusão de ficheiros de transporte `*.b64.part-*` do empacotamento público e verificação de que nenhum é incluído.
- Atualização do E2E e da auditoria editorial para evitar regressões.

## Evidência de QA do HEAD anterior (antes destas alterações)

- TypeScript e compilação Astro: passaram.
- Grupo de verificação automatizada: 33 testes passaram, 0 falharam.
- Inventário editorial do blog e verificação de assets: passaram.
- `npm audit --audit-level=high`: zero vulnerabilidades.
- Astro prototype QA e Lighthouse pararam na auditoria editorial por sete ocorrências de grafia antiga em Supply/Architectural Solutions, antes da execução de Playwright, axe e Lighthouse.

A validade das alterações deste lote depende da conclusão dos workflows iniciados no novo HEAD.

## Bloqueios de release ainda abertos

1. **Visibilidade do repositório:** o repositório está público. O workflow de release exige repositório privado devido a contactos antigos no histórico. Não publicar antes de resolver a visibilidade ou limpar/rever o histórico e confirmar que não há dados sensíveis.
2. **Dimensão do PR:** comparação com `main` reportou 1.899 commits à frente e 0 atrás; a lista do PR identificou 424 ficheiros alterados. É necessária revisão de escopo/histórico antes de merge.
3. **Staging operacional:** o preflight read-only passou, mas o deploy/ensaio operacional de staging, piloto sintético, ensaio de rollback e ensaio SNCP continuam por executar. A passagem read-only não comprova migração nem fluxo operacional.
4. **Fotografias XIAO HENG:** falta autorização escrita para utilização comercial das fotografias, logótipo e outros materiais visuais. A página mantém os 17 produtos e as fichas externas, mas não publica imagens não autorizadas.
5. **Preview:** apenas o preview gerado pelo mesmo commit pode ser usado para aprovação. Previews de commits anteriores não constituem validação do HEAD atual.
6. **Render preview:** `render.yaml` continua configurado para a branch antiga `feat/hmatias-platform-modernization-20261111`. A configuração deve ser reconciliada com o branch QA antes de tratar o serviço Render como preview oficial deste PR.

## Limites respeitados

Este trabalho não alterou DNS, indexação pública, Workers de produção, D1 de produção, dados privados, segredos ou visibilidade do repositório. Não foi feito merge nem deploy de produção.
