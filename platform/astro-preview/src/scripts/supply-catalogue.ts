type SupplySearchItem = {
  id: string;
  name: string;
  name_pt?: string;
  category: string;
  subcategory: string;
  specification?: string;
  aliases?: string[];
  keywords?: string[];
  imageUrl?: string;
  imageAlt?: string;
  imageFit?: "contain" | "cover";
};

const root = document.querySelector<HTMLElement>(".supply-page");
if (root) {
  const english = root.dataset.language === "en";
  const copy = english
    ? {
        request: "Request a quote ↗",
        add: "Add to request list",
        added: "Added to list",
        remove: "Remove",
        selected: "items selected",
        maxReached: "The request list is limited to 20 items.",
        resultsSingular: "reference found",
        resultsPlural: "references found",
        featured: "featured items first",
        more: "Show",
        moreTail: "more entries",
        noMore: "No more references"
      }
    : {
        request: "Pedir cotação ↗",
        add: "Adicionar à lista",
        added: "Adicionado",
        remove: "Remover",
        selected: "artigos selecionados",
        maxReached: "A lista de cotação permite até 20 artigos.",
        resultsSingular: "referência encontrada",
        resultsPlural: "referências encontradas",
        featured: "em destaque",
        more: "Mostrar mais",
        moreTail: "referências",
        noMore: "Não existem mais referências de catálogo"
      };

  const searchInput = document.querySelector<HTMLInputElement>("#supplySearchInput");
  const searchForm = document.querySelector<HTMLFormElement>("#supplySearchForm");
  const productGrid = document.querySelector<HTMLDivElement>("#supplyProductGrid");
  const resultsCount = document.querySelector<HTMLParagraphElement>("#supplyResultsCount");
  const emptyResults = document.querySelector<HTMLDivElement>("#supplyEmptyResults");
  const loadMoreButton = document.querySelector<HTMLButtonElement>("#supplyLoadMore");
  const dataNode = document.querySelector<HTMLScriptElement>("#supplyCatalogData");
  const publicItems: SupplySearchItem[] = dataNode
    ? (JSON.parse(dataNode.textContent || "[]") as SupplySearchItem[])
    : [];
  const categoryButtons = Array.from(
    document.querySelectorAll<HTMLButtonElement>("[data-category-filter]")
  );
  const shortcutLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>("[data-category-shortcut]")
  );
  const queryShortcuts = Array.from(
    document.querySelectorAll<HTMLAnchorElement>("[data-supply-search]")
  );
  const categoryNames = Object.fromEntries(
    categoryButtons.map((button) => [
      button.dataset.categoryFilter || "",
      button.firstChild?.textContent?.trim() || button.textContent?.trim() || ""
    ])
  );
  const rfqPath = root.dataset.rfqPath || (english ? "/en/source-ao/smart-rfq/" : "/source-ao/smart-rfq/");
  const quoteCart = root.querySelector<HTMLDivElement>("#supplyQuoteCart");
  const quoteCartCount = root.querySelector<HTMLElement>("#supplyQuoteCartCount");
  const quoteCartItems = root.querySelector<HTMLUListElement>("#supplyQuoteCartItems");
  const quotePrepare = root.querySelector<HTMLAnchorElement>("#supplyQuotePrepare");
  const quoteClear = root.querySelector<HTMLButtonElement>("#supplyQuoteClear");
  const selectedItems: SupplySearchItem[] = [];
  let activeCategory = "all";
  let visibleLimit = 6;

  const featuredIds = [
    "item-disc-family-carbodiam-pantera",
    "item-disc-family-carbodiam-incisor",
    "item-carbodiam-pantera-115",
    "item-weka-ts40",
    "item-weka-dk17",
    "item-weka-sr38"
  ];

  function normalizeSearchText(value: string): string {
    return value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/([a-z])([0-9])/g, "$1 $2")
      .replace(/([0-9])([a-z])/g, "$1 $2")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  const searchableText = new Map(
    publicItems.map((item) => [
      item.id,
      normalizeSearchText([
        item.name,
        item.name_pt,
        item.category,
        item.subcategory,
        item.specification,
        ...(item.aliases || []),
        ...(item.keywords || [])
      ].join(" "))
    ])
  );

  function quoteHref(item: SupplySearchItem): string {
    const params = new URLSearchParams({
      from: "supply",
      item: item.id,
      category: item.category,
      request: english ? item.name : (item.name_pt || item.name),
      specification: item.specification || "",
    });
    return rfqPath + "?" + params.toString();
  }

  function makeElement<K extends keyof HTMLElementTagNameMap>(
    tag: K,
    className: string,
    text: string
  ): HTMLElementTagNameMap[K] {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function displayName(item: SupplySearchItem): string {
    return english ? item.name : (item.name_pt || item.name);
  }

  function makeCard(item: SupplySearchItem): HTMLElement {
    const card = makeElement(
      "article",
      "supply-product-card " + (item.imageUrl ? "supply-product-card--visual" : "supply-product-card--text"),
      ""
    );
    const label = displayName(item);
    if (item.imageUrl) {
      const visual = makeElement("div", "supply-product-visual", "");
      const image = makeElement("img", "", "");
      image.src = item.imageUrl;
      image.alt = item.imageAlt || label;
      image.loading = "lazy";
      image.decoding = "async";
      image.width = 640;
      image.height = 480;
      image.style.objectFit = item.imageFit || "contain";
      visual.append(image);
      card.append(visual);
    }
    const reference = label.match(/Ref\.?\s*([A-Za-z0-9./-]+)/i)?.[1] || "";

    const info = makeElement("div", "supply-product-info", "");
    info.append(makeElement("p", "supply-product-category", categoryNames[item.category] || item.category));
    info.append(makeElement("h3", "", label));
    const specification = (item.specification || "").trim();
    if (specification) info.append(makeElement("p", "supply-product-spec", specification));

    if (reference) {
      info.append(makeElement("span", "supply-product-reference", "REF. " + reference));
    }

    const actions = makeElement("div", "supply-product-actions", "");
    const link = makeElement("a", "supply-product-cta", copy.request);
    link.href = quoteHref(item);
    const add = makeElement("button", "supply-product-add", copy.add);
    add.type = "button";
    add.dataset.supplyAddItem = item.id;
    actions.append(link, add);
    info.append(actions);
    card.append(info);
    return card;
  }

  function renderProducts(): void {
    if (!searchInput || !productGrid || !resultsCount || !emptyResults || !loadMoreButton) return;

    const queryTerms = normalizeSearchText(searchInput.value).split(" ").filter(Boolean);
    const hasQuery = queryTerms.length > 0;

    const filtered = publicItems.filter((item) => {
      const inCategory = activeCategory === "all" || item.category === activeCategory;
      const searchable = searchableText.get(item.id) || "";
      return inCategory && (!hasQuery || queryTerms.every((term) => searchable.includes(term)));
    });

    const featured = featuredIds
      .map((id) => publicItems.find((item) => item.id === id))
      .filter((item): item is SupplySearchItem => item !== undefined);

    const allResults = !hasQuery && activeCategory === "all"
      ? [...featured, ...publicItems.filter((item) => !featuredIds.includes(item.id))]
      : filtered;

    const visibleItems = allResults.slice(0, visibleLimit);
    productGrid.replaceChildren(...visibleItems.map(makeCard));

    resultsCount.textContent = hasQuery || activeCategory !== "all"
      ? filtered.length + " " + (filtered.length === 1 ? copy.resultsSingular : copy.resultsPlural)
      : english
        ? visibleItems.length + " of " + allResults.length + " references · " + copy.featured
        : visibleItems.length + " de " + allResults.length + " referências · " + copy.featured;

    emptyResults.hidden = allResults.length > 0;
    productGrid.hidden = allResults.length === 0;
    loadMoreButton.hidden = visibleItems.length >= allResults.length;
    loadMoreButton.textContent = visibleItems.length < allResults.length
      ? copy.more + " " + Math.min(24, allResults.length - visibleItems.length) + " " + copy.moreTail
      : copy.noMore;
    renderQuoteCart();
  }

  function buildMultiItemRfqHref(): string {
    const items = selectedItems.map(item => ({
      catalog_item_id: item.id,
      category: item.category
    }));
    const params = new URLSearchParams({ from: "supply", items: JSON.stringify(items) });
    return rfqPath + "?" + params.toString();
  }

  function renderQuoteCart(): void {
    if (!quoteCart || !quoteCartCount || !quoteCartItems || !quotePrepare) return;
    quoteCart.hidden = selectedItems.length === 0;
    quoteCartCount.textContent = selectedItems.length + " / 20 " + copy.selected;
    quoteCartItems.replaceChildren();

    selectedItems.forEach(item => {
      const li = document.createElement("li");
      const name = makeElement("span", "", displayName(item));
      const remove = makeElement("button", "supply-quote-remove", copy.remove);
      remove.type = "button";
      remove.dataset.removeSupplyItem = item.id;
      remove.setAttribute("aria-label", copy.remove + " " + displayName(item));
      li.append(name, remove);
      quoteCartItems.append(li);
    });

    quotePrepare.href = selectedItems.length ? buildMultiItemRfqHref() : rfqPath + "?from=supply";
    productGrid?.querySelectorAll<HTMLButtonElement>("[data-supply-add-item]").forEach(button => {
      const selected = selectedItems.some(item => item.id === button.dataset.supplyAddItem);
      button.disabled = selected || selectedItems.length >= 20;
      button.textContent = selected ? copy.added : copy.add;
      button.setAttribute("aria-pressed", selected ? "true" : "false");
    });
  }

  productGrid?.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>("[data-supply-add-item]");
    if (!button) return;
    const id = button.dataset.supplyAddItem || "";
    const item = publicItems.find(candidate => candidate.id === id);
    if (!item || selectedItems.some(candidate => candidate.id === id)) return;
    if (selectedItems.length >= 20) {
      if (quoteCartCount) quoteCartCount.textContent = copy.maxReached;
      return;
    }
    selectedItems.push(item);
    renderQuoteCart();
  });

  quoteCartItems?.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>("[data-remove-supply-item]");
    if (!button) return;
    const id = button.dataset.removeSupplyItem || "";
    const index = selectedItems.findIndex(item => item.id === id);
    if (index >= 0) selectedItems.splice(index, 1);
    renderQuoteCart();
  });

  quoteClear?.addEventListener("click", () => {
    selectedItems.splice(0, selectedItems.length);
    renderQuoteCart();
  });

  searchInput?.addEventListener("input", () => {
    visibleLimit = 24;
    renderProducts();
  });

  searchForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    renderProducts();
    document.querySelector(english ? "#catalogue" : "#catalogo")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  categoryButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeCategory = button.dataset.categoryFilter || "all";
      categoryButtons.forEach((candidate) => {
        candidate.classList.toggle("is-active", candidate === button);
        candidate.setAttribute("aria-pressed", candidate === button ? "true" : "false");
      });
      visibleLimit = 6;
      renderProducts();
    });
  });

  loadMoreButton?.addEventListener("click", () => {
    visibleLimit += 24;
    renderProducts();
  });

  shortcutLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const id = link.dataset.categoryShortcut;
      const target = categoryButtons.find((button) => button.dataset.categoryFilter === id);
      target?.click();
    });
  });

  queryShortcuts.forEach((link) => {
    link.addEventListener("click", () => {
      activeCategory = "all";
      categoryButtons.forEach((button) => {
        const isAll = button.dataset.categoryFilter === "all";
        button.classList.toggle("is-active", isAll);
        button.setAttribute("aria-pressed", isAll ? "true" : "false");
      });
      if (searchInput) searchInput.value = link.dataset.supplySearch || "";
      visibleLimit = 24;
      renderProducts();
    });
  });

  renderProducts();

  const quickRfqForm = root.querySelector<HTMLFormElement>("[data-quick-rfq-form]");
  const quickRfqWhatsapp = root.querySelector<HTMLButtonElement>("[data-quick-rfq-whatsapp]");

  quickRfqForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!quickRfqForm.reportValidity()) return;

    const values = new FormData(quickRfqForm);
    const params = new URLSearchParams({
      from: "supply",
      category: String(values.get("category") || ""),
      request: String(values.get("request") || "").trim(),
      quantity: String(values.get("quantity") || "").trim(),
      unit: String(values.get("unit") || "").trim(),
      location: String(values.get("location") || "").trim()
    });
    window.location.assign(rfqPath + "?" + params.toString());
  });

  quickRfqWhatsapp?.addEventListener("click", () => {
    if (!quickRfqForm || !quickRfqForm.reportValidity()) return;

    const values = new FormData(quickRfqForm);
    const item = String(values.get("request") || "").trim();
    const quantity = String(values.get("quantity") || "").trim();
    const unit = String(values.get("unit") || "").trim();
    const location = String(values.get("location") || "").trim();
    const category = String(values.get("category") || "");
    const categoryLabels: Record<string, [string, string]> = {
      construction: ["Materiais de construção e estruturas", "Construction materials and structures"],
      "industrial-supply": ["Fornecimento industrial, EPI e consumíveis", "Industrial supply, PPE and consumables"],
      "tools-equipment": ["Ferramentas e equipamentos", "Tools and equipment"],
      "diamond-tools": ["Ferramentas diamantadas", "Diamond tools"],
      "hvac-electrical": ["Climatização e materiais eléctricos", "HVAC and electrical materials"],
      "cleaning-facilities": ["Limpeza e facilities", "Cleaning and facilities"],
      "services-contractors": ["Serviços técnicos e empreiteiros", "Technical services and contractors"],
      "measurement-instruments": ["Instrumentos de medição", "Measurement instruments"],
      other: ["Outra necessidade / artigo não listado", "Other requirement / unlisted item"]
    };
    const categoryLabel = categoryLabels[category]?.[english ? 1 : 0] || category;
    const message = english
      ? [
          "Hello HMATIAS. I would like to request a supply quotation.",
          `Supply area: ${categoryLabel}`,
          `Material / reference: ${item}`,
          `Quantity: ${quantity} ${unit}`,
          `Delivery location: ${location}`,
          "Please confirm the technical requirements, availability, price and delivery terms."
        ].join("\n")
      : [
          "Olá HMATIAS. Pretendo solicitar uma cotação de fornecimento.",
          `Área de fornecimento: ${categoryLabel}`,
          `Material / referência: ${item}`,
          `Quantidade: ${quantity} ${unit}`,
          `Local de entrega: ${location}`,
          "Agradeço a confirmação dos requisitos técnicos, disponibilidade, preço e condições de entrega."
        ].join("\n");

    try {
      const whatsapp = new URL(root.dataset.whatsappBase || "https://wa.me/244948806673");
      whatsapp.searchParams.set("text", message);
      window.open(whatsapp.toString(), "_blank", "noopener,noreferrer");
      if (window.hmatiasAnalytics?.track) {
        window.hmatiasAnalytics.track("rfq_handoff", { service_name: "supply", method: "whatsapp" });
      }
    } catch {
      // The form remains usable through the Smart RFQ submit action if the WhatsApp URI is invalid.
    }
  });
}
