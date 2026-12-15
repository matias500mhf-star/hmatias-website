import type { ImageMetadata } from "astro";
import earthworks from "../../../../images/catalogue/terraplanagem-preparacao-terreno.webp";
import ruralPavilions from "../../../../images/catalogue/pavilhoes-rurais-concluidos.webp";
import embeddedInstallations from "../../../../images/catalogue/instalacoes-embutidas-construcao.webp";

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

/**
 * Homepage selection reviewed against the original repository images:
 * earthworks, metal-roofed buildings and masonry/structural elements.
 * Captions describe visible content only and do not add unverified project data.
 */
export const projects: Project[] = [
  {
    category: "Infraestrutura",
    categoryEn: "INFRASTRUCTURE",
    title: "Movimentação e preparação de terreno",
    titleEn: "Earthmoving and site preparation",
    description: "Equipamento de movimentação de terras numa área de terreno natural.",
    descriptionEn: "Earthmoving equipment working on a natural-ground site.",
    image: earthworks,
    alt: "Equipamento de movimentação de terras numa área de terreno natural",
    altEn: "Earthmoving equipment on a natural-ground worksite"
  },
  {
    category: "Construção industrial e rural",
    categoryEn: "INDUSTRIAL AND RURAL BUILDINGS",
    title: "Pavilhões com cobertura metálica",
    titleEn: "Buildings with metal roofing",
    description: "Dois pavilhões alongados com cobertura metálica e laterais parcialmente abertas.",
    descriptionEn: "Two long buildings with metal roofing and partially open sides.",
    image: ruralPavilions,
    alt: "Dois pavilhões alongados com cobertura metálica e laterais parcialmente abertas",
    altEn: "Two long buildings with metal roofing and partially open sides"
  },
  {
    category: "Construção civil",
    categoryEn: "CIVIL CONSTRUCTION",
    title: "Instalações embutidas e alvenaria em execução",
    titleEn: "Embedded installations and masonry in progress",
    description: "Interior com paredes de bloco, vãos e condutas de instalações embutidas visíveis.",
    descriptionEn: "An interior with block walls, openings and visible embedded service conduits.",
    image: embeddedInstallations,
    alt: "Interior em construção com paredes de bloco, vãos e condutas de instalações embutidas",
    altEn: "Interior under construction with block walls, openings and embedded service conduits"
  }
];
