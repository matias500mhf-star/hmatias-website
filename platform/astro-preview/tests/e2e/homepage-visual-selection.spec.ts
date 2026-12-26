import {expect,test} from "@playwright/test";

test.describe("HMATIAS homepage visual selection",()=>{
  for(const route of [
    {path:"/",lang:"pt-AO",welcome:"BEM-VINDO À HMATIAS",hero:"Interior em construção com alvenaria, tubagens e caixas técnicas embutidas",image:"instalacoes-embutidas-construcao",slogan:"Construímos confiança. Entregamos soluções.",alts:["Retroescavadora","Pavilhões rurais","tubagens"]},
    {path:"/en/",lang:"en",welcome:"WELCOME TO HMATIAS",hero:"Building interior under construction with masonry, pipework and embedded service boxes",image:"instalacoes-embutidas-construcao",slogan:"We build trust. We deliver solutions.",alts:["Backhoe","Completed rural pavilions","embedded service boxes"]},
  ]){
    test("keeps the approved embedded technical-installations cover and exactly three selected project photographs in "+route.lang,async({page})=>{
      const response=await page.goto(route.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang",route.lang);
      await expect(page.locator(".hero-image-wrap img")).toHaveAttribute("alt",route.hero);
      await expect(page.locator(".hero-image-wrap img")).toHaveAttribute("src",new RegExp(route.image,"i"));
      await expect(page.locator("main > .hero + .services")).toHaveCount(1);
      await expect(page.locator(".hero-welcome")).toBeVisible();
      await expect(page.locator(".hero-welcome")).toHaveText(route.welcome);
      await expect(page.locator(".hero-slogan")).toBeVisible();
      await expect(page.locator(".hero-slogan")).toHaveText(route.slogan);
      await expect(page.locator(".footer-slogan")).toHaveText(route.slogan);
      const cards=page.locator(".project-grid .project-card");
      await expect(cards).toHaveCount(3);
      const alts=await cards.locator("img").evaluateAll(images=>images.map(image=>image.getAttribute("alt")||""));
      for(const part of route.alts){
        expect(alts.join(" ")).toMatch(new RegExp(part,"i"));
      }
    });
  }
});
