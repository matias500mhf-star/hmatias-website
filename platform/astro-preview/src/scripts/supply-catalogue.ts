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

const root = document.querySelector<HTMLElement>(".supply-premium");
if (root) {
  const english = root.dataset.language === "en";
  const copy = english
    ? {
        request: "Request a quote ↗",
        results: "result(s) found",
        featured: "featured first",
        more: "Show",
        moreTail: "more references",
        noMore: "No more references"
      }
    : {
        request: "Pedir cotação ↗",
        results: "resultado(s) encontrado(s)",
        featured: "em destaque",
        more: "Mostrar mais",
        moreTail: "referências",
        noMore: "Não existem mais referências"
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
  let activeCategory = "all";
  let visibleLimit = 6;

  const featuredIds = ["item-disc-family-carbodiam-pantera", "item-disc-family-carbodiam-incisor", "item-pipes-profiles", "item-diamond-tools"];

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
      quantity: "1",
      unit: "un"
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

    const link = makeElement("a", "supply-product-cta", copy.request);
    link.href = quoteHref(item);
    info.append(link);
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
      ? filtered.length + " " + copy.results
      : visibleItems.length + " de " + allResults.length + " referências · " + copy.featured;

    emptyResults.hidden = allResults.length > 0;
    productGrid.hidden = allResults.length === 0;
    loadMoreButton.hidden = visibleItems.length >= allResults.length;
    loadMoreButton.textContent = visibleItems.length < allResults.length
      ? copy.more + " " + Math.min(24, allResults.length - visibleItems.length) + " " + copy.moreTail
      : copy.noMore;
  }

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
      visibleLimit = 24;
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

  quickRfqWhatsapp?.addEventListener("click", () => {
    if (!quickRfqForm || !quickRfqForm.reportValidity()) return;

    const values = new FormData(quickRfqForm);
    const item = String(values.get("request") || "").trim();
    const quantity = String(values.get("quantity") || "").trim();
    const unit = String(values.get("unit") || "").trim();
    const location = String(values.get("location") || "").trim();
    const message = english
      ? [
          "Hello HMATIAS. I would like to request a supply quotation.",
          `Material / reference: ${item}`,
          `Quantity: ${quantity} ${unit}`,
          `Delivery location: ${location}`,
          "Please confirm the technical requirements, availability, price and delivery terms."
        ].join("\\n")
      : [
          "Olá HMATIAS. Pretendo solicitar uma cotação de fornecimento.",
          `Material / referência: ${item}`,
          `Quantidade: ${quantity} ${unit}`,
          `Local de entrega: ${location}`,
          "Agradeço a confirmação dos requisitos técnicos, disponibilidade, preço e condições de entrega."
        ].join("\\n");

    try {
      const whatsapp = new URL(root.dataset.whatsappBase || "https://wa.me/244948806673");
      whatsapp.searchParams.set("text", message);
      window.open(whatsapp.toString(), "_blank", "noopener,noreferrer");
      if (window.hmatiasAnalytics?.track) {
        window.hmatiasAnalytics.track("quote_cta_click", { service_name: "supply", method: "whatsapp" });
      }
    } catch {
      // The form remains usable through the Smart RFQ submit action if the WhatsApp URI is invalid.
    }
  });
}
