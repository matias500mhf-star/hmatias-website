import type { ImageMetadata } from "astro";
import earthworks from "../../../../images/catalogue/terraplanagem-preparacao-terreno.webp";
import roofReplacement from "../../../../images/catalogue/cobertura-metalica-substituicao.webp";
import masonry from "../../../../projeto-01.jpg";

export interface Project {
  category: string;
  title: string;
  description: string;
  image: ImageMetadata;
  alt: string;
}

/**
 * A short, balanced homepage selection: three distinct areas of work.
 * The lead metal-structure photograph is reserved for the hero to avoid
 * repeating the same subject in the gallery.
 */
export const projects: Project[] = [
  {
    category: "Infraestrutura",
    title: "Movimentação e preparação de terreno",
    description: "Trabalhos de movimentação de terras e preparação da área de intervenção.",
    image: earthworks,
    alt: "Equipamento de movimentação de terras numa área de terreno natural"
  },
  {
    category: "Coberturas e manutenção",
    title: "Intervenção em cobertura metálica",
    description: "Substituição localizada de chapas perfiladas numa cobertura existente.",
    image: roofReplacement,
    alt: "Chapas perfiladas novas colocadas junto às chapas existentes numa cobertura em intervenção"
  },
  {
    category: "Construção civil",
    title: "Alvenaria e execução de vãos",
    description: "Execução de paredes em alvenaria e preparação de vãos numa frente de obra.",
    image: masonry,
    alt: "Paredes de alvenaria e vãos em execução num estaleiro de construção"
  }
];
