# Inventário de fotografias do Catálogo HMATIAS

**Revisão:** 26 de Dezembro de 2026  
**Âmbito:** catálogo de obras PT/EN no PR #327, branch `qa-base/hmatias-astro-20261111`.

## Princípio de proveniência

O utilizador confirmou em 26/12/2026 que as fotografias recentemente enviadas são fotografias originais da HMATIAS. O Gemini foi utilizado apenas para melhorar a luminosidade/brilho das imagens, não para criar cenas ou substituir o conteúdo fotografado.

Os nomes de ficheiro que contêm a expressão `Gemini_Generated_Image` são nomes automáticos atribuídos aos ficheiros exportados; não constituem evidência de que as fotografias sejam imagens geradas por IA. A proveniência indicada nesta secção é uma declaração do utilizador, não uma verificação independente dos metadados EXIF.

As fotografias continuam sujeitas a validação editorial: não se deve associar uma imagem a um cliente, local, data, contrato ou obra específica sem confirmação documental e autorização de divulgação.

## Estrutura pública após a revisão

O catálogo PT e EN fica reduzido a duas áreas:
1. Uma obra privada em destaque, em Luanda, com três fotografias autorizadas, sem identificação do cliente.
2. Uma galeria seleccionada com cinco registos fotográficos, organizada por especialidade.

Não se apresentam cartões de materiais/logística como obras, nem uma galeria duplicada de comparativos de baixa resolução. A ficha textual de avicultura sem fotografia validada foi retirada da apresentação pública, sem apagar o registo interno.

### Fotografias da obra privada em Luanda

| Ficheiro publicado | Origem registada | Conteúdo visível |
|---|---|---|
| `obra-privada-luanda-cofragem-armadura-fundacao.avif` | `02_cofragem_fundacao_recorte_original_sem_pessoas.jpg` | Cofragem e armaduras posicionadas num elemento de fundação |
| `obra-privada-luanda-detalhe-alvenaria.avif` | `03_detalhe_alvenaria_fundacao_recorte_original.jpg` | Pormenor de parede em blocos de betão |
| `obra-privada-luanda-alvenaria-vista-geral.avif` | `01_fachada_alvenaria_fotografia_original.jpg` | Parede em blocos com vão de acesso e frente de alvenaria |

**Dados autorizados para exibição:** Luanda, Angola; cliente privado com identidade confidencial, a pedido do cliente. Não publicar nome, morada exacta, coordenadas ou outros elementos identificativos.

### Seis fotografias mantidas na galeria

| Ficheiro | Descrição visual permitida | Limite editorial |
|---|---|---|
| `cobertura-metalica-substituicao.webp` | Chapas perfiladas novas junto a chapas existentes numa cobertura em intervenção | Não afirmar área, impermeabilidade, garantia ou conclusão |
| `pavilhoes-rurais-concluidos.webp` | Dois pavilhões alongados com cobertura metálica e laterais parcialmente abertas | A legenda descreve apenas os elementos visíveis; não inferir data, local ou estado contratual |
| `terraplanagem-preparacao-terreno.webp` | Equipamento de movimentação de terras sobre terreno natural, com material escavado/regularizado visível | Não afirmar volume, área ou conclusão da terraplanagem |
| `alvenaria-elementos-estruturais.webp` | Paredes em blocos de betão com vãos e elementos de betão aparentes | Não inferir cálculo, armaduras ocultas ou conformidade estrutural |
| `instalacoes-embutidas-construcao.webp` | Interior em construção com paredes de bloco, tubagens e caixas técnicas visíveis | Não inferir ensaios, ligações finais ou funcionamento das instalações |

## Fotografias retiradas da galeria pública

Foram retiradas do catálogo as fotografias abaixo por mostrarem trabalhadores/pessoas, apresentarem qualidade insuficiente ou não servirem a narrativa de portfólio:

| Ficheiro | Motivo |
|---|---|
| `galpao-estrutura-metalica.webp` | Trabalhador visível na imagem |
| `obra-cofragem-preparacao-fundacoes.webp` | Trabalhadores visíveis na zona de cofragem |
| `obra-alvenaria-zona-fundacao.webp` | Trabalhador visível na frente de alvenaria |
| `caixilharia-vidro-fumado.webp` | Pessoas visíveis no interior, através do vidro |
| `anexo-coberto-estrutura-metalica.webp` | Qualidade visual insuficiente para a apresentação principal |
| `portfolio-pavimento-preparacao-20220811.webp` | Resolução/qualidade insuficiente para cartão de portfólio |
| `portfolio-alvenaria-20220709.webp` | Resolução/qualidade insuficiente para cartão de portfólio |

Foram também removidas da apresentação pública as 10 imagens da secção de referências visuais cuja largura de origem no repositório era aproximadamente 400–512 px. A baixa resolução e a repetição de comparativos prejudicavam a leitura do catálogo. Os ficheiros não são apresentados como prova de obra e deixam de ser importados pelas páginas PT/EN.

A composição `Gemini_Generated_Image_17rpcq17rpcq17rp.jpeg` foi excluída da selecção por conter pessoas/trabalhadores visíveis no painel “ANTES”. Imagens duplicadas e imagens com texto/elementos sobrepostos que prejudicam a leitura também não devem ser usadas na galeria.

## Regras de publicação e qualidade

1. Não publicar fotografias onde sejam visíveis trabalhadores ou pessoas, conforme o critério definido pelo utilizador.
2. Não ampliar ficheiros pequenos para simular alta resolução. A imagem deve ter dimensão adequada ao maior tamanho de apresentação.
3. Confirmar o carregamento e a descodificação real de cada imagem nas versões PT/EN, incluindo no teste de browser.
4. Preservar a composição completa quando a fotografia for um comparativo “antes/depois”; não cortar uma das fases para ocultar conteúdo.
5. Usar texto alternativo descritivo, legendas factuais e imagens locais optimizadas, sem dependência de ligações externas frágeis.
6. As imagens mostram apenas o que é visível. Não substituem autos de medição, desenhos, ensaios ou certificados técnicos.
7. Confirmar a autorização de utilização e a associação documental das fotografias antigas antes da publicação oficial.

## Estado da revisão de 26/12/2026

- Galeria PT/EN reorganizada para cinco imagens; o registo do reservatório foi retirado da apresentação por apresentar nitidez insuficiente para o padrão visual pretendido, mantendo o ficheiro apenas no arquivo.
- Fotografias com trabalhadores e imagens de qualidade insuficiente retiradas da apresentação pública.
- Secções duplicadas de fornecimento/logística e referências visuais removidas do catálogo.
- Testes actualizados para validar cinco cartões em cada idioma, descodificação/carregamento das imagens e abertura do ficheiro original em nova janela.
- As novas fotografias originais fornecidas nesta conversa foram revistas visualmente; a integração de novos ficheiros de imagem no repositório deve ser confirmada separadamente antes de afirmar que estão publicadas.
- A revisão visual e a validação automatizada ainda dependem da aprovação dos workflows e da actualização do preview.

## Ajustes da revisão de 26/12/2026 — acesso e qualidade

- As fotografias do catálogo abrem em tamanho original através de ligação acessível, sem substituir nem reconstruir os ficheiros.
- As imagens da galeria usam cartões maiores, duas colunas em desktop e uma coluna em ecrãs estreitos; as proporções originais são preservadas, sem cortes agressivos.
- A imagem `reservatorio-compartimentado-betao.webp` deixa de integrar a galeria pública por não atingir o padrão de nitidez visual; o ficheiro não foi apagado.
- Os três ficheiros WebP de `pavilhao-industrial/` continuam em quarentena: não são imagens válidas e os JPG originais ainda não constam do branch. Não serão publicados até à reposição dos originais.
