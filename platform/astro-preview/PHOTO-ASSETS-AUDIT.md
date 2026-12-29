# PR #327 — Auditoria fotográfica e selecção do portfólio HMATIAS

Última revisão: 30 de Dezembro de 2026  
Branch: `qa-base/hmatias-astro-20261111`

## 1. Selecção para a homepage

A homepage Astro PT/EN usa uma fotografia real de estrutura metálica no hero e três fotografias distintas na galeria. A selecção foi revista visualmente a partir dos ficheiros originais disponíveis no repositório.

| Posição | Ficheiro de origem | Conteúdo visível | Utilização |
|---|---|---|---|
| Hero | `projeto-2.jpg` | Estrutura metálica de cobertura em fase de montagem sobre alvenaria de apoio | Homepage PT/EN |
| Cartão 01 | `images/catalogue/terraplanagem-preparacao-terreno.webp` | Equipamento de movimentação de terras numa área de terreno natural | Homepage PT/EN |
| Cartão 02 | `images/catalogue/pavilhoes-rurais-concluidos.webp` | Dois pavilhões alongados com cobertura metálica e laterais parcialmente abertas | Homepage PT/EN |
| Cartão 03 | `images/catalogue/instalacoes-embutidas-construcao.webp` | Interior com paredes de bloco, vãos e condutas de instalações embutidas | Homepage PT/EN |

A fotografia do hero usa o original horizontal de maior resolução (`1800 × 875`), escolhido pela leitura clara das treliças metálicas e pela escala do conjunto. A galeria combina preparação do terreno, pavilhões com cobertura metálica e instalações embutidas no interior de uma construção. O antigo detalhe de cobertura em chapa foi retirado da homepage porque era excessivamente panorâmico para um cartão. O cartão de alvenaria foi substituído por uma fotografia interior mais nítida, com condutas e caixas de instalações visíveis.

As legendas e textos alternativos descrevem apenas elementos visíveis. Não inferem cliente, localização exacta, dimensões, estado de conclusão ou especificações técnicas não comprovadas. As imagens mantêm-se sem retoques generativos.

## 2. Fotografias reais adicionais recebidas

O utilizador confirmou que todas as fotografias enviadas são registos reais de trabalhos HMATIAS. Algumas foram tratadas pelo Gemini e receberam nomes automáticos `Gemini_Generated_Image_*`; esse nome identifica o ficheiro de saída e **não significa que a fotografia seja artificial**.

| Ficheiro recebido | Conteúdo visível | Utilização recomendada | Observações de proveniência |
|---|---|---|---|
| `20220903_104432.jpg` | Vista geral do pavilhão, cobertura metálica, alvenaria e estaleiro | Catálogo — vista geral, após recuperação da fonte | Nome original identificado. O derivado WebP actual no repositório falha a validação RIFF/WEBP e está excluído da publicação. A versão `Gemini_Generated_Image_gpdsqqgpdsqqgpds.jpeg` apresenta a mesma vista; recuperar o original antes de reutilizar. |
| `20220903_105354.jpg` | Interior/frente do pavilhão, cobertura e estrutura metálica | Catálogo — estrutura e cobertura, após recuperação da fonte | O derivado WebP actual no repositório falha a validação RIFF/WEBP e está excluído da publicação. O JPG original deve ser restaurado antes de reutilizar. |
| `20220702_112022.jpg` | Cofragem e trabalho de fundação com trabalhadores | Catálogo — fundações, após recuperação da fonte | O derivado WebP actual no repositório falha a validação RIFF/WEBP e está excluído da publicação. O JPG original deve ser restaurado antes de reutilizar. |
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

- Homepage Astro PT/EN: hero com `projeto-2.jpg`; galeria com terraplanagem, pavilhões com cobertura metálica e instalações embutidas. As versões PT e EN usam as mesmas fotografias, com legendas e textos alternativos localizados.
- A galeria termina com a identificação `REFERÊNCIAS VISUAIS · ELEMENTOS VISÍVEIS` em português e `VISUAL REFERENCES · VISIBLE ELEMENTS` em inglês.
- A ficha destacada do pavilhão industrial de 2022 continua retirada: os três derivados WebP no repositório falham a validação de assinatura RIFF/WEBP.
- Os JPG de origem identificados no manifesto (`20220903_104432.jpg`, `20220903_105354.jpg` e `20220702_112022.jpg`) não estão presentes como ficheiros válidos no branch actual; o fragmento Base64 versionado é incompleto e não permite reconstrução.
- O cartão SYNVOR permanece não clicável. As páginas iniciais PT/EN não devem incluir qualquer destino externo para `synvor-industrial.com`; o Supply pode continuar a usar recursos de fabricante devidamente identificados na própria página de produto.
- As imagens `projeto-06.jpeg`, `projeto-07.webp` e `projeto-08.jpg`, que aparentam ser renders/visuais gerados e não registos fotográficos documentados, ficam excluídas da homepage institucional.
- Não foram geradas, aumentadas por IA, reconstruídas ou retocadas fotografias para contornar a falta dos originais.

## 7. Incidente de integridade fotográfica — 15 de Dezembro de 2026

A validação dos três ficheiros `images/catalogue/pavilhao-industrial/*.webp` falhou: os bytes armazenados não começam com a assinatura RIFF/WEBP e não podem ser tratados como fotografias WebP válidas. O ficheiro `pavilhao-industrial-vista-geral-20220903.webp.b64.part-01` contém apenas um fragmento Base64; faltam as restantes partes necessárias à reconstrução.

Acções aplicadas:
1. Removidas as importações e a ficha pública destacada do pavilhão industrial nos catálogos português e inglês.
2. Removido o passo de reconstrução defeituoso dos comandos `dev`, `check`, `build` e `verify`, para que ficheiros não válidos não bloqueiem a plataforma.
3. Actualizado o manifesto para marcar os três derivados como excluídos da publicação.
4. Mantidas as restantes fotografias e registos cuja integridade pode ser validada.

A ficha do pavilhão só deve regressar depois de os JPG originais serem novamente disponibilizados e convertidos para formatos válidos, com verificação do conteúdo e das dimensões. A documentação de origem identifica os nomes dos uploads; não substitui os ficheiros binários em falta.


## 8. Fotografia da 3.ª Nave — ficheiro em quarentena

O ficheiro `images/catalogue/avicultura-nave-03-vista-implantacao.webp` apresenta cabeçalho RIFF/WEBP, mas o descodificador Sharp não o consegue processar; o pipeline Astro também o deixa sem optimização. Os dois fragmentos Base64 versionados reproduzem exactamente o mesmo ficheiro e não fornecem um original alternativo. A fotografia foi retirada das páginas PT/EN do Catálogo de Obras. A ficha textual mantém a data e a fase indicadas no registo original, mas identifica expressamente que a imagem está indisponível. Não foi usada a fotografia de outro pavilhão para preencher esse espaço. O ficheiro e os fragmentos permanecem no repositório, sem serem publicados, até ser recebido um original válido e confirmada a sua associação à intervenção.


## 9. Fotografia de acabamento interior — ficheiro em quarentena

O ficheiro `images/catalogue/facilities-interior-stair-finishing.webp` tem 6.907 bytes e não pode ser descodificado pelo visualizador de imagens nem pelo processador Sharp; o Astro avisava que a fotografia seria servida sem optimização. Não foi encontrado um original alternativo com proveniência confirmada no branch actual. A imagem foi retirada das páginas Facilities PT/EN. O cartão de circulação e acabamento interior permanece em texto, com indicação de validação fotográfica pendente. Não foi substituído por outra fotografia de interior que documente um trabalho diferente.


## 10. Fotografias reais melhoradas pelo utilizador no Gemini — 30 de Dezembro de 2026

O utilizador confirmou expressamente que as três fotografias seguintes são registos reais de trabalhos da HMATIAS e que as carregou no Gemini **apenas para melhorar a qualidade visual**. O Gemini não foi utilizado para gerar os cenários, acrescentar elementos ou substituir as fotografias por imagens sintéticas. Os nomes de upload são preservados como proveniência dos ficheiros recebidos.

| Ficheiro recebido | Conteúdo visível | Utilização aprovada |
|---|---|---|
| `Gemini_Generated_Image_kqnlunkqnlunkqnl.jpeg` | Área interior delimitada por paredes de alvenaria, com pilares e piso em terra | Catálogo — preparação de área interior; não descrever como pavimento concluído. |
| `Gemini_Generated_Image_kc65o9kc65o9kc65 (1).jpeg` | Treliças e perfis metálicos de cobertura apoiados em elementos verticais | Catálogo — estrutura de cobertura em execução. |
| `Gemini_Generated_Image_myl6wlmyl6wlmyl6 (2).jpeg` | Parede em blocos de betão, com armaduras verticais e materiais de construção | Catálogo — execução de parede em alvenaria. |

Os três registos estão aprovados para utilização no catálogo PT/EN, mas devem permanecer autónomos até ser confirmada a associação entre eles. A publicação não atribui cliente, município, data, área, dimensões ou estado de conclusão. As descrições devem limitar-se aos elementos visíveis.

A imagem recebida `e18d9237-d7e0-4d2a-8cc3-a458b36a54eb.png` mostra um quarto acabado em visualização conceptual. Fica excluída do Catálogo de Obras executadas; só poderá ser usada noutro contexto mediante identificação explícita como visualização ilustrativa.

**Estado técnico:** proveniência e selecção editorial confirmadas. A publicação das três fotografias nas páginas PT/EN depende da inclusão dos ficheiros WebP binários no repositório e da validação do build.
