# PR #327 — Auditoria fotográfica e selecção do portfólio HMATIAS

Última revisão: 15 de Dezembro de 2026  
Branch: `qa-base/hmatias-astro-20261111`

## 1. Selecção para a homepage

A homepage foi reduzida a quatro imagens no total: uma fotografia principal e três cartões. A fotografia principal não se repete na galeria. A nova fotografia principal é um original fornecido pela HMATIAS, convertido para WebP sem recorte ou alteração de conteúdo.

| Posição | Ficheiro de origem | Conteúdo | Utilização |
|---|---|---|---|
| Imagem principal | `images/catalogue/pavilhao-industrial/pavilhao-industrial-vista-geral-20220903.webp` (original: `20220903_104432.jpg`) | Vista geral do pavilhão com cobertura metálica vermelha e alvenaria de apoio | Hero PT/EN |
| Cartão 01 | `images/catalogue/terraplanagem-preparacao-terreno.webp` | Movimentação e preparação de terreno | Homepage |
| Cartão 02 | `images/catalogue/cobertura-metalica-substituicao.webp` | Intervenção em cobertura metálica | Homepage |
| Cartão 03 | `projeto-01.jpg` | Alvenaria e execução de vãos | Homepage |

Critérios: variedade de especialidades, boa leitura em ecrã, proporção coerente, fotografia de origem disponível no repositório e legenda curta que não prometa resultados não documentados. A galeria usa três cartões para evitar repetição e manter a homepage focada.

## 2. Fotografias reais adicionais recebidas

O utilizador confirmou que todas as fotografias enviadas são registos reais de trabalhos HMATIAS. Algumas foram tratadas pelo Gemini e receberam nomes automáticos `Gemini_Generated_Image_*`; esse nome identifica o ficheiro de saída e **não significa que a fotografia seja artificial**.

| Ficheiro recebido | Conteúdo visível | Utilização recomendada | Observações de proveniência |
|---|---|---|---|
| `20220903_104432.jpg` | Vista geral do pavilhão, cobertura metálica, alvenaria e estaleiro | Imagem principal do projecto no catálogo | Nome original preservado. A versão `Gemini_Generated_Image_gpdsqqgpdsqqgpds.jpeg` apresenta a mesma vista; usar o original como mestre. |
| `20220903_105354.jpg` | Interior/frente do pavilhão, cobertura e estrutura metálica | Catálogo — estrutura e cobertura | Nome original preservado. |
| `20220702_112022.jpg` | Cofragem e trabalho de fundação com trabalhadores | Catálogo — fundações | Nome original preservado. |
| `20220811_101050.jpg` | Interior coberto, preparação do piso e áreas de trabalho | Catálogo — preparação interior | Nome original preservado. Não descrever como pavimento concluído. |
| `Gemini_Generated_Image_qmznelqmznelqmzn.jpeg` | Descarga e espalhamento de betão no interior do pavilhão | Catálogo — betonagem em execução | Fotografia real confirmada pelo utilizador. O nome do ficheiro original anterior ao Gemini não foi recuperado; manter este nome como fonte. |
| `20240926_133047.jpg` | Edifício industrial vermelho com agregados no primeiro plano | Catálogo — projecto/instalação a identificar | Nome original preservado. Manter separado do conjunto de Setembro de 2022 até confirmar a relação entre projectos. |
| `Gemini_Generated_Image_ygs3sfygs3sfygs3.jpeg` | Interior da fábrica de ração e materiais/equipamentos | Catálogo — instalações industriais | Fotografia real confirmada pelo utilizador. O ficheiro contém texto sobreposto; preferir a fotografia limpa, caso exista. |
| `Gemini_Generated_Image_7iibfh7iibfh7iib.jpeg` | Muro/fecho em alvenaria e zona de acesso | Catálogo — alvenaria | Manter o nome Gemini no manifesto até se recuperar o nome anterior. |

### Correspondências de ficheiros

- `Gemini_Generated_Image_gpdsqqgpdsqqgpds.jpeg` corresponde visualmente à vista geral `20220903_104432.jpg`. O ficheiro com nome original deve ser usado como mestre, evitando duplicar a mesma fotografia na galeria.
- `Gemini_Generated_Image_yl5pxmyl5pxmyl5p (4).jpeg` inclui a fotografia da fase de fundações numa composição de catálogo. É uma composição/página, não um substituto do ficheiro original isolado `20220702_112022.jpg`.
- Nos restantes ficheiros sem correspondência inequívoca, conservar o nome exacto do upload. Não inventar datas, nomes de câmara ou identificadores originais.

O manifesto estruturado `PHOTO-ORIGINAL-NAME-MAP.json` acompanha esta auditoria.

## 3. Organização proposta para o catálogo

A ficha do pavilhão deve agrupar as fotografias da mesma obra, por ordem de execução:

1. Vista geral do pavilhão — `20220903_104432.jpg`.
2. Fundação e cofragem — `20220702_112022.jpg`.
3. Estrutura e cobertura — `20220903_105354.jpg`.
4. Preparação da área interior — `20220811_101050.jpg`.
5. Betonagem em execução — `Gemini_Generated_Image_qmznelqmznelqmzn.jpeg`.

A imagem `20240926_133047.jpg` e a fotografia do interior da fábrica de ração devem permanecer em registos separados, até confirmar se pertencem ao mesmo projecto. As imagens de muros, vãos e instalações interiores também devem ser organizadas por projecto, e não misturadas numa única cronologia.

## 4. Tratamento e integridade fotográfica

O tratamento destinado à publicação deve limitar-se a:
- correcção moderada de exposição, balanço de brancos e contraste;
- redução de ruído e nitidez moderada;
- redimensionamento, formatos WebP/AVIF e compressão adequada;
- recorte apenas quando não elimina elementos relevantes.

Os ficheiros recebidos do Gemini continuam identificados como fotografias reais fornecidas pelo utilizador. A utilização deve respeitar o seu conteúdo e a respectiva sequência: não acrescentar nem remover equipamentos, trabalhadores, paredes, pavimentos, coberturas, relva ou acabamentos. As composições antes/depois devem ser desdobradas em fotografias individuais quando se pretenda uma galeria cronológica.

## 5. Texto técnico e campos por confirmar

As fotografias confirmam elementos visíveis, mas não bastam para comprovar a área, as dimensões, a especificação/resistência do betão, a espessura de laje, o controlo topográfico, os critérios de nivelamento, a ausência de juntas frias ou o estado actual do projecto.

A ficha deve usar, enquanto não forem confirmados por documentação:
- localização: Luanda, município por confirmar;
- período: datas dos registos originais, sem as apresentar como data de conclusão;
- estado actual: por confirmar;
- área e dimensões: por confirmar;
- cliente e sector: omitir ou identificar apenas após validação;
- métodos e parâmetros técnicos: publicar apenas com desenhos, medições, registos de inspecção, guias de betão ou confirmação da direcção técnica.

## 6. Estado de integração

- Homepage PT/EN: quatro imagens no total — uma fotografia principal de pavilhão e três cartões por especialidade; a fotografia principal não se repete.
- A imagem principal utiliza o original `20220903_104432.jpg`, optimizado para WebP a 960 px e sem recorte ou alteração de conteúdo.
- Catálogo PT/EN: foi criada uma ficha própria de pavilhão industrial com três registos reais: cofragem/fundações (`20220702_112022.jpg`), estrutura metálica (`20220903_105354.jpg`) e vista geral (`20220903_104432.jpg`). A associação destas três imagens está documentada por conteúdo e nomes de origem.
- Os três derivados WebP foram integrados em `images/catalogue/pavilhao-industrial/`. Os nomes de upload/origem permanecem no manifesto.
- A preparação interior (`20220811_101050.jpg`) e a betonagem (`Gemini_Generated_Image_qmznelqmznelqmzn.jpeg`) permanecem fora da ficha pública nesta passagem; não foram integradas na branch como ficheiros. Podem ser adicionadas depois de concluir a validação de sequência e qualidade.
- A fotografia exterior de 26 de Setembro de 2024 permanece numa entrada separada até confirmar a sua relação com o conjunto de 2022.
- A correcção SYNVOR mantém o cartão do logótipo não clicável; a homepage PT/EN não deve conter destino para `synvor-industrial.com`.
- O E2E verifica agora a presença das três fotografias da ficha de pavilhão nas versões PT e EN.
- Não publicar composições de páginas como se fossem fotografias individuais.

