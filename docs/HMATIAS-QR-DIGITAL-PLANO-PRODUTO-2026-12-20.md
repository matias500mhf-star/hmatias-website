# HMATIAS QR Marketing — Plano de Implementação

**Data:** 20 de Dezembro de 2026  
**Estado:** Direcção revista — ferramenta interna de marketing e divulgação da HMATIAS  
**Repositório:** `matias500mhf-star/hmatias-website`  
**Continuidade:** branch `qa-base/hmatias-astro-20261111`, PR #327

## 1. Decisão de posicionamento

O QR não é um produto autónomo, uma plataforma SaaS, nem um serviço de geração de QR Codes para vender a terceiros.

A finalidade é **aumentar a visibilidade da HMATIAS, facilitar o acesso à informação comercial e transformar materiais físicos e digitais em oportunidades de contacto**.

O QR é apenas o ponto de entrada. O valor está nas páginas institucionais e comerciais de destino, na qualidade da informação e na capacidade de medir quais os materiais de divulgação que geram visitas e contactos.

Não criar planos pagos, subscrições, registo de clientes, painel multiempresa, gestão de QR por terceiros ou infraestrutura própria de QR analytics nesta fase.

## 2. Estrutura de QR Codes

A estratégia terá dois níveis:

### A. QR institucional principal

Destino permanente:

- Página: `/qr/`
- Domínio: `https://comercialhmatiasps.com/qr/`
- Utilização: cartão de visita, assinatura de email, portfólio corporativo, propostas, apresentações institucionais, brochuras e reuniões com parceiros.
- Conteúdo: apresentação curta da HMATIAS, áreas de actividade, credenciais/portfólio, parceiros seleccionados e contactos comerciais.

### B. QR específicos por área e campanha

Cada QR aponta para uma página de destino relevante e identificável:

| QR | Destino proposto | Utilização |
|---|---|---|
| Institucional | `/qr/` | Cartões gerais, apresentações e portfólio |
| Construction & Facilities | `/qr/construction/` | Propostas, obras, manutenção, visitas e materiais de construção |
| Supply | `/qr/supply/` | Catálogos, brochuras de fornecimento e contactos de procurement |
| Business Services | `/qr/business-services/` | Materiais de apresentação dos serviços empresariais |
| SOURCE AO | `/qr/source-ao/` | Divulgação da plataforma e captação de compradores/fornecedores |
| Campanhas | `/qr/campaigns/<slug>/` | Feiras, reuniões, anúncios, brochuras ou acções comerciais específicas |

Os caminhos são propostas de implementação. Antes de os publicar, verificar as rotas canónicas existentes e evitar páginas duplicadas desnecessárias. Quando uma página de serviço já responder bem à campanha, o QR pode apontar directamente para ela com parâmetros de campanha.

## 3. Experiência do visitante

1. A pessoa lê o QR com a câmara do telemóvel.
2. Abre uma página rápida, responsiva e coerente com a identidade visual HMATIAS.
3. Identifica imediatamente a actividade ou campanha que lhe interessa.
4. Consulta informação comercial objectiva e evidência de capacidade.
5. Pode iniciar contacto por WhatsApp, email, telefone ou formulário existente.
6. A origem da visita é registada de forma agregada através de parâmetros UTM e da ferramenta de analytics já aprovada no website.

Não exigir instalação de aplicação, criação de conta ou preenchimento de formulário apenas para consultar a informação.

## 4. Regras de conteúdo e conversão

- Usar o logótipo oficial e a identidade visual HMATIAS já existente.
- Usar fotografias reais e aprovadas do portfólio; não gerar imagens artificiais para representar obras ou instalações da empresa.
- Escrever em português e inglês quando a página de destino se destinar também a parceiros internacionais.
- Apresentar uma chamada à acção clara: pedir cotação, solicitar apresentação, consultar catálogo ou contactar a equipa.
- Não prometer disponibilidade, preços, clientes, certificações ou resultados sem evidência.
- Manter contactos e dados comerciais actualizados e aprovados.
- Cada página deve carregar rapidamente em redes móveis e funcionar em ecrãs pequenos.

## 5. Medição de campanhas

Usar parâmetros UTM consistentes, por exemplo:

- `utm_source=qr`
- `utm_medium=print` ou `digital`
- `utm_campaign=corporate_profile_2027`
- `utm_content=supply_brochure`

Cada suporte físico ou campanha deve ter um valor `utm_content` próprio. Assim será possível comparar cartão de visita, catálogo Supply, portfólio, banner, feira ou apresentação.

Métricas pretendidas, sujeitas à configuração e consentimento de analytics do website:

- sessões provenientes de QR;
- páginas de destino consultadas;
- cliques em WhatsApp, email e telefone;
- submissões confirmadas de pedidos de contacto/cotação;
- desempenho comparado por campanha e suporte.

Não implementar fingerprinting, geolocalização precisa nem identificação individual dos visitantes. Não declarar uma conversão quando apenas houve clique ou abertura de página.

## 6. Produção e gestão dos códigos

- Gerar os QR Codes com uma biblioteca fiável e mantida ou ferramenta de geração já aprovada; não desenvolver um gerador SaaS próprio.
- Exportar ficheiros SVG para impressão profissional e PNG para partilha digital.
- Testar cada QR em Android e iOS, em tamanhos e condições de impressão realistas.
- Usar URLs HTTPS curtos, permanentes e sob domínio HMATIAS.
- Preferir destinos estáveis no domínio da empresa; se o conteúdo mudar, actualizar a página de destino sem alterar o QR impresso.
- Manter um inventário simples: identificador, destino, campanha, suporte, data de criação, responsável e estado.
- Criar códigos distintos quando for necessário medir suportes diferentes; não criar códigos redundantes sem finalidade de campanha.

## 7. Primeira entrega — escopo reduzido

1. Página central `/qr/` com apresentação da HMATIAS e ligações às áreas de negócio.
2. Páginas de campanha específicas apenas onde acrescentem valor face às páginas existentes.
3. QR institucional em SVG e PNG.
4. QR por área prioritária: Supply e Construction & Facilities; restantes áreas entram quando houver material comercial aprovado.
5. Convenção UTM documentada e compatível com a configuração de analytics já existente.
6. Materiais de divulgação base: cartão digital, rodapé de proposta, assinatura de email e brochura/portfólio.
7. Testes de links, idiomas, responsividade, acessibilidade, leitura dos códigos e eventos de conversão.

## 8. Critérios de aceitação

- O QR institucional abre a página oficial da HMATIAS em HTTPS.
- Cada QR específico abre a página ou secção correspondente, sem encaminhar para uma área errada.
- Os QR continuam válidos mesmo após alterações de conteúdo nas páginas.
- SVG e PNG são legíveis em impressão e em ecrãs móveis.
- Os links de contacto funcionam e os formulários mantêm os controlos de segurança existentes.
- Os parâmetros de campanha não quebram canonical, idioma ou navegação.
- Analytics respeita a configuração de consentimento do website.
- As páginas passam os testes de build, links, PT/EN, acessibilidade e QA visual do PR.
- O preview é validado antes de qualquer publicação.

## 9. Fora do âmbito

Não desenvolver nesta iniciativa:

- SaaS de geração de QR para clientes externos;
- subscrições, pagamentos ou planos Starter/Business/Enterprise;
- registo de utilizadores, autenticação ou painel multiempresa;
- QR para gestão de património de terceiros;
- armazenamento ou validação de documentos;
- tracking individual, fingerprinting ou geolocalização precisa;
- aplicação móvel própria;
- backend ou base de dados dedicados apenas a contar scans.

## 10. Regras de execução no PR #327

- Trabalhar exclusivamente na branch existente `qa-base/hmatias-astro-20261111`, PR #327.
- Não criar branch paralela.
- Preservar o website, SOURCE AO, formulários e fluxos comerciais já existentes.
- Reutilizar o layout Astro, componentes, rotas, analytics e sistema de consentimento existentes após auditoria.
- Não introduzir dependências ou serviços externos sem necessidade comprovada.
- Não fazer merge, deploy de produção, alteração DNS, migração ou activação de indexação nesta fase.
- Não usar endpoints de produção para testes.
- Manter o PR em Draft até build, preview e QA aplicável estarem aprovados.

## 11. Próxima tarefa técnica

Auditar as páginas actuais de Home, Supply, Construction/Facilities, Business Services e SOURCE AO; identificar quais podem ser destinos directos e quais precisam de uma landing page curta. Em seguida, implementar a página central `/qr/`, criar os primeiros activos QR com URLs finais verificadas e adicionar os parâmetros de campanha sem duplicar conteúdo nem alterar a arquitectura comercial da HMATIAS.
