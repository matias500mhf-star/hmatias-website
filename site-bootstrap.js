/* HMATIAS shared site bootstrap. Keeps UI enhancements independent from analytics. */
(() => {
  'use strict';

  const stablePresentation = document.body?.classList.contains('site-stable');

  const reviewStylesheet = 'site-review.css?v=20260917-stable2';
  const premiumTypographyStylesheet = 'premium-typography.css?v=20260920-final2';
  const brandLockStylesheet = 'brand-lock.css?v=20260920-final1';
  const corporateCleanupStylesheet = 'corporate-cleanup.css?v=20260920-final1';
  const officialEmail = 'geral@comercialhmatiasps.com';
  const inactiveEmails = new Set([officialEmail]);

  const loadStylesheet = (selector, href, datasetName) => {
    if (document.querySelector(selector) || document.querySelector('link[href*="' + href.split('?')[0] + '"]')) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    if (datasetName) link.dataset[datasetName] = 'true';
    document.head.appendChild(link);
  };

  const loadScript = (selector, src, datasetName, target = document.head) => {
    if (document.querySelector(selector)) return;
    const script = document.createElement('script');
    script.src = src;
    script.defer = true;
    if (datasetName) script.dataset[datasetName] = 'true';
    target.appendChild(script);
  };

  const ensureReviewStylesheet = () => {
    const existing = document.querySelector('link[href*="site-review.css"]');
    if (existing) {
      existing.dataset.hmatiasSiteReview = 'true';
      return;
    }
    loadStylesheet('link[data-hmatias-site-review]', reviewStylesheet, 'hmatiasSiteReview');
  };

  const ensureSharedAssets = () => {
    if (!stablePresentation) ensureReviewStylesheet();
    if (!stablePresentation && document.body?.classList.contains('hmatias-home')) {
      loadStylesheet('link[data-hmatias-premium-typography]', premiumTypographyStylesheet, 'hmatiasPremiumTypography');
    }
    loadStylesheet('link[data-hmatias-brand-lock]', brandLockStylesheet, 'hmatiasBrandLock');
    const assistantRoutes = new Set([
      '/source-ao/', '/en/source-ao/', '/source-ao/index.html',
      '/source-ao/opportunity-radar.html', '/source-ao/rfq.html',
      '/source-ao/radar/', '/en/source-ao/radar/',
      '/source-ao/smart-rfq/', '/en/source-ao/smart-rfq/'
    ]);
    if (assistantRoutes.has(window.location.pathname) || document.querySelector('.mobile-sticky-contact,.hmatias-assistant')) {
      loadStylesheet('link[data-hmatias-mobile-contact]', 'mobile-contact-layout.css?v=20261008-1', 'hmatiasMobileContact');
    }
    if (!stablePresentation) loadStylesheet('link[data-hmatias-corporate-cleanup]', corporateCleanupStylesheet, 'hmatiasCorporateCleanup');
    // This is an opt-in integration: no request, storage or browser-side CRM calls
    // until the secure Worker endpoint and Turnstile site key are explicitly configured.
    const leadEndpoint=document.documentElement.dataset.hmatiasLeadsEndpoint||'';
    const leadSiteKey=document.documentElement.dataset.hmatiasTurnstileSiteKey||'';
    if(/^https:\/\/[^\s]+\/v1\/leads$/.test(leadEndpoint)&&leadSiteKey&&
       document.querySelector('#contactForm,#businessContactForm,#bookingRequestForm')){
      loadScript('script[data-hmatias-lead-intake]','lead-intake-client.js?v=20261008-1','hmatiasLeadIntake',document.body);
    }
    // Opt-in to persisted institutional leads after the Worker capability check.
    // Keep WhatsApp and email working if the backend remains disabled.
    if(!leadEndpoint && document.querySelector('#contactForm,#businessContactForm,#bookingRequestForm')){
      loadScript('script[data-hmatias-website-leads]','website-lead-client.js?v=20261216-supply-intake2','hmatiasWebsiteLeads',document.body);
    }
    loadScript('script[data-hmatias-site-enhancements]', 'site-enhancements.js?v=20261019-icons1', 'hmatiasSiteEnhancements');
    loadScript('script[data-hmatias-growth-intelligence]', 'growth-intelligence.js?v=20261009-email-cta1', 'hmatiasGrowthIntelligence');
  };

  const ensureCatalogueIdentity = () => {
    const path = window.location.pathname || '/';
    if (!/\/(?:catalogo-obras|work-catalogue)\.html$/.test(path)) return;
    document.body?.classList.add('hmatias-catalogue');
    loadStylesheet('link[data-hmatias-catalogue-typography]', premiumTypographyStylesheet, 'hmatiasCatalogueTypography');
  };

  const addInstagramLink = () => {
    document.querySelectorAll('.header-social').forEach(group => {
      if (group.querySelector('[data-hmatias-instagram], a[href*="instagram.com"]')) return;
      const link = document.createElement('a');
      link.href = 'https://www.instagram.com/hmatias_pslda/';
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', 'Instagram — HMATIAS');
      link.dataset.hmatiasInstagram = 'true';
      const icon = document.createElement('img');
      icon.src = 'images/social-instagram.svg';
      icon.width = 18;
      icon.height = 18;
      icon.alt = '';
      icon.setAttribute('aria-hidden', 'true');
      link.appendChild(icon);
      group.appendChild(link);
    });
  };

  const normalizeOfficialEmail = () => {
    document.querySelectorAll('a[href^="mailto:"]').forEach(link => {
      const href = (link.getAttribute('href') || '').trim();
      const raw = href.slice(7);
      const [address, suffix = ''] = raw.split(/(?=[?])/);
      if (!inactiveEmails.has(address.toLowerCase())) return;
      link.setAttribute('href', 'mailto:' + officialEmail + suffix);
      if ((link.textContent || '').trim().toLowerCase() === address.toLowerCase()) {
        // Update the visible text node only; never replace the anchor's children,
        // because the contact icon is part of the approved header/footer layout.
        const textNodes = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
        while (textNodes.nextNode()) {
          const textNode = textNodes.currentNode;
          const visibleText = textNode.textContent.trim();
          if (visibleText.toLowerCase() !== address.toLowerCase()) continue;
          const leadingWhitespace = (textNode.textContent.match(/^\\s*/) || [''])[0];
          const trailingWhitespace = (textNode.textContent.match(/\\s*$/) || [''])[0];
          textNode.textContent = leadingWhitespace + officialEmail + trailingWhitespace;
          break;
        }
      }
    });

    document.querySelectorAll('.header-contact, footer .footer-contact, footer .footer-links, footer .footer-pro-contact, footer').forEach(group => {
      const seen = new Set();
      group.querySelectorAll('a[href^="mailto:"]').forEach(link => {
        const address = ((link.getAttribute('href') || '').slice(7).split('?')[0] || '').trim().toLowerCase();
        if (!address) return;
        if (seen.has(address)) link.remove();
        else seen.add(address);
      });
    });

    document.querySelectorAll('script[type="application/ld+json"]').forEach(script => {
      let value = script.textContent || '';
      inactiveEmails.forEach(email => {
        value = value.replace(new RegExp(email.replaceAll('.', '\\\\.'), 'gi'), officialEmail);
      });
      script.textContent = value;
    });
  };

  const normaliseSharedLinks = () => {
    document.querySelectorAll(
      'a[href="hmatias-clean.html"],a[href="/hmatias-clean.html"],a[href="hmatias-clean-en.html"],a[href="/hmatias-clean-en.html"]'
    ).forEach(link => {
      const href = (link.getAttribute('href') || '').trim();
      link.setAttribute('href', href.endsWith('-en.html') ? 'clean-en.html' : 'clean.html');
    });
    document.querySelectorAll('a[target="_blank"]').forEach(link => {
      const rel = new Set((link.rel || '').split(/\s+/).filter(Boolean));
      rel.add('noopener');
      rel.add('noreferrer');
      link.rel = [...rel].join(' ');
    });

    const isEn = (document.documentElement.lang || '').toLowerCase().startsWith('en');
    document.querySelectorAll('.copyright').forEach(node => {
      node.innerHTML = node.innerHTML
        .replace(/HMATIAS SU, LDA\./g, 'HMATIAS – Prestação de Serviços SU, LDA.')
        .replace(/\s*·\s*Matrícula:\s*24094-23\/230713\.?/gi, '');
      if (isEn) {
        node.innerHTML = node.innerHTML
          .replace(/NIF:/g, 'Tax ID:')
          .replace(/Registo Comercial:/g, 'Commercial Registration:')
          .replace(/Matrícula:/g, 'Registration No.:');
      }
    });
  };

  // KARTA is an Alpha digital project, not a primary commercial service.
  // Its dedicated institutional project page remains reachable via
  // Informacao Institucional > Inovacao e Projetos Digitais.

  const ensureSourceAOAccess = () => {
    const footerBrand = document.querySelector('footer .footer-grid > div:first-child, footer .footer-pro-brand');
    if (!footerBrand || footerBrand.querySelector('[data-source-ao-footer]')) return;

    if (!document.querySelector('style[data-source-ao-footer-style]')) {
      const style = document.createElement('style');
      style.dataset.sourceAoFooterStyle = 'true';
      style.textContent = '.footer-source-ao-link{display:inline-flex;align-items:center;justify-content:center;margin-top:16px;padding:8px 11px;background:#fff;border:1px solid rgba(255,255,255,.20);text-decoration:none;max-width:max-content}.footer-source-ao-logo{display:block;width:170px;height:auto;max-height:84px;object-fit:contain;filter:none;opacity:1}.footer-source-ao-link:hover{border-color:rgba(255,255,255,.46)}.footer-karta-link{margin-right:14px!important}@media(max-width:600px){.footer-source-ao-logo{width:150px;max-height:74px}.footer-karta-link{margin-right:12px!important}}';
      document.head.appendChild(style);
    }

    const link = document.createElement('a');
    link.className = 'footer-source-ao-link';
    link.href = 'source-ao/';
    link.dataset.sourceAoFooter = 'true';
    const isEn = (document.documentElement.lang || '').toLowerCase().startsWith('en');
    link.setAttribute('aria-label', isEn
      ? 'Open Source AO — materials research and supply requests'
      : 'Abrir Source AO — pesquisa de materiais e pedidos de fornecimento');
    const imageAlt = isEn
      ? 'SOURCE AO — technical research and HMATIAS supply'
      : 'SOURCE AO — pesquisa técnica e fornecimento HMATIAS';
    link.innerHTML = '<img class="footer-source-ao-logo" src="images/source-ao-logo.svg" alt="' + imageAlt + '" width="760" height="360">';
    footerBrand.appendChild(link);
  };

  const loadPortfolioLayer = () => {
    if (stablePresentation || !document.body.classList.contains('hmatias-home')) return;
    loadScript('script[data-hmatias-portfolio]', 'portfolio.js?v=20260920-premium2', 'hmatiasPortfolio', document.body);
  };

  const run = () => {
    ensureCatalogueIdentity();
    addInstagramLink();
    normalizeOfficialEmail();
    normaliseSharedLinks();
    ensureSourceAOAccess();
    loadPortfolioLayer();
  };

  ensureSharedAssets();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
})();
