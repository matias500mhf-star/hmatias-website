/* HMATIAS Meta Pixel — marketing-consent-gated, production-only, no advanced matching. */
type MetaPixelFunction = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: (...args: unknown[]) => void;
  loaded?: boolean;
  version?: string;
};
type MetaPixelWindow = Window & {
  Cookiebot?: { consent?: { marketing?: boolean } };
  fbq?: MetaPixelFunction;
  __hmatiasMetaPixelId?: string;
};

declare global {
  interface Window {
    Cookiebot?: { consent?: { marketing?: boolean } };
    fbq?: MetaPixelFunction;
    __hmatiasMetaPixelId?: string;
  }
}

const enabled = import.meta.env.PUBLIC_META_PIXEL_ENABLED === "true";
const pixelId = (import.meta.env.PUBLIC_META_PIXEL_ID || "1492867486297672").trim();
const allowedHosts = new Set(["comercialhmatiasps.com", "www.comercialhmatiasps.com"]);
const path = window.location.pathname || "/";
const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]')?.content || "";
const privateRoute = /^\/(?:source-ao\/(?:ops|review|requests|confirm|track)(?:\/|$)|admin(?:\/|$))/i.test(path);

if (
  enabled &&
  /^\d{8,20}$/.test(pixelId) &&
  allowedHosts.has(window.location.hostname) &&
  !/\bnoindex\b/i.test(robots) &&
  !privateRoute
) {
  const w = window as MetaPixelWindow;
  let initialized = false;
  let pageViewSent = false;
  let viewContentSent = false;
  let marketingActive = false;

  const marketingAllowed = () => Boolean(w.Cookiebot?.consent?.marketing);

  const createQueue = (): MetaPixelFunction => {
    const fbq = ((...args: unknown[]) => {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    }) as MetaPixelFunction;
    fbq.push = fbq;
    fbq.loaded = false;
    fbq.version = "2.0";
    fbq.queue = [];
    w.fbq = fbq;
    return fbq;
  };

  const initialisePixel = () => {
    if (initialized) return;
    // Do not attach to a Pixel injected elsewhere (for example, a GTM tag):
    // that would risk duplicate PageView/Lead events or bypass this consent gate.
    if (w.fbq && w.__hmatiasMetaPixelId !== pixelId) return;

    const fbq = w.fbq || createQueue();
    fbq("consent", "revoke");
    fbq("set", "autoConfig", false, pixelId);
    fbq("init", pixelId);
    w.__hmatiasMetaPixelId = pixelId;
    initialized = true;

    if (!document.querySelector("script[data-hmatias-meta-pixel]")) {
      const script = document.createElement("script");
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      script.dataset.hmatiasMetaPixel = pixelId;
      document.head.appendChild(script);
    }
  };

  const track = (eventName: "PageView" | "ViewContent" | "Contact" | "Lead", params: Record<string, string> = {}) => {
    if (!marketingActive || !w.fbq || !initialized) return;
    w.fbq("track", eventName, params);
  };

  const contentForPath = (): { content_name: string; content_category: string } | null => {
    const p = path.toLowerCase().replace(/\/+$/, "/");
    if (/^\/(?:en\/)?(?:construcao|construction)\/$/.test(p)) {
      return { content_name: "construction", content_category: "services" };
    }
    if (/^\/(?:en\/)?facilities\/$/.test(p)) {
      return { content_name: "facilities", content_category: "services" };
    }
    if (/^\/(?:en\/)?supply(?:\/|$)/.test(p)) {
      return {
        content_name: p.includes("architectural") || p.includes("solucoes-arquitetonicas")
          ? "architectural_solutions"
          : "supply",
        content_category: "supply"
      };
    }
    if (/^\/(?:catalogo-obras|en\/works-catalogue)\/$/.test(p)) {
      return { content_name: "works_catalogue", content_category: "portfolio" };
    }
    if (/^\/(?:contacto|en\/contact)\/$/.test(p)) {
      return { content_name: "contact", content_category: "contact" };
    }
    return null;
  };

  const sendInitialEvents = () => {
    if (!marketingActive || !initialized) return;
    if (!pageViewSent) {
      track("PageView");
      pageViewSent = true;
    }
    const content = contentForPath();
    if (content && !viewContentSent) {
      track("ViewContent", content);
      viewContentSent = true;
    }
  };

  const updateConsent = () => {
    const granted = marketingAllowed();
    if (granted) {
      initialisePixel();
      if (!initialized || !w.fbq) return;
      w.fbq("consent", "grant");
      marketingActive = true;
      sendInitialEvents();
      return;
    }

    marketingActive = false;
    if (initialized && w.fbq) w.fbq("consent", "revoke");
  };

  document.addEventListener("click", (event) => {
    if (!marketingActive || !(event.target instanceof Element)) return;
    const anchor = event.target.closest<HTMLAnchorElement>("a[href]");
    if (!anchor) return;

    const href = (anchor.getAttribute("href") || "").toLowerCase();
    let method: "phone" | "email" | "whatsapp" | null = null;
    if (href.startsWith("tel:")) method = "phone";
    else if (href.startsWith("mailto:")) method = "email";
    else {
      try {
        const host = new URL(anchor.href, window.location.href).hostname.toLowerCase();
        if (host === "wa.me" || host === "whatsapp.com" || host.endsWith(".whatsapp.com")) {
          method = "whatsapp";
        }
      } catch {
        // Ignore invalid or non-local destinations.
      }
    }

    if (method) {
      track("Contact", {
        content_category: contentForPath()?.content_category || "general",
        contact_method: method
      });
    } else if (anchor.dataset.analyticsEvent === "quote_cta_click") {
      track("Contact", {
        content_category: anchor.dataset.analyticsService || "general",
        contact_method: "website"
      });
    }
  }, { passive: true });

  // This event is dispatched only by existing trusted handlers after server-confirmed receipt.
  window.addEventListener("hmatias:lead-confirmed", (event) => {
    if (!marketingActive) return;
    const detail = (event as CustomEvent<{ leadType?: string; method?: string }>).detail || {};
    const leadType = detail.leadType || "general";
    const method = detail.method || "website";
    if (!/^[a-z0-9_-]{1,48}$/i.test(leadType) || !/^[a-z0-9_-]{1,32}$/i.test(method)) return;
    track("Lead", { content_category: leadType, lead_method: method });
  });

  window.addEventListener("CookiebotOnConsentReady", updateConsent);
  window.addEventListener("CookiebotOnAccept", updateConsent);
  window.addEventListener("CookiebotOnDecline", updateConsent);
  updateConsent();
}
