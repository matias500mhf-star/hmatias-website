import type { ImageMetadata } from "astro";
import metalHall from "../../../../images/catalogue/galpao-estrutura-metalica.webp";
import sitePreparation from "../../../../images/catalogue/terraplanagem-preparacao-terreno.webp";
import roofReplacement from "../../../../images/catalogue/cobertura-metalica-substituicao.webp";
import ruralPavilions from "../../../../images/catalogue/pavilhoes-rurais-concluidos.webp";

export interface Project {
  category: string;
  categoryEn: string;
  title: string;
  titleEn: string;
  description: string;
  descriptionEn: string;
  image: ImageMetadata;
  alt: string;
  altEn: string;
}

/** Restores the four original homepage photographs. New uploads remain in the works catalogue only. */
export const projects: Project[] = [
  {
    category: "Construção industrial e rural",
    categoryEn: "INDUSTRIAL AND RURAL BUILDINGS",
    title: "Galpão com Estrutura Metálica",
    titleEn: "Building with a Metal Structure",
    description: "Montagem de estrutura metálica, cobertura e fechamentos em chapa, com alvenaria de apoio.",
    descriptionEn: "Installation of a metal structure, roof and sheet cladding, with supporting masonry.",
    image: metalHall,
    alt: "Galpão com estrutura metálica, cobertura e fechamentos em chapa",
    altEn: "Industrial building with a metal frame, roof and sheet cladding"
  },
  {
    category: "Infraestrutura",
    categoryEn: "INFRASTRUCTURE",
    title: "Preparação de Terreno",
    titleEn: "Site Preparation",
    description: "Mobilização de retroescavadora para movimentação de terras e regularização inicial do terreno.",
    descriptionEn: "Backhoe mobilisation for earthmoving and initial site levelling.",
    image: sitePreparation,
    alt: "Retroescavadora em preparação e regularização de terreno",
    altEn: "Backhoe preparing and levelling a construction site"
  },
  {
    category: "Coberturas · Manutenção",
    categoryEn: "ROOFING · MAINTENANCE",
    title: "Substituição de Cobertura Metálica",
    titleEn: "Metal Roof Replacement",
    description: "Substituição localizada de chapas de cobertura, com fixação mecânica e integração com a cobertura existente.",
    descriptionEn: "Localised replacement of roof sheets with mechanical fixings and integration into the existing roof.",
    image: roofReplacement,
    alt: "Substituição parcial de cobertura metálica com novas chapas perfiladas",
    altEn: "Partial replacement of a metal roof with new profiled sheets"
  },
  {
    category: "Construção industrial e rural",
    categoryEn: "INDUSTRIAL AND RURAL BUILDINGS",
    title: "Pavilhões Rurais Concluídos",
    titleEn: "Completed Rural Pavilions",
    description: "Vista exterior de pavilhões concluídos, com cobertura metálica e áreas laterais ventiladas.",
    descriptionEn: "Exterior view of completed pavilions with metal roofing and ventilated side areas.",
    image: ruralPavilions,
    alt: "Pavilhões rurais concluídos com cobertura metálica e áreas laterais ventiladas",
    altEn: "Completed rural pavilions with metal roofing and ventilated side areas"
  }
];
