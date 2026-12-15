import type { ImageMetadata } from "astro";
import metalPavilion from "../../../../projeto-2.jpg";
import earthworks from "../../../../images/catalogue/terraplanagem-preparacao-terreno.webp";
import roofReplacement from "../../../../images/catalogue/cobertura-metalica-substituicao.webp";
import coveredPavilion from "../../../../projeto-3.jpg";
import masonry from "../../../../projeto-01.jpg";
import glazedFrames from "../../../../images/catalogue/caixilharia-vidro-fumado.webp";

export interface Project {
  category: string;
  title: string;
  description: string;
  image: ImageMetadata;
  alt: string;
}

/**
 * Public portfolio selection is restricted to identifiable, photographic
 * records already present in the repository. Higher-resolution originals
 * are preferred where an older, compressed square crop existed.
 */
export const projects: Project[] = [
  {
    category: "Estruturas metálicas",
    title: "Estrutura metálica de pavilhão",
    description: "Estrutura de cobertura em aço, alvenaria de apoio e zona de execução visíveis durante a montagem.",
    image: metalPavilion,
    alt: "Estrutura metálica de cobertura em fase de montagem sobre alvenaria de apoio"
  },
  {
    category: "Infraestrutura",
    title: "Movimentação e regularização de terreno",
    description: "Equipamento de movimentação de terras sobre terreno natural, com material escavado e superfície regularizada visíveis.",
    image: earthworks,
    alt: "Equipamento de movimentação de terras num terreno natural"
  },
  {
    category: "Coberturas · Manutenção",
    title: "Substituição de chapas de cobertura",
    description: "Chapas perfiladas novas junto a chapas existentes numa cobertura em intervenção.",
    image: roofReplacement,
    alt: "Chapas perfiladas novas junto a chapas existentes numa cobertura em intervenção"
  },
  {
    category: "Estruturas cobertas",
    title: "Pavilhão com cobertura metálica",
    description: "Pavilhão alongado com cobertura metálica, alvenaria lateral e materiais de construção visíveis na área exterior.",
    image: coveredPavilion,
    alt: "Pavilhão alongado com cobertura metálica e alvenaria lateral durante a execução"
  },
  {
    category: "Alvenaria e estrutura",
    title: "Execução de alvenaria e vãos",
    description: "Paredes de alvenaria e vãos em fase de execução, com andaimes e área de trabalho visíveis.",
    image: masonry,
    alt: "Paredes de alvenaria e vãos em execução num estaleiro de construção"
  },
  {
    category: "Caixilharia e envidraçados",
    title: "Caixilharia com vidro fumado",
    description: "Conjunto de vãos envidraçados com perfis claros e painéis de vidro fumado instalados em fachada.",
    image: glazedFrames,
    alt: "Caixilharia de perfis claros com painéis de vidro fumado numa fachada"
  }
];
