import {expect,test} from "@playwright/test";

test.describe("HMATIAS homepage visual selection",()=>{
  for(const route of [
    {path:"/",lang:"pt-AO",welcome:"HMATIAS · ANGOLA",hero:"Vista panorâmica de uma estrutura metálica em montagem sobre apoios de alvenaria",image:"projeto-2",alts:["Retroescavadora","Pavilhões rurais","tubagens"]},
    {path:"/en/",lang:"en",welcome:"HMATIAS · ANGOLA",hero:"Panoramic view of a metal structure under assembly on masonry supports",image:"projeto-2",alts:["Backhoe","Completed rural pavilions","embedded service boxes"]},
  ]){
    test("keeps the approved metal-structure cover and exactly three selected project photographs in "+route.lang,async({page})=>{
      const response=await page.goto(route.path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang",route.lang);
      await expect(page.locator(".hero-image-wrap img")).toHaveAttribute("alt",route.hero);
      await expect(page.locator(".hero-image-wrap img")).toHaveAttribute("src",new RegExp(route.image,"i"));
      await expect(page.locator("main > .hero + .home-intro")).toHaveCount(1);
      await expect(page.locator("main > .home-proof-strip + .services")).toHaveCount(1);
      await expect(page.locator(".hero-welcome")).toBeVisible();
      await expect(page.locator(".hero-welcome")).toHaveText(route.welcome);
      await expect(page.locator(".hero-slogan")).toHaveCount(0);
      await expect(page.locator(".footer-slogan")).toHaveCount(0);
      const cards=page.locator(".project-grid .project-card");
      await expect(cards).toHaveCount(3);
      const alts=await cards.locator("img").evaluateAll(images=>images.map(image=>image.getAttribute("alt")||""));
      for(const part of route.alts){
        expect(alts.join(" ")).toMatch(new RegExp(part,"i"));
      }
    });
  }
});
