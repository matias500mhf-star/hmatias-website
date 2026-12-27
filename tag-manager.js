/* HMATIAS tag loaders — consent-gated by Cookiebot. */
(() => {
  'use strict';

  const containerId = 'GTM-MXT9VM65';
  // HMATIAS Meta Pixel ID configured in Meta Events Manager.
  const metaPixelId = '1492867486297672';
  const metaPixelConfigured = /^\d{10,25}$/.test(metaPixelId);
  const productionHosts = ['comercialhmatiasps.com', 'www.comercialhmatiasps.com'];

  if (!productionHosts.includes(window.location.hostname)) return;

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  let gtmLoaded = false;
  let metaPixelLoaded = false;
  let metaConsentGranted = false;
  let metaPageViewSent = false;
  let metaViewContentSent = false;
  let clarityLoaded = false;
  const clarityProjectId = 'zap72qe2xw';

  function ensureClarity() {
    if (clarityLoaded || document.querySelector('script[data-hmatias-clarity]')) {
      clarityLoaded = true;
      return;
    }

    const clarity = window.clarity = window.clarity || function () {
      (clarity.q = clarity.q || []).push(arguments);
    };
    clarityLoaded = true;

    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.clarity.ms/tag/' + encodeURIComponent(clarityProjectId) + '?ref=bwt';
    tag.dataset.hmatiasClarity = clarityProjectId;
    const firstScript = document.getElementsByTagName('script')[0];
    if (firstScript && firstScript.parentNode) firstScript.parentNode.insertBefore(tag, firstScript);
    else document.head.appendChild(tag);
  }

  function syncClarityConsent() {
    const statisticsGranted = statisticsAllowed();
    const marketingGranted = marketingAllowed();
    const pathname = window.location.pathname;
    const robots = document.querySelector('meta[name="robots"]');
    const noindex = Boolean(robots && /\bnoindex\b/i.test(robots.content || ''));
    const privateSurface = /^\/source-ao\/(?:ops|review|requests|confirm|track)\.html$/i.test(pathname)
      || /^\/source-ao\/(?:backend|docs)\//i.test(pathname)
      || /^\/admin\//i.test(pathname);

    // Never record noindex or operational/private pages, even after consent.
    if (noindex || privateSurface) return;

    // Do not load Clarity until the visitor has accepted the Statistics category.
    if (!statisticsGranted && !clarityLoaded) return;
    if (statisticsGranted) ensureClarity();

    if (typeof window.clarity === 'function') {
      window.clarity('consentv2', {
        analytics_Storage: statisticsGranted ? 'granted' : 'denied',
        ad_Storage: marketingGranted ? 'granted' : 'denied'
      });
    }
  }

  function statisticsAllowed() {
    return Boolean(window.Cookiebot && window.Cookiebot.consent && window.Cookiebot.consent.statistics);
  }

  function marketingAllowed() {
    return Boolean(window.Cookiebot && window.Cookiebot.consent && window.Cookiebot.consent.marketing);
  }

  function updateGoogleConsent() {
    const granted = statisticsAllowed();
    window.gtag('consent', 'update', {
      analytics_storage: granted ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      functionality_storage: 'denied',
      personalization_storage: 'denied',
      security_storage: 'granted'
    });
    return granted;
  }

  function loadTagManager() {
    if (!updateGoogleConsent() || gtmLoaded || document.querySelector('script[data-hmatias-gtm]')) return;
    gtmLoaded = true;
    window.dataLayer.push({'gtm.start': Date.now(), event: 'gtm.js'});
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(containerId);
    tag.dataset.hmatiasGtm = containerId;
    const firstScript = document.getElementsByTagName('script')[0];
    if (firstScript && firstScript.parentNode) firstScript.parentNode.insertBefore(tag, firstScript);
    else document.head.appendChild(tag);
  }

  function ensureFbq() {
    if (typeof window.fbq === 'function') return;
    const n = window.fbq = function () {
      if (n.callMethod) n.callMethod.apply(n, arguments);
      else n.queue.push(arguments);
    };
    if (!window._fbq) window._fbq = n;
    n.push = n;
    n.loaded = true;
    n.version = '2.0';
    n.queue = [];
  }

  function metaPixelPageAllowed() {
    const robots = document.querySelector('meta[name="robots"]');
    const noindex = Boolean(robots && /\bnoindex\b/i.test(robots.content || ''));
    const pathname = window.location.pathname || '/';
    const privateSurface = /^\/source-ao\/(?:ops|review|requests|confirm|track)(?:[.]html|\/|$)/i.test(pathname)
      || /^\/source-ao\/(?:backend|docs)\//i.test(pathname)
      || /^\/admin(?:\/|$)/i.test(pathname);
    return !noindex && !privateSurface;
  }

  function metaContentForPage() {
    const pathname = (window.location.pathname || '/').toLowerCase();
    const map = {
      '/': { content_name: 'homepage', content_category: 'institutional' },
      '/index.html': { content_name: 'homepage', content_category: 'institutional' },
      '/en.html': { content_name: 'homepage', content_category: 'institutional' },
      '/construcao.html': { content_name: 'construction', content_category: 'services' },
      '/construction.html': { content_name: 'construction', content_category: 'services' },
      '/facilities.html': { content_name: 'facilities', content_category: 'services' },
      '/facilities-en.html': { content_name: 'facilities', content_category: 'services' },
      '/supply.html': { content_name: 'supply', content_category: 'supply' },
      '/supply-en.html': { content_name: 'supply', content_category: 'supply' },
      '/clean.html': { content_name: 'clean', content_category: 'services' },
      '/clean-en.html': { content_name: 'clean', content_category: 'services' },
      '/servicos-administrativos.html': { content_name: 'business_services', content_category: 'services' },
      '/business-services.html': { content_name: 'business_services', content_category: 'services' },
      '/catalogo-obras.html': { content_name: 'works_catalogue', content_category: 'portfolio' },
      '/work-catalogue.html': { content_name: 'works_catalogue', content_category: 'portfolio' },
      '/source-ao/index.html': { content_name: 'source_ao', content_category: 'procurement' },
      '/source-ao/opportunity-radar.html': { content_name: 'source_ao_radar', content_category: 'procurement' },
      '/source-ao/rfq.html': { content_name: 'source_ao_rfq', content_category: 'procurement' }
    };
    return map[pathname] || null;
  }

  function trackMetaPixel(eventName, parameters = {}) {
    const allowedEvents = new Set(['PageView', 'ViewContent', 'Contact', 'Lead']);
    if (!metaPixelConfigured || !metaConsentGranted || typeof window.fbq !== 'function' || !allowedEvents.has(eventName)) return false;

    const allowedKeys = new Set(['content_name', 'content_category', 'contact_method', 'lead_method']);
    const safeParameters = {};
    Object.entries(parameters).forEach(([key, value]) => {
      if (!allowedKeys.has(key)) return;
      const normalized = String(value);
      if (/^[a-z0-9_-]{1,64}$/i.test(normalized)) safeParameters[key] = normalized;
    });

    if (Object.keys(safeParameters).length) window.fbq('track', eventName, safeParameters);
    else window.fbq('track', eventName);
    return true;
  }

  function sendMetaInitialEvents() {
    if (!metaConsentGranted) return;
    if (!metaPageViewSent) {
      trackMetaPixel('PageView');
      metaPageViewSent = true;
    }
    const content = metaContentForPage();
    if (content && !metaViewContentSent) {
      trackMetaPixel('ViewContent', content);
      metaViewContentSent = true;
    }
  }

  function loadMetaPixel() {
    if (!metaPixelConfigured || metaPixelLoaded) return;
    ensureFbq();
    window.fbq('set', 'autoConfig', false, metaPixelId);
    window.fbq('init', metaPixelId);

    if (!document.querySelector('script[data-hmatias-meta-pixel]')) {
      const tag = document.createElement('script');
      tag.async = true;
      tag.src = 'https://connect.facebook.net/en_US/fbevents.js';
      tag.dataset.hmatiasMetaPixel = metaPixelId;
      document.head.appendChild(tag);
    }
    metaPixelLoaded = true;
  }

  function syncMetaConsent() {
    if (!metaPixelConfigured || !metaPixelPageAllowed()) return;
    const allowed = marketingAllowed();

    if (!allowed) {
      if (metaPixelLoaded && typeof window.fbq === 'function') {
        window.fbq('consent', 'revoke');
      }
      metaConsentGranted = false;
      return;
    }

    loadMetaPixel();
    if (typeof window.fbq !== 'function') return;

    window.fbq('consent', 'grant');
    metaConsentGranted = true;
    sendMetaInitialEvents();
  }

  function syncConsent() {
    if (updateGoogleConsent()) loadTagManager();
    syncMetaConsent();
    syncClarityConsent();
  }

  window.hmatiasMetaPixel = Object.freeze({
    configured: metaPixelConfigured,
    track: trackMetaPixel
  });

  // Contact events contain only the channel and a fixed content category.
  // Link URLs, message text and visitor-entered information are never sent.
  document.addEventListener('click', event => {
    if (!metaConsentGranted || !(event.target instanceof Element)) return;
    const anchor = event.target.closest('a[href]');
    if (!anchor) return;

    const href = (anchor.getAttribute('href') || '').trim().toLowerCase();
    const text = (anchor.textContent || anchor.getAttribute('aria-label') || '').trim();
    let contactMethod = null;

    if (href.startsWith('tel:')) contactMethod = 'phone';
    else if (href.startsWith('mailto:')) contactMethod = 'email';
    else {
      try {
        const host = new URL(anchor.href, window.location.href).hostname.toLowerCase();
        if (host === 'wa.me' || host === 'whatsapp.com' || host.endsWith('.whatsapp.com')) contactMethod = 'whatsapp';
      } catch (_) {
        // Ignore invalid destinations.
      }
    }

    const quoteIntent = anchor.hasAttribute('data-quote-link')
      || /(orçamento|orcamento|cotação|cotacao|quotation|quote|proposal|proposta)/i.test(text);
    if (!contactMethod && !quoteIntent) return;

    const pageContent = metaContentForPage();
    trackMetaPixel('Contact', {
      content_category: pageContent ? pageContent.content_category : 'general',
      contact_method: contactMethod || 'website'
    });
  }, { passive: true });

  // Lead is emitted only from trusted server-confirmed success handlers.
  window.addEventListener('hmatias:lead-confirmed', event => {
    if (!metaConsentGranted) return;
    const detail = event.detail || {};
    const leadType = /^[a-z0-9_-]{1,48}$/i.test(String(detail.leadType || ''))
      ? String(detail.leadType)
      : 'general_quote';
    const method = /^[a-z0-9_-]{1,32}$/i.test(String(detail.method || ''))
      ? String(detail.method)
      : 'website';
    trackMetaPixel('Lead', { content_category: leadType, lead_method: method });
  });

  window.addEventListener('CookiebotOnConsentReady', syncConsent);
  window.addEventListener('CookiebotOnAccept', syncConsent);
  window.addEventListener('CookiebotOnDecline', syncConsent);
  syncConsent();
})();
