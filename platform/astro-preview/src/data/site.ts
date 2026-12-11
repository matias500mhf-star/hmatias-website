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
    title: "Construção e remodelação",
    description: "Obras · Infraestruturas · Pavimentos · Acabamentos",
    href: "/construcao/",
    icon: "building"
  },
  {
    number: "02",
    title: "Facilities e manutenção",
    description: "Manutenção de instalações · Limpeza · Apoio operacional",
    href: "/facilities/",
    icon: "maintenance"
  },
  {
    number: "03",
    title: "Fornecimento e procurement",
    description: "Consulta ao mercado · Materiais · Consumíveis · Equipamentos",
    href: "/supply/",
    icon: "supply"
  },
  {
    number: "04",
    title: "Serviços empresariais",
    description: "Apoio administrativo · Documentação · Serviços empresariais",
    href: "/business-services/",
    icon: "business"
  }
];

export const company = {
  name: "HMATIAS - PRESTAÇÃO DE SERVIÇOS, (SU), LDA",
  legalName: "HMATIAS - PRESTAÇÃO DE SERVIÇOS, (SU), LDA",
  phone: "+244 948 806 673",
  telephoneUri: "tel:+244948806673",
  whatsappUri: "https://wa.me/244948806673",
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
  businessServicesContactUrl: "https://comercialhmatiasps.com/servicos-administrativos.html#contacto-business",
  businessServicesBookingUrl: "https://comercialhmatiasps.com/agendamento.html",
  contactFormUrl: "https://comercialhmatiasps.com/#contacto",
  contactFormEnUrl: "https://comercialhmatiasps.com/en.html#contact"
} as const;
const explicitSiteUrl = String(process.env.ASTRO_SITE_URL ?? process.env.ASTRO_PREVIEW_SITE_URL ?? "").trim();
const netlifyHost = String(process.env.DEPLOY_PRIME_URL ?? process.env.URL ?? "").trim();
const vercelHost = String(
  process.env.VERCEL_ENV === "production"
    ? process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL ?? ""
    : process.env.VERCEL_URL ?? ""
).trim();
const configuredSiteHost = explicitSiteUrl
  ? new URL(explicitSiteUrl).hostname
  : netlifyHost
    ? new URL(netlifyHost.startsWith("https://") ? netlifyHost : `https://${netlifyHost}`).hostname
    : vercelHost
      ? new URL(/^[a-z][a-z\\d+.-]*:\\/\\//i.test(vercelHost) ? vercelHost : `https://${vercelHost}`).hostname
      : "hmatias-astro-preview.onrender.com";

export const isPublicProductionBuild = process.env.PUBLIC_INDEXING_ENABLED === "true"
  && configuredSiteHost === "comercialhmatiasps.com";

export const getContactHref = (isEnglish: boolean) => {
  if (isPublicProductionBuild) {
    return isEnglish ? company.contactFormEnUrl : company.contactFormUrl;
  }
  const subject = isEnglish ? "Service enquiry - HMATIAS" : "Pedido de informação - HMATIAS";
  return `mailto:${company.commercialEmail}?subject=${encodeURIComponent(subject)}`;
};

export const getContactTarget = () => isPublicProductionBuild ? "_blank" : undefined;
export const getContactRel = () => isPublicProductionBuild ? "noopener noreferrer" : undefined;
