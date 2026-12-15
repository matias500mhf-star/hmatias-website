import type { ImageMetadata } from "astro";
import earthworks from "../../../../images/catalogue/terraplanagem-preparacao-terreno.webp";
import ruralPavilions from "../../../../images/catalogue/pavilhoes-rurais-concluidos.webp";
import masonryStructure from "../../../../images/catalogue/alvenaria-elementos-estruturais.webp";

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
    title: "Paredes de alvenaria e elementos estruturais",
    titleEn: "Masonry walls and structural elements",
    description: "Paredes de bloco, vãos e elementos estruturais de betão visíveis numa fase de execução.",
    descriptionEn: "Block walls, openings and concrete structural elements visible during construction.",
    image: masonryStructure,
    alt: "Parede de alvenaria com vãos e elementos estruturais de betão",
    altEn: "Masonry wall with openings and visible concrete structural elements"
  }
];
