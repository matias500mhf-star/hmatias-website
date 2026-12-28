import type { ImageMetadata } from "astro";
import sitePreparation from "../../../../images/catalogue/terraplanagem-preparacao-terreno.webp";
import ruralPavilions from "../../../../images/catalogue/pavilhoes-rurais-concluidos.webp";
import embeddedInstallations from "../../../../images/catalogue/instalacoes-embutidas-construcao.webp";
import metalStructureAssembly from "../../../../projeto-2.jpg";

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

/** Four selected records: site preparation, rural pavilions, embedded installations and metal structures. */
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
    category: "Construção · Instalações técnicas",
    categoryEn: "CONSTRUCTION · TECHNICAL INSTALLATIONS",
    title: "Instalações Técnicas Embutidas",
    titleEn: "Embedded Technical Installations",
    description: "Interior de edificação em construção, com tubagens e caixas técnicas integradas nas paredes.",
    descriptionEn: "Interior of a building under construction, with pipework and service boxes integrated into the walls.",
    image: embeddedInstallations,
    alt: "Interior em construção com alvenaria, tubagens e caixas técnicas embutidas",
    altEn: "Building interior under construction with masonry, pipework and embedded service boxes"
  },
  {
    category: "Estruturas metálicas",
    categoryEn: "METAL STRUCTURES",
    title: "Estrutura metálica em montagem",
    titleEn: "Metal structure under assembly",
    description: "Vista panorâmica de uma estrutura metálica em montagem sobre apoios de alvenaria.",
    descriptionEn: "Panoramic view of a metal structure under assembly on masonry supports.",
    image: metalStructureAssembly,
    alt: "Estrutura metálica em fase de montagem sobre apoios de alvenaria",
    altEn: "Metal structure being assembled over masonry supports"
  }
];