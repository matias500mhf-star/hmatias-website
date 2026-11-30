type SupplySearchItem = {
  id: string;
  name: string;
  name_pt?: string;
  category: string;
  subcategory: string;
  specification?: string;
  aliases?: string[];
  keywords?: string[];
};

const root = document.querySelector<HTMLElement>(".supply-premium");
if (root) {
  const english = root.dataset.language === "en";
  const copy = english
    ? {
        imageAlt: "Representative image of diamond tools",
        family: "FAMILY",
        reference: "REFERENCE",
        request: "Add to request ↗",
        specFallback: "Specifications and configuration to be confirmed in the request.",
        results: "result(s) found",
        featured: "featured first",
        more: "Show",
        moreTail: "more references",
        noMore: "No more references"
      }
    : {
        imageAlt: "Imagem representativa de ferramentas diamantadas",
        family: "FAMÍLIA",
        reference: "REFERÊNCIA",
        request: "Adicionar ao pedido ↗",
        specFallback: "Especificação e configuração a confirmar no pedido.",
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
  const categoryNames = Object.fromEntries(
    categoryButtons.map((button) => [
      button.dataset.categoryFilter || "",
      button.firstChild?.textContent?.trim() || button.textContent?.trim() || ""
    ])
  );
  const imageUrl = root.dataset.diamondImage || "";
  const rfqPath = root.dataset.rfqPath || (english ? "/en/source-ao/smart-rfq/" : "/source-ao/smart-rfq/");
  let activeCategory = "all";
  let visibleLimit = 8;

  const featuredIds = [
    "item-carbodiam-pantera-115",
    "item-carbodiam-pantera-neutre-115",
    "item-carbodiam-crack-chaser-115",
    "item-crown-family-carbodiam-profor",
    "item-pipes-profiles",
    "item-electrical-materials",
    "item-hvac",
    "item-industrial-supply"
  ];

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
    const card = makeElement("article", "supply-product-card", "");
    const visual = makeElement("div", "supply-product-visual", "");

    if (item.category === "diamond-tools" && imageUrl) {
      visual.classList.add("has-photo");
      const img = document.createElement("img");
      img.src = imageUrl;
      img.alt = copy.imageAlt;
      img.loading = "lazy";
      img.decoding = "async";
      visual.append(img);
    } else {
      visual.append(
        makeElement(
          "span",
          "supply-product-glyph",
          (item.category || "MAT").slice(0, 3).toUpperCase()
        )
      );
    }

    const label = displayName(item);
    const reference = label.match(/Ref\.?\s*([A-Za-z0-9./-]+)/i)?.[1] || "";
    const isFamily = item.subcategory === "general" || /família|family/i.test(
      (item.name_pt || "") + " " + item.name
    );

    visual.append(makeElement("span", "supply-product-type", isFamily ? copy.family : copy.reference));

    const info = makeElement("div", "supply-product-info", "");
    info.append(makeElement("p", "supply-product-category", categoryNames[item.category] || item.category));
    info.append(makeElement("h3", "", label));

    if (reference) {
      info.append(makeElement("span", "supply-product-reference", "REF. " + reference));
    }

    info.append(
      makeElement("p", "supply-product-spec", item.specification || copy.specFallback)
    );

    const link = makeElement("a", "supply-product-cta", copy.request);
    link.href = quoteHref(item);
    info.append(link);
    card.append(visual, info);
    return card;
  }

  function renderProducts(): void {
    if (!searchInput || !productGrid || !resultsCount || !emptyResults || !loadMoreButton) return;

    const locale = english ? "en" : "pt-AO";
    const query = searchInput.value.trim().toLocaleLowerCase(locale);

    const filtered = publicItems.filter((item) => {
      const inCategory = activeCategory === "all" || item.category === activeCategory;
      const haystack = [
        item.name,
        item.name_pt,
        item.category,
        item.subcategory,
        item.specification,
        ...(item.aliases || []),
        ...(item.keywords || [])
      ].join(" ").toLocaleLowerCase(locale);
      return inCategory && (!query || haystack.includes(query));
    });

    const featured = featuredIds
      .map((id) => publicItems.find((item) => item.id === id))
      .filter((item): item is SupplySearchItem => item !== undefined);

    const allResults = !query && activeCategory === "all"
      ? [...featured, ...publicItems.filter((item) => !featuredIds.includes(item.id))]
      : filtered;

    const visibleItems = allResults.slice(0, visibleLimit);
    productGrid.replaceChildren(...visibleItems.map(makeCard));

    resultsCount.textContent = query || activeCategory !== "all"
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

  renderProducts();
}
