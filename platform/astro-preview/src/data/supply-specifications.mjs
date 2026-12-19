// Shared Portuguese technical specifications for the public Supply catalogue and RFQ flow.
export const specificationPt = {
  "item-carbodiam-pantera-115": "Referência publicada do fabricante: Carbodiam PANTERA DIA 115 mm, ref. 9193. Os dados técnicos indicam Ø115 mm, normalmente utilizado em rebarbadora. A ficha desta versão não especifica o diâmetro do furo. Confirmar o material a cortar, a aplicação, a compatibilidade da máquina e a interface de fixação antes da cotação.",
  "item-disc-family-carbodiam-pantera": "A gama do fabricante inclui a família Carbodiam PANTERA, com diâmetros entre Ø115 e Ø400 mm e 11 versões. Trata-se de uma família de modelos, não de uma referência única. Confirmar diâmetro, furo ou interface, material a cortar, máquina compatível e código exato do fabricante. A inclusão no catálogo não confirma existência em armazém nem preço.",
  "item-disc-family-carbodiam-incisor": "A gama do fabricante inclui a família Carbodiam INCISOR, com diâmetros entre Ø125 e Ø400 mm e 9 versões. Trata-se de uma família de modelos, não de uma referência única. Confirmar diâmetro, furo ou interface, material a cortar, máquina compatível e código exato do fabricante. A inclusão no catálogo não confirma existência em armazém nem preço.",
  "item-diamond-tools": "Gama de ferramentas diamantadas para corte, perfuração com coroa, desbaste e polimento, com referências Carbodiam e SAMEDIA para betão, asfalto, pedra natural e cerâmica. Indique material, aplicação, diâmetro, máquina, ligação, corte ou perfuração a seco ou com refrigeração a água e quantidade. A referência exata e as condições de fornecimento para Angola são confirmadas antes da proposta.",
  "item-weka-ts40": "Serra diamantada manual WEKA TS40 para corte de betão e alvenaria. A ficha técnica publicada indica profundidade até 165 mm e potências de 3 700 W (230 V) ou 6 500 W (400 V), com refrigeração a água. Confirmar alimentação elétrica disponível, configuração, acessórios e disco compatível antes da cotação.",
  "item-packaging-strapping": "Cintas de embalagem em PP ou PET, conforme a aplicação. A cotação exige material, largura, espessura, cor, comprimento do rolo, resistência requerida, compatibilidade com a máquina de cintar e quantidade.",
  "item-vci-corrosion-protection": "Soluções VCI para proteção temporária de peças metálicas e equipamentos durante o armazenamento ou transporte. Confirmar formato do produto, material a proteger, ambiente de exposição, período de proteção, embalagem e método de aplicação."
};

export const referenceOf = (item) => item.name_pt?.match(/Ref\.?\s*([A-Za-z0-9./-]+)/i)?.[1] || "";

export const categoryRequirementsPt = {
  construction: "Para cotação, indique material, classe ou norma aplicável, dimensões, acabamento, quantidade, unidade, local de entrega e prazo.",
  "hvac-electrical": "Para cotação, indique tipo de equipamento, capacidade, potência, tensão e frequência, marca e modelo, acessórios e compatibilidade da instalação.",
  "tools-equipment": "Para cotação, indique operação, material de trabalho, capacidade, potência, alimentação elétrica, acessórios e modelo do equipamento.",
  "cleaning-facilities": "Para cotação, indique instalação ou área, superfície ou equipamento, produto ou intervenção, frequência, consumos estimados e local.",
  "services-contractors": "Para avaliação, descreva os trabalhos, quantidades, local, condições de acesso, materiais incluídos e prazo pretendido.",
  "industrial-supply": "Para cotação, indique aplicação, material, referência, norma ou classe, embalagem ou unidade, quantidade, condições de armazenamento e local de entrega.",
  "diamond-tools": "Para cotação, indique material a trabalhar, operação (corte, perfuração ou desbaste), diâmetro, furo ou ligação, máquina compatível, método de corte ou perfuração, a seco ou com refrigeração a água, e quantidade."
};

export const specificationForPt = (item) => {
  if (typeof item.specification_pt === "string" && item.specification_pt.trim()) return item.specification_pt.trim();
  const explicit = specificationPt[item.id];
  if (explicit) return explicit;
  const label = item.name_pt || item.name;
  const source = item.specification || "";

  if (item.subcategory === "diamond-cutting-discs" && /Carbodiam/i.test(label) && /\bRef\.?\s*[A-Za-z0-9./-]+/i.test(label)) {
    const diameter = label.match(/Ø\s*(\d+(?:[.,]\d+)?)\s*mm/i)?.[1];
    const bore = label.match(/\bH\s*(\d+(?:[.,]\d+)?)\b/i)?.[1];
    const reference = referenceOf(item);
    return [
      reference ? "Referência do fabricante: " + reference + "." : "",
      diameter ? "Diâmetro: Ø" + diameter + " mm." : "",
      bore ? "Furo: " + bore + " mm." : "Diâmetro do furo ou ligação: confirmar na ficha técnica do fabricante.",
      "Antes da cotação, confirmar material e aplicação, máquina compatível, operação a seco ou com refrigeração a água, quantidade, disponibilidade e prazo de fornecimento."
    ].filter(Boolean).join(" ");
  }

  if (item.subcategory === "diamond-core-crowns") {
    const diameterRange = label.match(/Ø\s*\d+\s*[–-]\s*\d+\s*mm/i)?.[0];
    const versions = source.match(/\b\d+\s+factory versions\b/i)?.[0]?.replace("factory versions", "versões de fábrica");
    const machine = source.match(/machine\/application:\s*([^;]+)/i)?.[1] || "";
    const process = source.match(/process:\s*([^.;]+)/i)?.[1] || "";
    const machinePt = /manual/i.test(machine) && /column/i.test(machine)
      ? "carotadora manual ou de coluna"
      : /column/i.test(machine) ? "carotadora de coluna" : "máquina a confirmar";
    const processPt = /wet/i.test(process) ? "perfuração húmida" : /dry/i.test(process) ? "perfuração a seco" : "processo a confirmar para cada versão";
    return [
      diameterRange ? "Gama de diâmetros: " + diameterRange + "." : "",
      versions ? versions + "." : "",
      "Aplicação: " + machinePt + "; " + processPt + ".",
      "Confirmar ligação da coroa, comprimento útil, material a perfurar, máquina compatível e referência exata antes da cotação."
    ].filter(Boolean).join(" ");
  }

  if (item.subcategory === "core-drilling-machinery" || item.subcategory === "diamond-tools-machinery") {
    const facts = [];
    const power = [...source.matchAll(/\b\d[\d,.]*\s*W\b/gi)].map(match => match[0]);
    const voltage = [...source.matchAll(/\b\d+\s*V\b/gi)].map(match => match[0]);
    const speeds = source.match(/\b\d+\s+speeds?\b/i)?.[0];
    const diameters = [...source.matchAll(/Ø\d+(?:[–-]\d+)?\s*mm/gi)].map(match => match[0]);
    const depth = source.match(/(?:cut depth up to|profundidade até)\s*\d+\s*mm/i)?.[0];
    const operation = /wet\/dry|wet and dry/i.test(source) ? "perfuração a seco e com refrigeração a água"
      : /dry drilling|dry cutting/i.test(source) ? "operação a seco"
      : /wet core drilling|wet drilling|water-cooled/i.test(source) ? "perfuração ou corte com refrigeração a água"
      : "";
    if (power.length) facts.push("potência publicada: " + [...new Set(power)].join(" / "));
    if (voltage.length) facts.push("alimentação: " + [...new Set(voltage)].join(" / "));
    if (speeds) facts.push(speeds.replace("speeds", "velocidades"));
    if (diameters.length) facts.push("diâmetros: " + [...new Set(diameters)].join(" e "));
    if (depth) facts.push(depth.replace("cut depth up to", "profundidade de corte até"));
    if (operation) facts.push(operation);
    return [
      facts.length ? "Dados técnicos publicados: " + facts.join("; ") + "." : "Consultar a ficha técnica da versão pretendida.",
      "Confirmar modelo, alimentação elétrica, suporte, ligação, ferramenta compatível, material a trabalhar e acessórios incluídos antes da cotação."
    ].join(" ");
  }

  if (item.subcategory === "diamond-grinding-polishing") {
    const diameter = label.match(/Ø\s*\d+\s*[–-]\s*\d+\s*mm/i)?.[0];
    const grit = label.match(/grão\s*\d+\s*[–-]\s*\d+/i)?.[0];
    return [
      diameter ? "Gama de diâmetros: " + diameter + "." : "",
      grit ? grit.charAt(0).toUpperCase() + grit.slice(1) + "." : "",
      "Confirmar máquina e suporte compatíveis, material do pavimento, granulometria, sequência de trabalho e utilização a seco ou com refrigeração a água."
    ].filter(Boolean).join(" ");
  }

  return categoryRequirementsPt[item.category] || "Indique a referência, especificação técnica, quantidade, unidade, local de entrega e prazo pretendido. A disponibilidade e as condições comerciais são confirmadas antes da proposta.";
};
