const skipLink = document.querySelector<HTMLAnchorElement>(".skip-link");
  const mainContent = document.querySelector<HTMLElement>("main");
  if (skipLink && mainContent) {
    if (!mainContent.id) mainContent.id = "main-content";
    skipLink.href = `#${mainContent.id}`;
    if (!mainContent.hasAttribute("tabindex")) mainContent.tabIndex = -1;
  }
  const menuToggle = document.querySelector<HTMLButtonElement>(".menu-toggle");
  const mainNav = document.querySelector<HTMLElement>("#main-nav");
  const siteHeader = document.querySelector<HTMLElement>(".site-header");
  const isEnglish = siteHeader?.dataset.language === "en";
  const desktopPointer = window.matchMedia("(min-width:1121px) and (hover:hover) and (pointer:fine)");

  const setSubmenuExpanded = (item: HTMLElement, expanded: boolean) => {
    if (!mainNav) return;
    mainNav.querySelectorAll<HTMLElement>(".nav-item.submenu-open").forEach((other) => {
      if (other === item) return;
      other.classList.remove("submenu-open");
      const otherButton = other.querySelector<HTMLButtonElement>(".submenu-toggle");
      otherButton?.setAttribute("aria-expanded", "false");
      if (otherButton?.dataset.labelOpen) otherButton.setAttribute("aria-label", otherButton.dataset.labelOpen);
      const otherSubmenuId = otherButton?.getAttribute("aria-controls");
      if (otherSubmenuId) document.getElementById(otherSubmenuId)?.setAttribute("aria-hidden", "true");
    });
    const button = item.querySelector<HTMLButtonElement>(".submenu-toggle");
    const submenuId = button?.getAttribute("aria-controls");
    const submenu = submenuId ? document.getElementById(submenuId) : null;
    item.classList.toggle("submenu-open", expanded);
    button?.setAttribute("aria-expanded", String(expanded));
    if (button) {
      const label = expanded ? button.dataset.labelClose : button.dataset.labelOpen;
      if (label) button.setAttribute("aria-label", label);
    }
    submenu?.setAttribute("aria-hidden", String(!expanded));
  };

  const closeMenu = () => {
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", isEnglish ? "Open menu" : "Abrir menu");
    mainNav?.classList.remove("is-open");
    mainNav?.querySelectorAll<HTMLElement>(".nav-item.submenu-open").forEach((item) => {
      setSubmenuExpanded(item, false);
    });
  };

  if (menuToggle && mainNav) {
    const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
    mainNav.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((link) => {
      const destination = new URL(link.href, window.location.origin);
      const destinationPath = destination.pathname.replace(/\/+$/, "") || "/";
      if (destinationPath === currentPath && (!destination.hash || destination.hash === "#inicio")) {
        link.setAttribute("aria-current", "page");
        link.closest<HTMLElement>(".nav-item")?.classList.add("has-current-page");
      }
    });

    menuToggle.addEventListener("click", () => {
      const open = menuToggle.getAttribute("aria-expanded") !== "true";
      if (open) {
        menuToggle.setAttribute("aria-expanded", "true");
        menuToggle.setAttribute("aria-label", isEnglish ? "Close menu" : "Fechar menu");
        mainNav.classList.add("is-open");
      } else {
        closeMenu();
      }
    });

    mainNav.querySelectorAll<HTMLElement>(".nav-item").forEach((item) => {
      item.addEventListener("mouseenter", () => {
        if (desktopPointer.matches) setSubmenuExpanded(item, true);
      });
      item.addEventListener("mouseleave", () => {
        if (desktopPointer.matches && !item.contains(document.activeElement)) {
          setSubmenuExpanded(item, false);
        }
      });
      item.addEventListener("focusin", (event) => {
        const previousTarget = event.relatedTarget;
        const focusEnteredItem = !(previousTarget instanceof Node && item.contains(previousTarget));
        if (window.matchMedia("(min-width:1121px)").matches && focusEnteredItem) setSubmenuExpanded(item, true);
      });
      item.addEventListener("focusout", (event) => {
        const nextTarget = event.relatedTarget;
        const focusLeftItem = !(nextTarget instanceof Node && item.contains(nextTarget));
        if (window.matchMedia("(min-width:1121px)").matches && focusLeftItem) setSubmenuExpanded(item, false);
      });
    });

    mainNav.querySelectorAll<HTMLButtonElement>(".submenu-toggle").forEach((button) => {
      button.addEventListener("click", () => {
        const item = button.closest<HTMLElement>(".nav-item");
        if (!item) return;
        setSubmenuExpanded(item, desktopPointer.matches || button.getAttribute("aria-expanded") !== "true");
      });
    });

    mainNav.querySelectorAll<HTMLAnchorElement>("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const expandedItem = mainNav.querySelector<HTMLElement>(".nav-item.submenu-open");
      if (expandedItem) {
        setSubmenuExpanded(expandedItem, false);
        expandedItem.querySelector<HTMLButtonElement>(".submenu-toggle")?.focus();
      } else if (mainNav.classList.contains("is-open")) {
        closeMenu();
        menuToggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (event.target instanceof Node && siteHeader && !siteHeader.contains(event.target)) closeMenu();
    });
  }
