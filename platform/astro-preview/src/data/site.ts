export type ServiceIcon = "building" | "maintenance" | "supply" | "business";

export interface Service {
  number: string;
  title: string;
  description: string;
  href: string;
  icon: ServiceIcon;
}

export const services: Service[] = [
  {
    number: "01",
    title: "Construção civil e remodelação",
    description: "Edifícios · Infraestruturas · Coberturas industriais · Pavimentação e acabamentos",
    href: "/construcao/",
    icon: "building"
  },
  {
    number: "02",
    title: "Manutenção técnica de instalações",
    description: "Manutenção preventiva e corretiva · Conservação · Limpeza profissional",
    href: "/facilities/",
    icon: "maintenance"
  },
  {
    number: "03",
    title: "Aquisição e fornecimento",
    description: "Materiais de construção · Bombas e sistemas solares · Ferramentas e equipamento técnico · EPI e fardamento profissional · Consumíveis industriais",
    href: "/supply/",
    icon: "supply"
  },
  {
    number: "04",
    title: "Serviços empresariais",
    description: "Apoio administrativo · Gestão documental · Suporte operacional",
    href: "/business-services/",
    icon: "business"
  }
];

export const company = {
  name: "HMATIAS – Prestação de Serviços, (SU), LDA.",
  legalName: "HMATIAS – Prestação de Serviços, (SU), LDA.",
  phone: "+244 948 806 673",
  telephoneUri: "tel:+244948806673",
  whatsappUri: "https://wa.me/244948806673",
  alternatePhone: "+244 974 429 090",
  alternateTelephoneUri: "tel:+244974429090",
  alternateWhatsappUri: "https://wa.me/244974429090",
  commercialEmail: "geral@comercialhmatiasps.com",
  institutionalEmail: "info@comercialhmatiasps.com",
  address: "Rua A, Casa n.º 31, Bairro 1.º de Maio, Viana, Luanda – Angola",
  shortAddress: "Viana · Luanda · Angola",
  taxNumber: "5001578065",
  commercialRegistration: "24.094-23",
  instagramUrl: "https://www.instagram.com/hmatias_pslda/",
  sourceAoUrl: "/source-ao/",
  partnerApplicationUrl: "/source-ao/parceiros/",
  opportunityRadarUrl: "/source-ao/radar/",
  partnerApplicationEnUrl: "/en/source-ao/partners/",
  opportunityRadarEnUrl: "/en/source-ao/radar/",
  privacyUrl: "/privacidade/",
  cookiePolicyUrl: "/cookies/",
  termsUrl: "/termos/",
  aboutUrl: "/empresa/",
  credibilityUrl: "/credibilidade/",
  smartRfqUrl: "/source-ao/smart-rfq/",
  sourceAoRfqUrl: "/source-ao/smart-rfq/",
  sourceAoRfqEnUrl: "/en/source-ao/smart-rfq/",
  constructionUrl: "/construcao/",
  remodelingUrl: "/construcao/#remodelacao",
  facilitiesUrl: "/facilities/",
  projectsUrl: "/estaleiro/",
  worksCatalogueUrl: "/catalogo-obras/",
  supplyUrl: "/supply/",
  businessServicesUrl: "/business-services/",
  businessServicesContactUrl: "/contacto/?service=business",
  businessServicesBookingUrl: "/contacto/?service=business",
  contactFormUrl: "/contacto/",
  contactFormEnUrl: "/en/contact/"
} as const;
export const isPublicProductionBuild = (siteHostname?: string) =>
  import.meta.env.PUBLIC_INDEXING_ENABLED === "true" && siteHostname === "comercialhmatiasps.com";

export type SourceAoRuntimeEnvironment = "preview" | "staging" | "production";

export interface SourceAoRuntimeConfig {
  apiBase: string;
  environment: SourceAoRuntimeEnvironment;
}

/**
 * Selects the SOURCE AO API for the current build.
 * The API hostname may be a dedicated development/staging service; HTTPS is
 * required for every configured endpoint. A missing or invalid API on the
 * official indexed production build is a build error, never a silent fallback.
 */
export function resolveSourceAoRuntime(
  candidateApiBase: string | undefined,
  siteHostname?: string,
): SourceAoRuntimeConfig {
  const productionBuild = isPublicProductionBuild(siteHostname);
  const raw = String(candidateApiBase ?? "").trim();

  if (!raw) {
    if (productionBuild) {
      throw new Error("Production SOURCE AO pages require PUBLIC_SOURCE_AO_API_BASE.");
    }
    return { apiBase: "", environment: "preview" };
  }

  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    if (productionBuild) {
      throw new Error("Production SOURCE AO API base must be a valid HTTPS URL.");
    }
    return { apiBase: "", environment: "preview" };
  }

  const apiHostname = parsed.hostname.toLowerCase();
  const isProductionApi =
    apiHostname === "source-ao-api.matias500-mhf.workers.dev";
  const isStagingApi =
    apiHostname === "source-ao-api-staging.matias500-mhf.workers.dev";
  const allowedEnvironmentApi = productionBuild
    ? isProductionApi
    : isStagingApi;
  const hasUnsafeUrlParts =
    Boolean(parsed.username || parsed.password || parsed.port) ||
    parsed.pathname !== "/" || Boolean(parsed.search || parsed.hash);

  if (
    parsed.protocol !== "https:" ||
    hasUnsafeUrlParts ||
    !allowedEnvironmentApi
  ) {
    if (productionBuild) {
      throw new Error("Production SOURCE AO pages must use a HTTPS production API, never a staging or development API.");
    }
    return { apiBase: "", environment: "preview" };
  }

  return {
    apiBase: parsed.origin,
    environment: productionBuild ? "production" : "staging",
  };
}

export const getContactHref = (isEnglish: boolean, _siteHostname?: string) =>
  isEnglish ? company.contactFormEnUrl : company.contactFormUrl;

export const getContactTarget = (_siteHostname?: string) => undefined;
export const getContactRel = (_siteHostname?: string) => undefined;
export const getBusinessServicesContactHref = (isEnglish: boolean, _siteHostname?: string) =>
  isEnglish ? "/en/contact/?service=business" : "/contacto/?service=business";

export const getBusinessServicesBookingHref = (isEnglish: boolean, _siteHostname?: string) =>
  isEnglish ? "/en/contact/?service=business&request=appointment" : "/contacto/?service=business&request=appointment";
