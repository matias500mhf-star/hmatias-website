# HMATIAS — consolidação editorial e técnica final (ronda QA)

Data: 28 de dezembro de 2026  
Pull request: #327  
Branch: `qa-base/hmatias-astro-20261111`  
Âmbito: apenas branch QA; sem alterações ao domínio oficial, DNS, indexação de produção ou visibilidade do repositório.

## Alterações aplicadas

### Identidade e contactos
- Corrigido o contacto alternativo da gerência para **+244 974 429 090** em `src/data/site.ts`.
- Actualizados os quatro documentos HTML legados de referência (`index.html`, `en.html`, `credibilidade.html`, `credibility.html`) para o mesmo contacto.
- Os metadados JSON-LD das páginas legadas em inglês/credibilidade usam o contacto comercial principal; o número alternativo permanece identificado como contacto alternativo na apresentação da página.
- O nome institucional da aplicação Astro foi alinhado com o registo mantido em `company-profile.json`.

### Homepage PT/EN
- O hero passa a usar `projeto-2.jpg`, fotografia real panorâmica de estrutura metálica documentada no inventário fotográfico.
- Texto de abertura encurtado para descrever actividade e público, sem slogan genérico.
- Removida a secção de método de entrega repetida com a página Sobre Nós.
- Texto de Supply condensado, mantendo as famílias e o modelo de fornecimento sob consulta.
- Mantida a apresentação das quatro áreas, dos trabalhos seleccionados, parceiros e contacto.
- Reposta a apresentação mobile de Supply após a remoção da secção repetida.

### Sobre Nós PT/EN
- Removidos blocos repetidos sobre âmbito, proposta, disponibilidade e sequência de execução.
- Mantida uma apresentação factual da empresa, base em Viana, quatro áreas de actividade, identificação empresarial e contacto.
- A data detalhada foi reduzida a **2023** na página pública até que a data exacta seja confirmada contra o documento societário; evita-se publicar duas datas divergentes.
- A página Credibilidade mantém a documentação, classificação e condições de qualificação separadas do perfil institucional.

### Facilities PT/EN
- Removidos cartões e mensagens de validação fotográfica que eram notas internas de produção.
- Mantidos apenas os registos visuais disponíveis e verificáveis.
- A grelha passou a duas colunas, sem espaço reservado a uma fotografia ainda indisponível.

### Navegação
- “Serviços” agrupa Construção, Facilities e Serviços empresariais.
- “Fornecimento” ganhou ligação directa na navegação principal.
- SOURCE AO mantém o seu acesso e submenu próprios.
- Blog permanece acessível pelo rodapé e pelas ligações editoriais, fora da primeira linha de navegação.
- Teste E2E de navegação actualizado para a nova hierarquia.

### Controlo de regressões
- Adicionado `scripts/company-profile-consistency.mjs` à sequência `npm run verify`.
- O novo controlo verifica contactos, dados de WhatsApp, fotografia principal, remoção de conteúdo genérico repetido, ausência de notas internas de imagem e estrutura principal da navegação.

## Validação pendente

1. Concluir os workflows Astro Prototype QA, Lighthouse, Site Integrity e Facilities Photo QA no commit final desta ronda.
2. Rever o preview do mesmo commit em desktop e mobile, incluindo menu, hero, secções e rodapé.
3. Confirmar a data exacta de constituição/início de actividade através do documento societário antes de voltar a publicar uma data completa.
4. Rever direitos e adequação das imagens ilustrativas do Blog; estão identificadas como ilustrativas e não como trabalhos HMATIAS.
5. Concluir a revisão do diferencial amplo do PR #327 e do histórico público do repositório.
6. Validar URLs, canonical, hreflang, consentimento e integrações antes de qualquer migração.

## Limites de publicação

- O repositório permanece público por decisão do proprietário.
- O PR #327 permanece em Draft.
- Não foi feito merge em `main`.
- Não foi alterado o domínio oficial, DNS, indexação de produção, Workers de produção ou dados D1 de produção.
- Esta ronda não autoriza por si só a publicação; é necessária aprovação dos gates e revisão final do preview.

## Ajustes complementares após a primeira consolidação

- Removido o slogan institucional genérico do rodapé; o rodapé mantém identificação legal, áreas de serviço, contactos e localização.
- O teste de regressão também verifica que o slogan não regressa ao rodapé.
- O controlo automático confirma que o ano empresarial publicado é 2023, que a denominação legal Astro corresponde a `company-profile.json` e que o número alternativo da gerência está consistente.
- O contacto alternativo foi confirmado nos dados estruturados das páginas HTML legadas; as referências antigas a +244 972 429 090 foram eliminadas.
