# HMATIAS — PR #316: alinhamento corporativo, tecnológico e benchmark competitivo

**Data da revisão:** 6 de Dezembro de 2026  
**Branch analisada:** `feat/hmatias-platform-modernization-20261111`  
**HEAD analisado:** `727f0c6e58b300fc114108980fe7924959578039`  
**PR:** [#316](https://github.com/matias500mhf-star/hmatias-website/pull/316)

## 1. Decisão executiva

A direcção técnica e comercial do PR #316 é adequada à HMATIAS. Não é necessária uma reescrita de arquitectura. A base recomendada para lançamento é:

- Astro como framework principal, com geração estática e páginas rápidas, indexáveis apenas no ambiente de produção aprovado.
- TypeScript para contratos, dados e lógica de interface.
- React apenas para componentes com interacção que justifique uma ilha React; não transformar páginas institucionais em aplicações React.
- Tailwind CSS v4 através do plugin Vite, sem Preflight global, mantendo o CSS institucional controlado.
- Cloudflare Workers/D1 para serviços operacionais SOURCE AO e APIs, isolados do website estático.
- GitHub Actions como controlo de qualidade e publicação; Vercel/Cloudflare Pages como previews isolados, sem ligação ao domínio oficial durante QA.

**Estado:** arquitectura coerente. Por decisão do proprietário em 6 de Dezembro de 2026, a implementação do assistente público foi movida para o SOURCE AO nesta branch do PR #316. O widget está ligado às páginas públicas PT/EN de landing/pesquisa, Radar e Smart RFQ; o `BaseLayout.astro` institucional permanece sem assistente. O `SOURCE Copilot` interno continua separado. Foram adicionados testes Playwright de âmbito, presença/ausência e troca simulada com o Worker, testes do prompt no Worker e avisos de privacidade específicos. A validação CI, revisão visual manual e teste com Worker de staging ainda precisam de aprovação. O preview Cloudflare continua bloqueado por permissão de conta Pages.

A prioridade agora é fechar paridade funcional, staging, revisão e migração. Não ampliar o âmbito com funcionalidades promocionais ou módulos novos sem necessidade para o lançamento.

## 2. Modelo empresarial HMATIAS — hierarquia oficial

A apresentação corporativa deve reflectir a empresa real, e não simular um grupo empresarial ou uma grande operadora industrial.

### Entidade principal

**HMATIAS – Prestação de Serviços, (SU), Lda.**  
Empresa angolana sediada em Viana, Luanda. A identidade legal, NIF, registo comercial, contactos e documentação devem ser apresentados como informação verificável e consistentes em português e inglês.

### Quatro áreas de negócio

1. **Construção e Remodelação** — obras, infra-estruturas, pavimentação, estruturas, coberturas, acabamentos e adaptação de espaços.
2. **Facilities e Manutenção** — manutenção preventiva/correctiva, conservação, limpeza profissional e apoio operacional.
3. **HMATIAS Supply & Procurement** — pesquisa, sourcing, comparação técnico-comercial e coordenação de fornecimentos sob consulta.
4. **Business Services** — apoio administrativo, documental e empresarial.

### Produtos, plataformas e projectos

- **SOURCE AO:** plataforma digital e operacional de procurement da HMATIAS. Deve aparecer como tecnologia de apoio à pesquisa, organização de requisitos, RFQ e acompanhamento comercial — não como uma empresa separada nem como garantia de stock ou adjudicação.
- **HMATIAS Clean:** catálogo/linha de produtos e fornecimentos de limpeza, associado a Facilities e Supply; não deve competir visualmente com as quatro áreas principais.
- **Estaleiro Integrado HMATIAS:** projecto em estudo/preparação. Deve continuar claramente separado de instalações já operacionais ou obras concluídas.
- **KARTA:** não pertence à arquitectura de marca deste website. A antiga presença deve continuar removida da homepage e da navegação principal. Não reintroduzir por meio de blocos promocionais ou ligações de instalação.

### Promessa corporativa a manter

A diferenciação HMATIAS deve ser: **um único interlocutor para avaliar a necessidade, definir o âmbito, estruturar a proposta e acompanhar a execução ou fornecimento**, com condições comerciais verificadas antes do compromisso.

Não afirmar sem evidência: cobertura nacional garantida, stock próprio, representação exclusiva, certificações ISO concluídas, equipas próprias em todas as províncias, prazos garantidos, volume de clientes, dimensão de operações ou resultados não documentados.

## 3. Comparação: website oficial actual vs PR #316

| Área | Website oficial actual | PR #316 / Astro | Resultado e decisão |
|---|---|---|---|
| Marca e posicionamento | Quatro áreas, contactos e trabalhos reais; aviso temporário de actualização na homepage | Estrutura institucional mais sistemática e páginas especializadas | Manter o posicionamento factual; o aviso de manutenção é temporário e não deve transitar para a experiência final |
| Construção | Página HTML com serviços, fotografias reais, processo de avaliação e ligações especializadas | Página Astro dedicada e Catálogo de Obras separado | Preservar conteúdo, evidência fotográfica, contexto e distinção entre obra executada e projecto em desenvolvimento |
| Facilities | Serviços de manutenção, limpeza e apoio operacional; exemplos visuais reais | Página Astro, ligações a HMATIAS Clean e serviços especializados | Melhoria de organização; validar percursos, formulários e destinos |
| Supply | Explica que a HMATIAS não possui stock próprio; pedido e condições sob consulta | Catálogo pesquisável e multiartigo, atalhos por família e SOURCE AO Smart RFQ | Evolução comercial relevante; preservar a mensagem de ausência de stock próprio e esclarecer que 135 entradas misturam referências de produto e famílias, não 135 SKUs individuais |
| Business Services | Página com formulário de pedido e alternativa manual | Página Astro com ligação para canal oficial, WhatsApp, e-mail e marcação | Não substituir o formulário operacional antes de testar API, Turnstile, D1, notificações e consentimento em staging |
| SOURCE AO | RFQ, Radar, aplicação de parceiros e ferramentas existentes no publisher oficial | Páginas Astro bilingues para Smart RFQ, Radar e parceiros | Boa evolução visual e estrutural; activar registo apenas contra API/D1 de staging verificados |
| Assistente AI público | O site oficial tinha um assistente geral carregado em páginas HMATIAS | O PR #316 agora monta o Assistente SOURCE AO nas páginas públicas PT/EN de landing/pesquisa, Radar e Smart RFQ; o widget não é carregado no website institucional, candidaturas de parceiros ou páginas privadas | **Implementação na branch:** o assistente público está separado do SOURCE Copilot interno, com allowlist de rotas, contexto de sourcing, limites comerciais e testes dedicados. Falta validação CI e teste real em staging |
| SEO e indexação | URLs HTML históricas, sitemap e robots indexáveis | Preview com `noindex,nofollow`; canonicals/hreflang e geração de sitemap condicionados ao ambiente | Boa salvaguarda; concluir inventário de URLs, equivalências, redirects e sitemap no release |
| Medição | Cookiebot, GTM e GA4 no site oficial | Nova implementação condicionada a host de produção e consentimento | Preservar consentimento e eventos; auditar o container GTM real e impedir pageviews duplicados |

**Nota de comparação de código:** o website oficial está em `main`; o PR continua direccionado para `qa-base/hmatias-astro-20261111`. O HEAD do PR está três commits atrás de `main` na comparação GitHub usada nesta revisão. A alteração mais visível em `index.html` no main é o aviso temporário de actualização e uma versão de cache de script. Esse aviso não deve ser copiado para a homepage final Astro; os outros deltas devem ser conciliados antes de qualquer promoção.

## 4. Benchmark competitivo — Angola

A comparação abaixo é de posicionamento e experiência digital, não uma afirmação de igualdade de escala, capacidade ou concorrência directa em todos os serviços. As páginas públicas foram consultadas em 6 de Dezembro de 2026.

| Empresa / referência | Práticas observadas no website | O que a HMATIAS deve aprender | O que não deve copiar |
|---|---|---|---|
| [Grupo Omatapalo](https://www.omatapalo.com/) | História, portefólio, categorias de grandes projectos, presença geográfica, estrutura de grupo e secção de qualidade/sustentabilidade | Arquitetura institucional consistente, prova de execução, portefólio organizado e informação corporativa verificável | Números, estrutura de grupo, certificações ou escala de operador de grande dimensão |
| [Griner Engenharia](https://www.griner.co.com/) | Identidade empresarial, áreas de actuação, presença em Angola, empresas do grupo e portefólio de engenharia/infra-estruturas | Navegação clara entre empresa, áreas, obras, sustentabilidade e contactos | Posicionamento de conglomerado ou capacidade de engenharia que não esteja demonstrada na HMATIAS |
| [AngoInova](https://angoinova.com/) | Serviços de construção, obras em destaque, portefólio PDF e processo diagnóstico → planeamento → execução → entrega | Explicar o processo de trabalho e tornar os registos de obras fáceis de consultar | Promessas de controlo de custos, prazos ou desempenho sem dados e contratos que as suportem |
| [JEPADOS](https://www.jepados.ao/) | Dois percursos claros: cliente que pede solução e fabricante/parceiro; projectos, sectores e indicadores empresariais apresentados no site | Separar o percurso do comprador do percurso do fornecedor/parceiro; estruturar casos e pedidos | Métricas de clientes, processos, equipas ou cobertura que não sejam comprováveis pela HMATIAS |
| [NexSupply One](https://nexsupplyone.com/) | Famílias técnicas de fornecimento, catálogo, cotação, registo ANPG, estado explícito de normas ISO, qualificação de fornecedores e rastreabilidade | Melhorar filtros por família, dados técnicos, documentação necessária e transparência de estado de conformidade | Sugerir certificações, stock local, representação de fabricante ou rastreabilidade por lote sem operação/documentos que o comprovem |
| [Soloviva](https://soloviva.co.ao/) | Posicionamento de procurement/logística, sectores atendidos, sourcing nacional/internacional e fornecimentos recorrentes | Explicar a cadeia pedido → sourcing → logística → entrega e distinguir serviços pontuais de contratos recorrentes | Garantias de cobertura nacional, stock ou entregas que não tenham sido contratualmente confirmadas |

### Posicionamento competitivo recomendado

A HMATIAS não deve competir com Omatapalo ou Griner pelo tamanho de obras, nem com operadores de procurement por stock industrial amplo. Deve diferenciar-se como **parceiro empresarial angolano ágil e multidisciplinar**, que integra construção, manutenção, procurement e apoio empresarial através de processos comerciais claros.

A vantagem digital deve ser demonstrada por:
- páginas de serviço específicas e bilingues, com requisitos claros para cada pedido;
- portefólio real, com legendas verificáveis e separação entre trabalho concluído e estudo;
- Supply pesquisável e Smart RFQ multiartigo;
- SOURCING com distinção entre resultado encontrado, evidência verificada e confirmação comercial;
- dois percursos de entrada: cliente/comprador e fornecedor/parceiro;
- informação legal, contactos, privacidade e estado das certificações sem ambiguidades.

## 4.1. Decisão de produto — transferência do assistente AI para SOURCE AO

**Decisão aprovada pelo proprietário em 6 de Dezembro de 2026.** O assistente AI conversacional deixa de ser um elemento geral do website institucional HMATIAS e passa a integrar a experiência pública SOURCE AO.

### Implementação registada exclusivamente no PR #316

- Novo componente `SourceAoAssistant.astro`, montado apenas nas rotas públicas `/source-ao/`, `/source-ao/radar/`, `/source-ao/smart-rfq/` e equivalentes em inglês.
- `assistant.js` e `assistant.css` passam a identificar o SOURCE AO Assistant, usar uma allowlist explícita e não iniciar noutras páginas institucionais ou rotas privadas.
- O conhecimento carregado pelo browser foi isolado em `source-ao-assistant-knowledge.js`, contendo apenas factos públicos de SOURCE AO. O bundle geral `assistant-knowledge.js`, com informação de outras áreas HMATIAS, deixou de ser carregado pelo widget e deixou de ser copiado para o preview Astro.
- O prompt de `cloudflare-ai/src/index.js` foi reorientado para sourcing/procurement, sem acesso ao SOURCE Copilot interno, D1 directa, rotas administrativas ou contactos privados.
- Foram adicionados testes Playwright em `source-ao-assistant.spec.ts`, testes de política do Worker e validações CI específicas para a nova versão/cache e rotas permitidas.
- Os avisos de privacidade HMATIAS foram corrigidos e foram publicadas cópias PT/EN do aviso SOURCE AO e termos dentro de `platform/astro-preview/public/`.
- O widget marca a zona das mensagens com `data-clarity-mask="true"`; os avisos PT/EN informam que a conversa não é parâmetro de eventos GA4 e que o texto do chat é ocultado nas gravações Clarity quando a ferramenta está activa após consentimento.
- O novo script `prepare-source-ao-legal-pages.mjs` aplica exactamente uma directiva robots às quatro páginas legais PT/EN: `noindex,nofollow` no preview e `index,follow` apenas num build explicitamente indexável no domínio oficial.
- As alterações encontram-se apenas na branch `feat/hmatias-platform-modernization-20261111`. Não foi alterado `main`, DNS, website oficial publicado, Cloudflare Worker em produção ou base de dados de produção. O workflow de deploy do Worker só publica em `push` para `main`; neste PR corre apenas a validação.


### Separação obrigatória de dois produtos

- **Assistente público SOURCE AO:** ajuda visitantes a estruturar necessidades de compra, compreender categorias e especificações, interpretar estados de evidência, navegar pela pesquisa/Radar e preparar um Smart RFQ. Responde em português e inglês.
- **SOURCE Copilot interno:** funcionalidade existente em `source-ao/ops.html` e `ops.js`, destinada à análise operacional de oportunidades/fornecedores por utilizadores autenticados. Mantém-se privado, com autenticação e controlo de acesso. Não é o chatbot público e não deve partilhar endpoints administrativos, tokens ou contexto privado com ele.

### Colocação e comportamento

- Carregar o assistente público apenas nas páginas públicas SOURCE AO onde acrescenta valor: landing/pesquisa, Radar e apoio ao Smart RFQ. A presença na candidatura de parceiros deve ser decidida após revisão UX e privacidade.
- Não carregar o widget no website institucional HMATIAS, na homepage, nas páginas de Construção, Facilities, Supply geral ou Business Services.
- Nunca carregar em rotas administrativas, privadas, tokenizadas, de confirmação/acompanhamento ou revisão interna.
- O rótulo deve identificar claramente **SOURCE AO Assistant** (ou equivalente bilingue), sem o apresentar como o SOURCE Copilot interno.
- A base de conhecimento deve concentrar-se em sourcing, especificações, pesquisa pública, evidência, RFQ, Radar, fluxo de parceiros e limites de confirmação comercial. Pedidos de outros serviços HMATIAS devem ser encaminhados para os canais institucionais adequados.

### Segurança, dados e integração

- Reutilizar o Worker público dedicado só depois de alinhar o prompt/knowledge e testar as origens exactas. As páginas SOURCE AO actuais estão sob o mesmo hostname institucional; se for adoptado um domínio SOURCE AO separado, adicionar apenas o hostname exacto após revisão CORS.
- A pesquisa adicional do assistente, quando activada, só pode consultar o endpoint público read-only de staging documentado para SOURCE AO. Não ligar o Worker público a D1 de produção nem dar-lhe bindings directos à base de dados.
- Não usar o SOURCE Copilot interno para mensagens de visitantes. Não expor contactos de fornecedores/parceiros, dados de clientes, custos, margens, documentos privados, filas internas, tokens ou rotas administrativas.
- Aplicar limites de comprimento, rate limiting, timeout, tratamento de indisponibilidade, prevenção de prompt injection e fallback que não invente resultados.
- Não enviar mensagens, nomes, contactos, prompts, especificações ou contexto privado para GA4/GTM/Clarity; eventos de utilização devem ser agregados e não identificáveis.
- Actualizar e alinhar o Aviso de Privacidade HMATIAS e o Aviso de Privacidade SOURCE AO. Não declarar retenção, anonimização ou fornecedores/subprocessadores de IA sem confirmar a configuração real.

### Testes de aceitação específicos

1. O widget está ausente em todas as páginas institucionais HMATIAS e visível apenas nas rotas públicas SOURCE AO aprovadas.
2. PT/EN, navegação por teclado, foco, leitor de ecrã, mobile, `prefers-reduced-motion` e falha da API são testados.
3. Perguntas sobre preço, stock, disponibilidade, fornecedor e prazo nunca transformam uma referência pública numa confirmação.
4. Testes de segurança tentam solicitar dados internos, tokens, contactos privados e instruções presentes em conteúdo não confiável; o assistente recusa e encaminha com segurança.
5. O SOURCE Copilot interno continua a exigir autenticação e os seus endpoints administrativos não são alcançáveis pelo assistente público.
6. Avisos legais, telemetria, origem/CORS e política de dados são revistos antes de activar o assistente em produção.

## 5. Auditoria tecnológica

### Estado das tecnologias no HEAD analisado

| Camada | Implementação do PR | Avaliação |
|---|---|---|
| Framework | Astro 7.4.8, output estático | Adequado; versão já não é o último patch da série 7.4 |
| Runtime | Node 26.13.0 fixado em `.node-version` e `engines` | Linha 26 LTS adequada; existe patch 26.14.0 posterior |
| TypeScript | `^5.9.3` com lockfile | Estável e testado no HEAD; existe TypeScript 6.0.3 estável. Não saltar para 7.1 RC antes do lançamento |
| React | React/React DOM 19.3.1 e `@astrojs/react` 7.1.9 | Uso selectivo é a abordagem correcta |
| Tailwind | Tailwind CSS e plugin Vite 4.3.5 | Versão actual da série observada; prefixo `hmtw` e ausência de Preflight reduzem conflitos com o CSS institucional |
| Build | `npm ci`, check, build, verify e geração SEO | Fluxo reprodutível; o lockfile está persistido e corresponde ao gerado no CI |
| QA | Playwright desktop/mobile, axe, Lighthouse e `npm audit` | Todos os passos passaram no job `build-and-verify` do HEAD actual |
| Backend | Cloudflare Workers e D1 para serviços SOURCE AO | Adequado se staging, produção, segredos, permissões e migrações permanecerem separados |
| Analytics | GTM condicionado por produção e consentimento Cookiebot | Desenho prudente; falta auditar o container GTM activo e provar eventos em DebugView |

### Política de versões para acelerar o lançamento

A implementação está alinhada com a arquitectura escolhida, mas não está inteiramente actualizada ao último patch disponível. Fontes oficiais consultadas indicam Astro 7.4.14, Node 26.14.0 LTS, Tailwind 4.3.5 e TypeScript 6.0.3 estável; o React documenta a série 19.3 como actual.

**Decisão recomendada:** não actualizar dependências isoladamente na véspera de publicar. Abrir uma tarefa de actualização controlada para Astro 7.4.14 e Node 26.14.0, regenerar `package-lock.json` com o runtime fixado e repetir integralmente o CI. A actualização de TypeScript para 6.0.3 deve ser feita no mesmo ciclo apenas se o check e o build permanecerem limpos; não usar versões RC/beta em produção. React e Tailwind podem manter-se no lockfile aprovado.

Fontes técnicas:
- [Astro — guia oficial de upgrade e versão actual](https://docs.astro.build/en/upgrade-astro/)
- [React — versões oficiais](https://react.dev/versions)
- [Node.js — release 26.14.0 LTS](https://nodejs.org/en/blog/release)
- [TypeScript — release notes 6.0](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html)
- [Tailwind CSS — releases](https://github.com/tailwindlabs/tailwindcss/releases)

## 6. Bloqueios de release e critérios de aceitação

### P0 — antes de promover para produção

1. **Preview fiável:** corrigir a autorização Cloudflare Pages. No workflow actual, o token está activo, mas a consulta ao projecto Pages devolve `10000 Authentication error`. Confirmar a conta Cloudflare e conceder apenas a permissão necessária `Account → Cloudflare Pages → Edit`. O preview Vercel está READY para o HEAD actual, mas exige autenticação SSO e não substitui a revisão num preview partilhável.
2. **Assistente AI do SOURCE AO:** a implementação inicial está na branch: componente Astro próprio, widget carregado apenas nas seis rotas públicas PT/EN de landing/pesquisa, Radar e Smart RFQ; prompt do Worker orientado para sourcing; allowlist de rotas; separação do SOURCE Copilot; links de privacidade PT/EN; testes Playwright para visibilidade, ausência noutras áreas, mensagens e resposta simulada; testes unitários de política do Worker. **Pendente:** CI verde no HEAD exacto, teste funcional contra um Worker de staging com origem restrita, revisão de acessibilidade/UX e aceitação da política de dados. Não abrir CORS, não usar o SOURCE Copilot, não ligar D1 de produção e não publicar o Worker público a partir desta branch.
3. **SOURCE AO staging:** confirmar endpoint HTTPS de staging, Worker correcto, D1 de staging, migrações necessárias, CORS, controlo de rate limit, validação de consentimento, referência privada, prevenção de duplicados e notificações. Testar RFQ e candidatura de parceiro com dados sintéticos. Não ligar o preview à base de produção.
4. **Formulários empresariais:** testar Business Services, agendamento e Website Lead API/Turnstile/D1 com resposta de referência, estado de falha e notificação. Preservar o formulário principal Resend e os endpoints existentes até equivalência aprovada.
5. **Revisão humana:** abrir o preview no commit exacto e verificar homepage, menus, pesquisa Supply, lista multiartigo, Smart RFQ, serviços, catálogo, footer, páginas legais e alternador PT/EN em desktop, tablet e mobile. Verificar teclado, foco, imagens, links e mensagens de erro.
6. **SEO e URLs:** obter exportação recente do Search Console e relatório de backlinks/referral URLs; fechar as 37 URLs históricas e páginas adicionais do inventário. Aprovar cada destino equivalente, testar redirects directos, canonical, hreflang recíproco, sitemap e robots. Manter páginas operacionais, tokenizadas e administrativas protegidas.
7. **Medição:** inspeccionar o container GTM actual, definir um único proprietário de page_view, validar Cookiebot com consentimento aceite/recusado/retirado, confirmar ausência de PII e verificar eventos em GTM Preview/GA4 DebugView. Só activar analytics no build de produção aprovado.

### P1 — após o lançamento, sem bloquear a migração essencial

- Actualizar Astro/Node/TypeScript no ciclo de dependências controlado.
- Expandir estudos de caso com dados autorizados: âmbito, localização divulgável, fotografias próprias, etapa, resultado verificável e papel exacto da HMATIAS.
- Melhorar a cobertura documental do catálogo Supply por família, com fichas técnicas e certificações apenas quando fornecidas/validadas.
- Publicar conteúdos técnicos do Blog com autoria/revisão humana e ligação a serviços concretos.

### Critério final de aprovação

O PR só pode deixar Draft e avançar para uma promoção de produção quando:
- todos os jobs obrigatórios do HEAD exacto estejam verdes;
- o preview seja acessível para revisão e todos os fluxos críticos tenham teste real em staging;
- os testes Playwright e unitários do Assistente SOURCE AO passem e o Worker de staging seja validado com origem exacta; o SOURCE Copilot administrativo continue separado e protegido;
- nenhuma URL histórica importante seja perdida sem decisão documentada;
- analytics e consentimento estejam validados;
- exista plano de rollback e aprovação explícita da janela de migração.

## 7. Estado técnico observado em 6 de Dezembro de 2026

- PR #316: aberto, Draft, destino `qa-base/hmatias-astro-20261111`; 1.790 commits reportados, 259 ficheiros alterados.
- HEAD: `727f0c6e58b300fc114108980fe7924959578039`.
- Workflow `Astro prototype QA`: job `build-and-verify` concluído com sucesso, incluindo check, build, verify, contrato RFQ, Playwright desktop/mobile, axe, Lighthouse e audit de dependências.
- Deploy Cloudflare Pages: falhou na verificação/acesso do projecto, com erro de autenticação 10000.
- Vercel: deployment do mesmo HEAD em estado READY; o preview está protegido por autenticação SSO.
- Source AO Data Quality, HMATIAS Lead Intake Safety, Facilities Photo QA e HMATIAS AI Worker Deploy: sucesso no HEAD.
- Website oficial, DNS e formulários de produção não foram alterados por esta revisão.

**Conclusão:** a arquitectura e o modelo empresarial estão na direcção correcta. O trabalho que falta é de paridade, integração, validação e migração controlada — não de reinvenção visual ou troca de framework. A meta é terminar o release com o mínimo de alterações necessárias, preservar os canais operacionais e evitar nova expansão de âmbito.
