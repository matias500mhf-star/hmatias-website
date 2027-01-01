/* Public SOURCE AO-only knowledge bundle.
 * Contains product facts suitable for public visitor guidance only.
 * Excludes HMATIAS general services, private operations, internal Copilot,
 * supplier contacts, customer records, acquisition costs, margins and tokens.
 */
(() => {
  "use strict";

  window.SOURCE_AO_KNOWLEDGE = Object.freeze({
    version: "2026-12-12.1",
    updated: "2026-12-12",
    sourceAO: Object.freeze({
      name: "SOURCE AO",
      positioningPt: "SOURCE AO é a plataforma de consulta ao mercado fornecedor e estruturação de pedidos de cotação operada pela HMATIAS. Ajuda a definir necessidades de compra, pesquisar referências técnicas e preparar pedidos para avaliação comercial.",
      positioningEn: "SOURCE AO is the sourcing and procurement platform operated by HMATIAS. It helps structure purchasing requirements, research technical references and prepare requests for commercial review.",
      marketsPt: [
        "Angola — mercado principal para necessidades de compra, oportunidades e entregas",
        "Namíbia — mercado regional de pesquisa de materiais e equipamentos para fornecimento a Angola",
        "África do Sul — mercado regional de pesquisa de materiais e equipamentos para fornecimento a Angola"
      ],
      marketsEn: [
        "Angola — primary market for purchasing requirements, opportunities and deliveries",
        "Namibia — regional research market for materials and equipment supplied into Angola",
        "South Africa — regional research market for materials and equipment supplied into Angola"
      ],
      coreRulePt: "Encontrar um fornecedor, catálogo, anúncio ou fonte pública não equivale a confirmar disponibilidade. O SOURCE AO distingue referência descoberta, fonte verificada, fornecedor confirmado e stock confirmado.",
      coreRuleEn: "Finding a supplier, catalogue, listing or public source does not confirm availability. SOURCE AO distinguishes a discovered reference, a checked source, a supplier-confirmed status and confirmed stock.",
      intakeTruthPt: "O SOURCE AO disponibiliza formulários de pedido e RFQ com registo numa API privada quando esta está configurada e disponível. Uma referência SAO confirma apenas o registo indicado pela plataforma; não prova notificação da equipa, contacto do fornecedor, cotação, encomenda ou contrato.",
      intakeTruthEn: "SOURCE AO provides request and RFQ forms backed by a private API when configured and available. An SAO reference confirms only the registration reported by the platform; it does not prove staff notification, supplier contact, a quotation, purchase or contract.",
      searchTruthPt: "A pesquisa SOURCE AO utiliza referências públicas e informação técnica curada, podendo receber enriquecimento de uma API de pesquisa pública quando configurada. Não é um motor que confirma todo o mercado em tempo real. Se a pesquisa não estiver disponível, a interface deve informar e encaminhar para pesquisa pública ou RFQ.",
      searchTruthEn: "SOURCE AO search uses public references and curated technical information, with optional enrichment from a public-search API when configured. It is not a market-wide real-time availability engine. When search is unavailable, the interface should say so and direct users to public research or an RFQ.",
      commercialFlowPt: "O percurso público é: definir a necessidade, pesquisar referências, avaliar a evidência, submeter um pedido de cotação e aguardar validação comercial da HMATIAS. Preço, disponibilidade, prazo, transporte e condições de fornecimento exigem confirmação atual.",
      commercialFlowEn: "The public journey is: structure the requirement, research references, review evidence, submit an RFQ and await HMATIAS commercial validation. Price, availability, lead time, transport and supply terms require current confirmation.",
      rfqPt: "O Smart RFQ permite organizar pedidos de cotação com vários artigos, quantidades, especificações, destino e prazo pretendido. O formulário não calcula automaticamente preços, stock, disponibilidade ou prazos garantidos.",
      rfqEn: "Smart RFQ structures sourcing requests with multiple items, quantities, specifications, destination and target timing. The form does not automatically calculate prices, stock, availability or guaranteed lead times.",
      evidenceStates: Object.freeze({
        discovered: "Referência encontrada; ainda não verificada.",
        source_checked: "A fonte foi identificada e verificada; isso não confirma stock.",
        supplier_confirmed: "Foi registada uma confirmação do fornecedor; deve considerar-se a data e validade.",
        in_stock_confirmed: "Foi registada uma confirmação de stock para o momento indicado; não é uma garantia futura nem uma cotação.",
        needs_reconfirmation: "A confirmação anterior exige nova validação.",
        unavailable: "O item foi marcado como indisponível na evidência registada."
      }),
      opportunityPt: "O Radar de Oportunidades organiza oportunidades públicas de contratação e fornecimento sujeitas a revisão. Verifique sempre a fonte, a data, o prazo e o estado antes de tomar uma decisão.",
      opportunityEn: "The Opportunity Radar organises public opportunities subject to review. Always check the source, date, deadline and status before making a decision.",
      partnerPt: "As empresas podem apresentar capacidades para avaliação através da candidatura pública de parceiros. A submissão não equivale a aprovação, parceria, contrato ou garantia de encomendas.",
      partnerEn: "Companies can submit their capabilities for review through the public partner application. Submission does not mean approval, partnership, contract or guaranteed orders.",
      privacyPt: "O assistente público não tem acesso direto à base de dados D1, ao assistente interno SOURCE Copilot, a contactos privados de fornecedores ou parceiros, dados de clientes, custos, margens, documentos internos, tokens ou rotas administrativas.",
      privacyEn: "The public assistant has no direct access to the D1 database, the internal SOURCE Copilot, private supplier or partner contacts, customer data, costs, margins, internal documents, tokens or administrative routes."
    })
  });
})();
