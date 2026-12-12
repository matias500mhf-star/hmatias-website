# HMATIAS — Auditoria de visibilidade e plano de execução comercial
**Data:** 2 de dezembro de 2026  
**Âmbito:** PR #316 — `feat/hmatias-platform-modernization-20261111`  
**Objectivo:** equilibrar descoberta orgânica e por IA com geração e acompanhamento de oportunidades comerciais.  
**Estado:** auditoria documental e técnica inicial; plano registado para execução faseada. Não autoriza merge, indexação do preview, alteração DNS, migração, publicação ou activação de integrações de produção.

## 1. Resumo executivo

O PR #316 contém uma base sólida para a futura presença digital da HMATIAS: páginas bilingues, quatro áreas de serviço, catálogo de obras, Supply, Smart RFQ/SOURCE AO, conteúdos editoriais, metadados, canonical, hreflang, dados estruturados e instrumentação analítica condicionada por consentimento.

A prioridade não é acrescentar mais páginas ou funcionalidades decorativas. É garantir que:
1. as páginas certas são encontradas para pesquisas comerciais reais;
2. a informação institucional e comercial é consistente, verificável e legível por motores de pesquisa e assistentes de IA;
3. cada página importante conduz a uma acção comercial adequada;
4. os contactos, pedidos, leads confirmados e vendas podem ser distinguidos na medição;
5. a migração preserva o histórico de URLs e não expõe áreas operacionais.

**Conclusão:** manter o PR #316 isolado e em Draft. Executar primeiro as correcções de descoberta/crawl e a auditoria de conversão, concluir QA e só depois submeter uma proposta de release para aprovação.

## 2. Evidência e limites da auditoria

### 2.1 Search Console — website oficial anterior à migração

O documento `docs/SEARCH-CONSOLE-MIGRATION-MAP-2026-11-15.md` regista dados do domínio oficial publicado, entre 21 de Agosto e 13 de Novembro de 2026. Estes dados não medem o preview Astro.

| Indicador histórico | Resultado |
|---|---:|
| Cliques | 59 |
| Impressões | 406 |
| CTR calculada | 14,53% |
| Cliques em mobile | 35 |
| Cliques em desktop | 24 |

A exportação de páginas não reconcilia com o total diário/dispositivos; não usar a soma das linhas de páginas como total global.

Páginas com oportunidades identificadas na exportação histórica:
- `/construcao.html`: 82 impressões, 3 cliques, CTR 3,66%, posição média 7,87.
- `/credibilidade.html`: 63 impressões, 2 cliques, CTR 3,17%, posição média 4,86.
- `/facilities.html`: 47 impressões, 2 cliques, CTR 4,26%, posição média 6,57.
- `/supply.html`: 40 impressões, zero cliques, posição média 6,97.
- `/source-ao/index.html`: 22 impressões, zero cliques, posição média 17,91; existe conflito histórico de canonical com `/source-ao/`.

Consultas da amostra histórica incluem `hmatias` (3 cliques, posição 1), `civil condition assessment angola` (14 impressões sem cliques), `empresas em viana` (8 impressões sem cliques) e `encontrar fornecedores angola` (1 impressão sem cliques). A amostra não é um inventário completo de keywords.

O mesmo documento regista 69 impressões no relatório de funcionalidades generativas, sem cliques ou consultas apresentados. Isto não demonstra tráfego referido por IA nem recomendações comerciais.

### 2.2 Google Analytics — relatório fornecido em 2 de Dezembro

O screenshot do período 25 de Novembro–1 de Dezembro, comparado com 18–24 de Novembro, mostra:
- 15 sessões, aumento de 5 (+50%) face ao período anterior;
- `vercel.com / referral`: 13 sessões;
- `chatgpt.com / ai-assistant`: 1 sessão, variação de -9 (-90%);
- `direct / (none)`: 1 sessão.

A amostra é pequena. As 13 sessões de Vercel devem ser investigadas como possível tráfego de preview/testes e não tratadas como procura comercial. A sessão atribuída ao ChatGPT confirma uma visita referida, não prova posição, recomendação ou lead. Não inferir conversões a partir destas sessões.

O checklist `docs/GA4-MEASUREMENT-AND-MIGRATION-CHECKLIST-2026-11-26.md` documenta a instrumentação Astro, os eventos propostos e a necessidade de verificar o GTM real e evitar page_view duplicado. A activação continua bloqueada até essa verificação.

### 2.3 Ferramentas e limitações desta recolha

- A consulta ao GSC Wizard foi recusada por subscrição expirada/inactiva; não foi possível actualizar cliques, impressões, CTR, posições, indexação ou dados GA4 ligados.
- As consultas avançadas do Ahrefs devolveram `Insufficient plan`; não há base nesta recolha para publicar rankings actuais, Domain Rating competitivo ou share of voice de IA.
- O Domain Rating gratuito devolveu 0,0 para o domínio HMATIAS e para os domínios de comparação consultados. Este indicador isolado não é uma medição de visibilidade nem prova ausência de autoridade.
- As pesquisas públicas e os concorrentes mencionados numa conversa anterior são pistas de pesquisa, não um benchmark quantitativo validado.

**Regra de reporting:** separar sempre dados históricos do website oficial, dados do preview, métricas estimadas de ferramentas externas e dados reais de conversão.

## 3. Auditoria do código e conteúdo no PR #316

### 3.1 Descoberta, robots e sitemap — P0

**Encontrado:**
- `BaseLayout.astro` gera title, description, canonical, Open Graph, Twitter cards, alternates PT-AO/EN e JSON-LD.
- O preview recebe `noindex, nofollow`.
- O ficheiro `robots.txt` da branch inclui regras específicas para OAI-SearchBot e exclusões das rotas operacionais SOURCE AO.
- `llms.txt` descreve a identidade, as quatro áreas de serviço, limites comerciais, SOURCE AO, Smart RFQ e KARTA com regras de integridade factual.
- `generate-seo-files.mjs` gera os ficheiros finais do build e, em preview, bloqueia crawling e remove sitemap.

**Estado verificado nesta revisão:** o script `generate-seo-files.mjs` já gera uma política de produção alinhada com o `robots.txt` da branch: permite OAI-SearchBot nas páginas públicas, mantém GPTBot bloqueado e replica as exclusões das rotas administrativas e operacionais SOURCE AO. Em preview, mantém `Disallow: /` e remove o sitemap. Portanto, a alegação anterior de que o script substituía a política por regras genéricas estava desactualizada e foi corrigida nesta documentação. **Trabalho ainda necessário:** criar/executar testes de regressão que comparem a política gerada com a política aprovada nos dois modos, validar o sitemap com o build real e confirmar que nenhuma rota operacional aparece como URL indexável. Não alterar a decisão actual de GPTBot sem aprovação específica.

**Critérios de aceitação:**
- teste automatizado compara a política de robots gerada em preview e produção;
- preview continua bloqueado e sem sitemap;
- produção permite crawling das páginas públicas;
- caminhos administrativos, operacionais, backend, review e pedidos privados continuam excluídos;
- OAI-SearchBot tem regra explícita e não perde as exclusões;
- sitemap contém apenas URLs canónicas, públicas e indexáveis;
- a política final é validada contra o ficheiro de robots aprovado no repositório.

### 3.2 Canonical, hreflang e migração de URLs — P0

O mapa de migração contém candidatos de correspondência, não redirects aprovados. Existem URLs antigas com exposição e situações que exigem equivalência funcional antes de qualquer 301, em particular:
- `/servicos-administrativos.html` e o destino Business Services com âncora de contacto;
- `/source-ao/index.html` versus `/source-ao/`;
- páginas Clean que incluem referências de catálogo e RFQ multiartigo;
- KARTA, Estaleiro Integrado e páginas especializadas de coberturas/remodelação;
- duas versões históricas do catálogo de obras.

**Execução:** obter snapshot actualizado de GSC e backlinks URL a URL; validar HTTP, canonical declarado/escolhido, conteúdo, formulários, âncoras e idioma; aprovar equivalência; só então preparar redirects 301 individuais sem cadeias nem fallback genérico para a homepage.

**Critérios de aceitação:** inventário completo de URLs antigas e novas; pares PT/EN recíprocos; canonical único; nenhum destino com conteúdo/funcionalidade inferior; redirects testados em staging; rollback documentado.

### 3.3 Conteúdo comercial e páginas de serviço — P1

A homepage Astro apresenta as quatro áreas de negócio e um destaque Supply. As quatro áreas estão alinhadas com a estrutura oficial:
1. Construção e Infraestrutura;
2. Facilities e Manutenção;
3. Supply e Procurement;
4. Business Services.

**Trabalho necessário:**
- rever cada página PT/EN com intenção de pesquisa e CTA próprios;
- colocar no início de cada página: serviço, cliente-alvo, âmbito, informação necessária para pedir proposta e canal de contacto;
- transformar as oportunidades históricas de baixa CTR em briefs de melhoria de title/description, começando por Construção, Credibilidade, Facilities e Supply;
- distinguir trabalho executado, projecto em estudo, catálogo de referência, imagem ilustrativa e actividade de parceiro;
- não acrescentar certificações, clientes, projectos, stock, preços, prazos, capacidade ou parcerias sem prova aprovada.

### 3.4 Supply, catálogo e RFQ — P1

A homepage e a página Supply devem ser orientadas à decisão de compra, sem sugerir stock próprio ou disponibilidade garantida. A matriz competitiva existente identifica que o catálogo geral Supply ainda precisa de funcionar como vitrine pesquisável por categoria e especificação.

**Trabalho necessário:**
- estruturar categorias e referências publicáveis com imagem de produto correspondente, especificação e aplicação;
- usar apenas fotografias reais/autorizadas ou imagens de produto fornecidas pelo fabricante/fornecedor com direitos de uso;
- separar claramente catálogo público, sourcing sob consulta e catálogo Clean;
- encaminhar cada CTA para o percurso RFQ correcto;
- não expor preços, stock, fornecedores privados, contactos, margens ou notas internas;
- testar o fluxo de pedido com dados sintéticos e confirmar a diferença entre briefing, pedido registado, proposta e venda.

### 3.5 Prova de execução e confiança — P1

A matriz competitiva identifica 12 registos fotográficos no catálogo de obras, mas ainda falta transformar os casos elegíveis em estudos de caso verificáveis.

**Trabalho necessário:**
- para cada obra publicável, registar período, localização autorizada, âmbito, papel da HMATIAS, evidência disponível e resultado confirmado;
- omitir campos desconhecidos; não completar lacunas com texto genérico;
- distinguir recursos próprios de recursos mobilizados por parceiros;
- organizar a documentação pública no Trust Centre sem expor documentos pessoais, dados fiscais reservados ou informação comercial confidencial.

### 3.6 Medição de visibilidade e vendas — P0/P1

A implementação de `analytics.ts` no PR é condicionada por domínio de produção, flag explícita e consentimento Cookiebot. O GTM é o único carregador previsto no Astro.

**Eventos a validar:**
- visualização de serviço;
- clique de serviço;
- contacto por telefone, email ou WhatsApp;
- clique em CTA de cotação;
- tentativa de submissão;
- lead confirmado apenas após confirmação real do servidor;
- abertura/download de catálogo;
- referência de assistente IA por fornecedor allowlisted;
- visualização de superfície pública SOURCE AO.

**Bloqueios:**
- inspeccionar o container GTM real e confirmar se GA4/page_view já está configurado;
- definir um único proprietário de page_view;
- verificar Cookiebot em consentimento aceite, recusado e retirado;
- validar os eventos no GTM Preview e GA4 DebugView/Realtime;
- confirmar ausência de PII, valores de formulários, conteúdo RFQ, termos de pesquisa e URLs privadas;
- manter `PUBLIC_ANALYTICS_ENABLED` desligado até à validação.

**Painel mínimo:** origem/meio, landing page, idioma, serviço, contactos por canal, RFQ, leads confirmados, downloads de catálogos e conversão sessão→lead confirmado. Mostrar volume e taxa com denominadores explícitos; não equiparar cliques a leads.

### 3.8 Instrumentação dos percursos comerciais — P1 (execução iniciada em 02/12)

Foram adicionados atributos de medição aos CTAs comerciais das páginas:
- Construção: WhatsApp e e-mail, identificados como serviço `construction`;
- Facilities: WhatsApp e e-mail, identificados como `facilities`;
- Business Services: formulário oficial, WhatsApp, e-mail e marcação, identificados como `business_services`;
- Supply: Smart RFQ, WhatsApp, abertura dos dois catálogos PDF e submissão da pesquisa de catálogo.

A pesquisa Supply envia apenas o identificador fixo do formulário (`supply_catalogue_search`); não envia o texto pesquisado. Os cliques de CTA usam valores fixos de serviço e método. A submissão do formulário continua a ser distinguida de um lead confirmado; nenhum clique é contado como venda ou lead confirmado.

Foram acrescentados testes estáticos para exigir os atributos de medição nas quatro páginas e verificar que a pesquisa/catálogos mantêm os hooks sem recolher valores dos campos. A instrumentação continua sujeita ao consentimento Cookiebot e à activação explícita em produção. Ainda falta validar o container GTM real, a ausência de duplicação de eventos e os dados no GA4 DebugView antes de ligar analytics no domínio oficial.

### 3.7 Descoberta por IA — P1

A base técnica já inclui `llms.txt`, OAI-SearchBot no robots de origem e conteúdo institucional estruturado. Isto melhora a legibilidade e a possibilidade de descoberta, mas não garante inclusão ou recomendação por modelos.

**Trabalho necessário:**
- manter identidade, contactos, quatro serviços e limites comerciais consistentes em todas as fontes oficiais;
- criar páginas/FAQ que respondam a perguntas de compradores em Angola, com factos e processos concretos;
- garantir que páginas de serviço, estudos de caso autorizados e catálogos públicos são rastreáveis e têm ligações internas;
- procurar menções e citações em ChatGPT, Gemini, Perplexity e Copilot com prompts repetíveis;
- registar prompt, país, data, modelo, resposta, URL citada e se a HMATIAS foi recomendada;
- não tratar uma sessão de referral como prova de ranking ou share of voice.

## 4. Plano de execução por fases

### Fase 0 — Protecção de descoberta e release (P0)
1. Corrigir a geração do robots.txt em produção e criar testes de regressão.
2. Verificar que sitemap e canonicals são gerados apenas no build de produção aprovado.
3. Rever JSON-LD, pares hreflang e metadados de todas as rotas publicáveis.
4. Manter preview noindex/nofollow e sem analytics.
5. Confirmar que nenhuma rota operacional ou informação interna é publicada.

**Saída:** política de crawl e inventário SEO tecnicamente seguros.

### Fase 1 — Intenção de pesquisa e conteúdo comercial (P1)
1. Criar mapa de keywords por serviço e intenção: informacional, comercial, transaccional e local.
2. Reescrever titles/descriptions das páginas com exposição histórica e CTR baixa.
3. Melhorar páginas Construção, Facilities, Supply, Business Services e Credibilidade.
4. Completar paridade editorial PT-AO/EN.
5. Criar FAQ comerciais específicas, sem conteúdo genérico.

**Saída:** páginas que respondem a pesquisas reais e encaminham para uma acção clara.

### Fase 2 — Conversão e prova (P1)
1. Estruturar categorias e referências Supply com activos visuais correctos.
2. Seleccionar estudos de caso com evidência autorizada.
3. Harmonizar CTAs e destinos dos formulários sem alterar Resend/produção.
4. Testar RFQ, notificações e estados com pedidos sintéticos.
5. Definir processo comercial de triagem, responsável, prazo de resposta e estado no HubSpot.

**Saída:** percurso rastreável de visita a pedido comercial, sem alegações falsas.

### Fase 3 — Medição e IA (P1/P2)
1. Inspeccionar GTM/GA4 e fechar consentimento e page_view.
2. Testar eventos e conversões confirmadas.
3. Configurar dashboard de aquisição e conversão.
4. Criar conjunto fixo de prompts de pesquisa comercial para Angola e repetir mensalmente.
5. Monitorizar referrals IA e citações com ferramentas disponíveis; documentar limitações de amostra.

**Saída:** baseline de visibilidade e vendas, com medição reproduzível.

### Fase 4 — QA, migração e aprovação (P0)
1. Reexecutar type-check, build, verify, testes Playwright desktop/mobile, axe e Lighthouse.
2. Recuperar um preview autorizado e fazer revisão visual manual no commit exacto.
3. Validar formulários, contactos, idiomas, catálogos e RFQ.
4. Fechar mapa URL a URL, canonical, hreflang, sitemap e redirects.
5. Preparar plano de cutover e rollback.
6. Apresentar diff, evidência QA e checklist para aprovação expressa.

**Saída:** release candidate pronto para decisão. Nenhum merge ou deploy é automático.

## 5. Ordem de prioridade e critérios globais

| Prioridade | Entrega | Critério de conclusão |
|---|---|---|
| P0 | Robots/crawl seguro | Testes confirmam acesso público e bloqueio operacional |
| P0 | Preservação URL/canonical | Mapa completo, equivalência validada e redirects aprovados |
| P0 | QA de release | Build, verify, Playwright, axe, Lighthouse e revisão visual do commit exacto |
| P1 | Páginas de serviço e snippets | PT/EN completos, intenção clara, CTA e factos verificados |
| P1 | Supply e RFQ | Catálogo legível, imagens correctas, fluxo testado e privacidade preservada |
| P1 | Medição comercial | GTM/GA4 sem duplicação, consentimento correcto e leads confirmados |
| P1 | Prova e confiança | Casos e credenciais publicados apenas com evidência |
| P2 | Conteúdo de autoridade e IA | FAQ útil, prompts repetíveis e medição de menções/citações |

## 6. Indicadores de acompanhamento

Usar metas como objectivos operacionais, não como previsões garantidas:
- crescimento de impressões e cliques não-branded em pesquisas comerciais;
- melhoria de CTR nas páginas com exposição e baixa taxa de clique;
- aumento de sessões orgânicas qualificadas e de referrals IA identificáveis;
- pedidos comerciais válidos por área de serviço;
- taxa de lead confirmado por origem e landing page;
- propostas emitidas e vendas associadas, registadas no processo comercial.

A primeira meta é estabelecer um baseline actualizado. Não declarar metas numéricas de ranking ou leads antes de termos dados actuais, capacidade de resposta comercial e histórico de conversão.

## 7. Dependências externas e decisões em falta

- Acesso activo ao Google Search Console/GA4 para extrair o estado actualizado do domínio oficial.
- Acesso de leitura ao GTM para verificar o container `GTM-MXT9VM65` e a configuração de page_view.
- Preview funcional autorizado para revisão visual no último commit; os registos de 26/11 indicam limites de deployment no Vercel e esgotamento de pipeline minutes no Render.
- Aprovação dos conteúdos de capacidade, estudos de caso, fotografias e documentos comerciais.
- Decisão explícita sobre a política final de GPTBot e outros crawlers de IA, alinhada com o trabalho SEO separado.
- Aprovação expressa antes de activar indexação, analytics de produção, redirects, merge, DNS ou publicação.

## 8. Decisão registada

- O âmbito cobre todas as áreas HMATIAS e a plataforma SOURCE AO enquanto canal de procurement.
- A prioridade é equilibrar visibilidade e vendas.
- O trabalho fica associado ao PR #316 e à branch `feat/hmatias-platform-modernization-20261111`.
- A política de robots de origem e a política gerada para produção já estão alinhadas no código inspeccionado; a próxima tarefa técnica é acrescentar e executar testes de regressão para robots, sitemap e rotas operacionais.
- O website oficial, formulários Resend, DNS, GTM, GA4, Worker e D1 de produção permanecem inalterados até validação e aprovação explícitas.
