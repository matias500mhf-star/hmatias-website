import type { ImageMetadata } from "astro";
import sitePreparation from "../../../../images/catalogue/terraplanagem-preparacao-terreno.webp";
import ruralPavilions from "../../../../images/catalogue/pavilhoes-rurais-concluidos.webp";
import metalStructure from "../../../../projeto-2.jpg";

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

/** Three selected supporting records: site preparation, rural pavilions and metal-structure assembly. Embedded technical installations are used as the homepage hero. */
export const projects: Project[] = [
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
    category: "Construção industrial e rural",
    categoryEn: "INDUSTRIAL AND RURAL BUILDINGS",
    title: "Pavilhões com Cobertura Metálica",
    titleEn: "Rural Pavilions with Metal Roofing",
    description: "Vista exterior de pavilhões concluídos, com cobertura metálica e áreas laterais ventiladas.",
    descriptionEn: "Exterior view of completed pavilions with metal roofing and ventilated side areas.",
    image: ruralPavilions,
    alt: "Pavilhões rurais concluídos com cobertura metálica e áreas laterais ventiladas",
    altEn: "Completed rural pavilions with metal roofing and ventilated side areas"
  },
  {
    category: "Estrutura metálica · Montagem",
    categoryEn: "METAL STRUCTURE · ASSEMBLY",
    title: "Montagem de Estrutura Metálica",
    titleEn: "Metal Structure Assembly",
    description: "Vista panorâmica da estrutura metálica durante a fase de montagem, com apoios de alvenaria visíveis.",
    descriptionEn: "Panoramic view of a metal structure during assembly, with masonry supports visible.",
    image: metalStructure,
    alt: "Vista panorâmica de uma estrutura metálica em montagem sobre apoios de alvenaria",
    altEn: "Panoramic view of a metal structure being assembled over masonry supports"
  },
];