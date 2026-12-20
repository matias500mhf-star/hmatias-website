# SOURCE AO — Plano de consolidação PR #2 / PR #327

Data: 2026-12-20
Estado: integração funcional em PR #327; staging e aceitação end-to-end continuam por validar.

## Decisão de arquitetura

- PR #327 continua a ser a base de integração HMATIAS e a referência de execução Cloudflare Workers + D1.
- SOURCE AO mantém-se como produto/aplicação própria, ligado comercialmente ao ecossistema HMATIAS.
- PR #2 é uma fonte de funcionalidades e padrões de segurança. Não deve ser fundido integralmente nem ter o servidor Express/Node copiado para o Worker.
- Qualquer funcionalidade portada deve usar o contrato de API e os modelos de dados efetivamente suportados pelo backend de PR #327.

## O que a análise encontrou no PR #2

Interface e fluxos existentes:
- `SourceAoLiveSuite.tsx`: pesquisa, criação e gestão de RFQs, gestão de formulários do website, oportunidades, parceiros/POs, painel executivo e ligação de inspeção ao PR #327.
- `PortalPreviewView.tsx`: portal de cliente bilingue, pesquisa, pedido comercial, submissão de RFQ, acompanhamento de RFQ/PO, aprovação de proposta, candidatura de parceiros e recibos PDF.
- `ConsoleLoginGate.tsx`: entrada separada para a consola interna.
- `ContractView.tsx`: contrato OpenAPI, SDK e verificações de integração.

Backend e segurança existentes:
- `server.ts`: servidor Express/Node, rotas HTTP e eventos SSE.
- `src/server/sourceAoEngine.ts`: motor de pesquisa e sourcing, normalização de RFQs, estados, cronologia e propostas.
- `src/server/security.ts`: hashing de palavra-passe com scrypt, tokens aleatórios, hash de sessão, comparação em tempo constante e validação de origem.
- `src/server/sessionStore.ts`: sessões em memória para desenvolvimento e Upstash Redis REST persistente; em produção recusa arrancar sem Redis configurado.
- O PR #2 inclui autenticação por sessão, RBAC, Turnstile e políticas default-deny, mas a implementação está ligada ao runtime Node.

## Matriz de integração

| Capacidade do PR #2 | Base correspondente no PR #327 | Decisão |
|---|---|---|
| Portal público bilingue | Páginas SOURCE AO e componentes Astro | Reaproveitar fluxos e UX; manter implementação compatível com Astro |
| RFQ multiartigo e acompanhamento | Sourcing API, D1 e formulário RFQ | Comparar payloads e estados; preservar o contrato do PR #327 |
| Consola interna e gestão de RFQs | Operations Hub e desks internos | Reaproveitar organização funcional; não duplicar painel |
| Pesquisa e inteligência de fornecedores | Smart Search, public search e supplier discovery | Integrar apenas capacidades em falta, com proveniência e estados claros |
| Propostas e cálculo comercial | Commercial Case, Proposal Pack e Fulfilment | Mapear campos e regras; nunca importar preços ou margens de demonstração |
| Purchase Orders e tracking | Purchase Orders e compliance migrations | Alinhar ciclo de vida e tokens; validar ponta a ponta |
| Parceiros e candidaturas | Partner Network / Partner Applications | Reutilizar o fluxo existente e evitar registos duplicados |
| PDF e recibos | Exportadores PDF do PR #2 | Avaliar dependências e portar apenas se compatível com o frontend final |
| Autenticação e RBAC | Security, tokens e desks protegidos no PR #327 | Portar princípios e requisitos; reimplementar no modelo Cloudflare/D1 |
| Sessões Upstash / Express | Workers + D1 | Não copiar. Definir sessão persistente compatível com Workers antes de ativar consola |

## Riscos encontrados que exigem tratamento

1. O PR #2 é uma aplicação React/Vite + Express/Node; não é um conjunto de componentes isolados pronto para entrar no Worker.
2. O motor do PR #2 declara compatibilidade com a API Workers, mas isso deve ser demonstrado com testes de contrato, não presumido.
3. O motor inclui dados de demonstração e valores pré-preenchidos nos componentes. Esses dados não podem aparecer como pedidos, clientes, fornecedores ou métricas reais.
4. O armazenamento de sessão do PR #2 depende de Upstash em produção. Não se deve substituir silenciosamente D1/Workers por Redis nem criar custos/serviços sem decisão explícita.
5. As funcionalidades de RFQ, proposta e PO já existem em ambos os lados em alguma medida. A integração tem de evitar duas fontes de verdade.

## Sequência de implementação

### Fase 1 — Contratos e equivalência
- Inventariar endpoints, payloads, estados e permissões do PR #327.
- Comparar com os pedidos feitos pelo portal e pela consola do PR #2.
- Produzir testes de contrato para RFQ, tracking, proposta, PO, parceiros e pesquisa.
- Marcar cada capacidade como: já coberta, incompleta, incompatível ou ausente.

### Fase 2 — Segurança
- Definir matriz de papéis e permissões por operação.
- Confirmar autenticação, sessão persistente, expiração, revogação, CSRF/CORS, rate limits e auditoria no runtime Workers.
- Garantir que endpoints administrativos falham por defeito sem sessão e permissão válidas.
- Garantir que dados de contacto e evidências privadas nunca são expostos em pesquisa pública ou logs.

### Fase 3 — Experiência operacional
- Consolidar um único portal público e uma única consola interna.
- Unificar estados e cronologia de RFQ.
- Ligar propostas, custos, margens e PO à mesma referência comercial.
- Manter PT/EN e estados explícitos para informação por confirmar.

### Fase 4 — Validação em staging
- Executar migrações e testes isolados em staging.
- Testar RFQ real de ponta a ponta com dados de teste: cliente → RFQ → triagem → fornecedor → proposta → aprovação → PO → entrega → fecho.
- Testar permissões por papel, tentativas sem sessão, duplicação, expiração e eliminação de dados.
- Fazer revisão desktop/mobile e só então preparar recomendação de merge.

## Integração funcional executada neste ciclo

- O acompanhamento privado SOURCE AO apresenta uma proposta bilingue quando a equipa HMATIAS a marca como enviada ou revista.
- A API Workers usa o token privado do RFQ e expõe apenas preço de venda, artigos e condições; não revela fornecedor, custos, margens ou notas internas.
- O cliente pode aceitar ou recusar dentro da validade; a decisão é idempotente e não pode ser invertida pelo link.
- A aceitação marca o pedido como adjudicado. A Ordem de Compra continua a ser emitida pela equipa HMATIAS no fluxo administrativo.
- O servidor Express/Upstash e as sessões Redis do PR #2 não foram copiados.

## Critérios de conclusão

- Uma única fonte de verdade para RFQs, fornecedores, propostas e POs.
- Nenhum dado demonstrativo exposto como dado real.
- Portal público separado da consola privada.
- Cada ação administrativa protegida por autenticação e autorização no servidor.
- Testes de contrato e de ponta a ponta aprovados em staging.
- Sem deploy de produção ou merge final enquanto os bloqueios de segurança, privacidade e publicação do PR #327 não estiverem resolvidos.
