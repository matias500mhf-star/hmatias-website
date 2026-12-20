# HMATIAS QR Digital — Plano de Produto e Implementação

**Data:** 20 de Dezembro de 2026  
**Estado:** Especificação inicial — não publicado  
**Marca:** HMATIAS QR Digital  
**Modelo:** SaaS + serviços empresariais  
**Mercado inicial:** Angola | **Idiomas:** Português e Inglês

## 1. Objectivo

Criar uma plataforma web responsiva para gerar, gerir e medir códigos QR dinâmicos e estáticos, oferecendo páginas digitais úteis para empresas, produtos, documentos e activos. O produto será uma solução comercial da HMATIAS, com capacidade futura de subscrição multiempresa.

A primeira entrega deve provar o fluxo completo de criação, leitura, edição do destino e métricas básicas antes de adicionar integrações empresariais.

## 2. Posicionamento e módulos

1. **QR Business:** cartões de visita digitais, perfis de empresa, contactos, WhatsApp, email, telefone e links.
2. **QR Commerce:** catálogos, páginas de produto, fichas técnicas e pedidos de cotação.
3. **QR Documents:** páginas de validação de documentos e certificados através de identificadores aleatórios e estado de validade. Não alojar documentos sensíveis no QR.
4. **QR Smart Assets:** identificação de equipamentos, ficha do activo e histórico autorizado de manutenção.
5. **QR Marketing:** campanhas, origem/canal, digitalizações agregadas e conversões com consentimento quando aplicável.

## 3. MVP — primeira versão comercial

### Incluído
- Autenticação e área de gestão.
- Criação de QR estático para URL.
- Criação de QR dinâmico com URL curta controlada pela plataforma.
- Edição, pausa e desactivação de destinos dinâmicos.
- Personalização visual com cores, moldura, texto e logótipo, preservando contraste e zona de silêncio.
- Exportação PNG e SVG; PDF numa etapa seguinte.
- Página de destino simples para cartão digital e perfil empresarial.
- Registo de eventos de digitalização e painel com totais por período e campanha.
- Interface PT/EN, responsiva e acessível.
- Estados claros: rascunho, activo, pausado e desactivado.

### Fora do MVP
- Pagamentos e facturação automática.
- Aplicação móvel nativa.
- Rastreamento individual de pessoas ou localização precisa.
- Armazenamento de documentos de identidade ou dados de saúde.
- Integrações profundas com CRM, SOURCE AO ou sistemas de terceiros.
- Promessas de autenticidade legal sem processo de emissão e validação definido.

## 4. Experiência principal

1. O utilizador cria uma conta e uma organização.
2. Escolhe o tipo de QR e introduz o destino ou conteúdo permitido.
3. A plataforma valida o destino e cria um identificador aleatório não sequencial.
4. O utilizador personaliza e descarrega o QR.
5. A leitura abre uma rota segura da plataforma e redirecciona ou apresenta a página associada.
6. O painel apresenta métricas agregadas e estado do código.
7. O proprietário pode actualizar o destino, pausar ou revogar o código dinâmico sem reimprimir o QR.

Os QR estáticos não podem ser editados depois de emitidos; esta diferença deve ser explicada antes da exportação.

## 5. Arquitectura proposta

- **Frontend:** Astro + React + TypeScript + Tailwind CSS, alinhado com o padrão visual premium do PR #327.
- **Aplicação:** área pública de leitura e área autenticada de gestão.
- **Backend:** API isolada, com validação de entrada, autorização por organização e registo de auditoria.
- **Persistência:** base de dados relacional com migrações versionadas.
- **Ficheiros:** armazenamento de objectos para logótipos e exportações, com validação de tipo e tamanho.
- **QR:** geração no servidor ou cliente com biblioteca mantida, testes de leitura e exportação vectorial.
- **Analytics:** eventos minimizados, agregados e com retenção limitada.
- **Deploy:** ambiente de preview/staging separado de produção. Nenhum endpoint de produção deve ser usado em testes.

A escolha final de fornecedor de base de dados, storage e alojamento depende da auditoria às capacidades e segredos disponíveis no ambiente de staging. Não criar recursos nem assumir credenciais existentes.

## 6. Modelo de dados inicial

- `users`: identidade e estado da conta.
- `organizations`: organização/cliente e plano.
- `organization_members`: associação e papel do utilizador.
- `qr_codes`: proprietário, tipo, slug aleatório, destino/conteúdo, estado, estilo e datas.
- `qr_events`: código, timestamp, campanha e metadados técnicos minimizados.
- `digital_profiles`: dados públicos explicitamente publicados pelo proprietário.
- `audit_logs`: acções administrativas relevantes.

Todas as entidades de cliente devem ter `organization_id`; cada consulta e mutação deve verificar a pertença à organização no servidor.

## 7. Segurança, privacidade e confiança

- Identificadores não sequenciais, imprevisíveis e sem dados pessoais embutidos.
- Sessões seguras com cookies HttpOnly, Secure e SameSite; protecção CSRF quando aplicável.
- Autorização no servidor e isolamento multi-tenant em todas as operações.
- Validação de URLs e bloqueio de esquemas perigosos, destinos internos e redireccionamentos abertos.
- Rate limiting, protecção anti-abuso e registo de auditoria.
- Nunca colocar palavras-passe, tokens, dados pessoais ou informação confidencial no QR.
- Recolher apenas métricas necessárias; evitar fingerprinting e geolocalização precisa.
- Definir retenção, eliminação e exportação de dados antes do lançamento comercial.
- Documentos verificáveis devem expor apenas estado e metadados mínimos; o documento original permanece num repositório controlado.
- Segredos apenas em variáveis protegidas do ambiente, nunca no repositório.

## 8. Planos comerciais — hipótese para validação

Preços indicativos para pesquisa comercial, não preços finais:

| Plano | Preço mensal indicativo | Perfil |
|---|---:|---|
| Starter | 5.000 Kz | Profissional ou microempresa |
| Business | 15.000 Kz | PME com vários códigos |
| Professional | 35.000 Kz | Equipa e campanhas |
| Enterprise | Sob orçamento | Integrações, activos e suporte |

Serviços de configuração, desenho de cartões, digitalização de catálogos e integração podem ser orçamentados separadamente. Antes de activar subscrições, validar procura, custos operacionais, impostos, meios de pagamento e suporte.

## 9. Critérios de aceitação do MVP

- Um utilizador autenticado cria e descarrega um QR estático e um dinâmico.
- Um QR dinâmico activo abre o destino configurado.
- Alterar o destino actualiza o comportamento sem alterar a imagem QR.
- Pausar ou revogar impede o redireccionamento e apresenta uma mensagem segura.
- Um utilizador não consegue consultar, editar ou eliminar recursos de outra organização.
- URLs inválidos, esquemas perigosos e destinos internos são rejeitados.
- Os eventos são contabilizados sem armazenar dados pessoais desnecessários.
- Exportações PNG/SVG são legíveis em tamanhos usuais e testadas em dispositivos móveis.
- PT/EN, acessibilidade, responsividade e testes automatizados aprovados.
- Preview validado manualmente; staging testado com dados sintéticos; produção permanece intocada até aprovação explícita.

## 10. Fases de execução

### Fase 0 — descoberta e desenho
Auditar a estrutura Astro existente, padrões de autenticação, API, dados, componentes e deploy. Produzir mapa de rotas, modelo de dados e protótipo funcional.

### Fase 1 — QR Core
Criar, listar, editar, pausar e revogar QR dinâmicos; gerar QR estáticos; exportar PNG/SVG; implementar redireccionamento seguro e testes.

### Fase 2 — QR Business
Perfis empresariais e cartões digitais com guardar contacto, telefone, email, WhatsApp, website e partilha.

### Fase 3 — QR Marketing
Campanhas, parâmetros de origem, métricas agregadas, relatórios e exportação.

### Fase 4 — QR Enterprise
Documentos verificáveis, activos e manutenção, permissões avançadas e integrações aprovadas.

## 11. Regras de execução no repositório HMATIAS

- Repositório: `matias500mhf-star/hmatias-website`.
- Continuidade: branch existente `qa-base/hmatias-astro-20261111`, PR #327.
- Não criar branch paralela nem interromper a QA em curso.
- Não fazer merge, deploy de produção, alteração DNS ou migrações de produção.
- Não reutilizar o endpoint Cloud Run de produção como staging.
- Integrar o QR Digital de forma isolada, sem alterar formulários ou fluxos SOURCE AO existentes.
- Antes de implementar, confirmar a estrutura Astro real e os contratos de staging disponíveis.
- Cada fase deve ter testes, preview verificável e evidência de QA antes de avançar para a seguinte.

## 12. Primeira entrega técnica

A primeira entrega de código deve conter o módulo QR Core isolado, uma interface de gestão inicial, uma página pública de leitura e testes para criação, redireccionamento, alteração, revogação, autorização e validação de URL. Não apresentar o produto como operacional até os testes e o preview do HEAD correspondente estarem concluídos.
