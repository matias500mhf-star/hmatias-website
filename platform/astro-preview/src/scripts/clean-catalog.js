(()=>{
const TAURUS_IMAGE='images/products/taurus-pine-gel-t563p-official.jpg?v=20261009';
const categories={kitchen:['Cozinha','Kitchen Care'],general:['Multiuso e desinfeção','General Purpose'],washroom:['Casas de banho e higiene','Washroom Care'],fabric:['Lavandaria, tecidos e ambiente','Fabric & Air Care'],vehicle:['Automóvel','Vehicle Care'],maintenance:['Manutenção, piscinas e drenagem','Maintenance, Pool & Drain'],floor:['Pisos e carpetes','Floor Care']};
const p=(name,code,cat,pt,en,sizes)=>({name,code,cat,pt,en,sizes});
const products=[
p('Bundu Lodge','T215','kitchen','Detergente concentrado para lavagem manual da loiça, com citronela para ajudar a afastar moscas e outros insectos; sem perfumes, corantes ou fosfatos.','Natural concentrated dishwashing liquid with citronella to help keep flies and other insects at bay; free from perfumes, colourants and phosphates.','5L | 25L'),
p('Tauradish','T415','kitchen','Líquido concentrado para lavagem manual da loiça, fragrância de limão e sem fosfatos.','Concentrated hand dishwashing liquid with lemon fragrance, phosphate free.','500ml | 750ml | 5L | 25L'),
p('Dish Ninja','T518','kitchen','Líquido antimicrobiano para loiça, eficaz mesmo em água fria.','Anti-microbial dishwashing liquid that works even in cold water.','750ml | 3L | 5L | 25L'),
p('Biodish','T315','kitchen','Líquido económico para loiça, fragrância de limão e sem fosfatos.','Economical dishwashing liquid with lemon fragrance, phosphate free.','500ml | 750ml | 5L | 25L'),
p('Taurasparkle','T416','kitchen','Líquido para loiça de elevada economia, sem fragrância e fosfatos.','Highly economical dishwashing liquid, fragrance and phosphate free.','5L | 25L'),
p('Machine Dishwasher Powder','T720','kitchen','Detergente de baixa espuma para máquinas de lavar loiça e aplicações de pressão.','Low-foam machine dishwasher powder also suitable for pressure-cleaning applications.','5kg | 25kg'),
p('Chlorinated Machine Dishwasher Liquid','T815','kitchen','Detergente industrial de baixa espuma com cloro para manchas alimentares difíceis.','Low-foam heavy-duty detergent with chlorine for stubborn food stains.','5L | 25L'),
p('Rinse Aid','T718','kitchen','Abrilhantador que reduz marcas e acelera a secagem.','Rinse aid that prevents streaking and spotting and shortens drying time.','1L | 5L | 25L'),
p('Industrial Vinegar','03-150','kitchen','Produto multiuso não tóxico para depósitos minerais, odores e limpeza de máquinas.','Non-toxic multipurpose chemical for mineral deposits, odours and machine cleaning.','5L | 25L'),
p('Shabba Delight','T517','kitchen','Limpador de forno e grelha de utilização simples, sem necessidade de pré-aquecimento.','User-friendly oven and grill cleaner that can be used without preheating.','500ml | 1L | 5L | 25L'),
p('Tauroven','T417','kitchen','Limpador pesado para fornos, grelhas e depósitos de gordura endurecida.','Heavy-duty oven and grill cleaner for hardened grease and fatty deposits.','1L | 5L | 25L'),
p('Taura Scoura','T401','kitchen','Pó de limpeza abrasivo (“Scouring Powder”) para remover sujidade aderente em superfícies adequadas; confirmar instruções da embalagem.','Abrasive scouring powder for stuck-on dirt on suitable surfaces; confirm the instructions on the packaging.','750g | 5kg'),
p('Handi Clean Lemon','T611','general','Creme de limpeza com fragrância de limão para banheiras, azulejos, panelas e fornos.','Cream cleaner with lemon fragrance for baths, tiles, pots and ovens.','500ml | 750ml | 5L | 25L'),
p('Mitsuki','T452','general','Desincrustante multiuso sem lixívia, amoníaco, fosfatos ou solventes.','Multipurpose limescale remover free of bleach, ammonia, phosphates and solvents.','500ml | 3L | 5L | 25L'),
p('Pine Gel','T563P','general','Gel de limpeza multiuso com ação germicida; elimina sujidade, manchas e odores.','All-purpose cleaning gel with germicidal action; eliminates dirt, stains and odours.','500g | 1kg | 5kg | 20kg'),
p('Super 8','T419','general','Limpador multiuso de alta resistência para óleo, tinta, cera, gordura e sujidade.','Heavy-duty all-purpose cleaner for oil, ink, wax, grease, soil and dirt.','500ml | 5L | 25L'),
p('Green Lemon','T772','general','Limpador líquido para revestimentos de piso e superfícies duras.','Highly effective liquid cleaner for floor coverings and hard surfaces.','1L | 3L | 5L | 25L'),
p("St Anna’s",'T418','general','Detergente neutro multiuso adequado para materiais e acabamentos sensíveis.','Multipurpose neutral detergent suitable for sensitive materials and finishes.','5L | 25L'),
p('Cleanall','T616','general','Limpador económico pronto a usar.','Highly economical ready-to-use cleaner.','5L | 25L'),
p('Clear Views','T749','general','Limpador concentrado e de secagem rápida para vidros.','Concentrated quick-drying window cleaner.','500ml | 750ml | 5L | 25L'),
p('Blue Skies','T849','general','Limpador de vidros pronto a usar e sem amoníaco.','Ready-to-use ammonia-free window cleaner.','500ml | 5L | 25L'),
p('Tauracidal','T466','general','Desinfetante, limpador e desodorizante concentrado; indicado pelo fabricante para áreas de manipulação de alimentos.','Concentrated disinfectant, cleaner and deodoriser; manufacturer indicates suitability for food-handling areas.','1L | 5L | 25L'),
p('Tauratol','T463P','general','Desinfetante e limpador multiuso com fragrância de pinho.','General-purpose disinfectant and cleaner with pine fragrance.','500ml | 1L | 5L | 25L'),
p('Anti-Mould','T467','general','Produto para bolor, algas, bactérias e fungos.','Cleaner for mould, algae, bacteria and fungi.','500ml | 5L | 25L'),
p('Active Blue','T566','general','Desinfetante e limpador com fragrância floral fresca.','Disinfectant and cleaner with a fresh floral fragrance.','500ml | 3L | 5L | 25L'),
p('Liquidator','T929','general','Desinfetante de superfícies pronto a usar e de evaporação rápida.','Ready-to-use quick-evaporating surface disinfectant.','5L | 25L'),
p('Taurbleach','T438','general','Produto para higienização, remoção de bolor e branqueamento de tecidos brancos.','Sanitising product for mildew removal and whitening white fabrics.','750ml | 5L | 25L'),
p('Thick Bleach','T538','general','Lixívia espessa para maior tempo de contacto e menor salpico.','Thick bleach formula for longer surface contact time and less splashing.','750ml | 5L | 25L'),
p('Liquid Hand Soap','T426','washroom','Sabão líquido de mãos sem fragrância, indicado para fossas sépticas e drenos franceses.','Fragrance-free hand soap suitable for septic tanks and French drains.','5L | 25L'),
p('Lavender Hand Soap','T427','washroom','Sabão de mãos com fragrância de lavanda.','Lavender-fragranced hand soap.','5L | 25L'),
p('Tauraseptic','T428','washroom','Sabão antimicrobiano de mãos com fragrância de maçã.','Anti-microbial hand soap with apple fragrance.','500ml | 5L | 25L'),
p('Tauraseptic Clear','T429','washroom','Sabão antimicrobiano sem cor e sem fragrância para ambientes que exigem maior neutralidade.','Colour- and fragrance-free anti-microbial hand soap.','5L | 25L'),
p('Super Gold','T422','washroom','Creme de limpeza de mãos com lanolina.','Cream hand cleaner containing lanolin.','500g | 1kg | 5kg | 20kg'),
p('Nu Grid','T423','washroom','Limpador abrasivo de mãos para gordura, óleo, tinta e alcatrão.','Abrasive hand cleaner for grease, oil, paint and tar.','500g | 1kg | 5kg | 20kg'),
p('Pearl Shower Gel','24-SOAP','washroom','Gel 2-em-1 para banho e cabelo, com fragrância fresca.','2-in-1 shower gel and shampoo with fresh fragrance.','5L | 25L'),
p('Magic Touch','T529','washroom','Desinfetante de mãos à base de 70% de álcool, de secagem rápida.','70% alcohol-based quick-drying hand sanitiser.','500ml | 3L | 5L | 25L'),
p('Liquisan Plus','T729','washroom','Desinfetante líquido para mãos e superfícies.','Liquid sanitiser for hands and surfaces.','150ml | 500ml | 3L | 5L | 25L'),
p('Liquiglove','T629','washroom','Gel desinfetante de mãos sem fragrância.','Fragrance-free gel hand sanitiser.','5L | 25L'),
p('Taurinal','T461','washroom','Limpador de sanitas e urinóis, indicado para fossas sépticas.','Toilet bowl and urinal cleaner suitable for septic tanks.','1L | 5L | 25L'),
p('Taurpine','T462','washroom','Limpador de sanitas e urinóis com desinfetante, também para descalcificação de azulejos.','Toilet and urinal cleaner with disinfectant; also descales bathroom tiles.','1L | 5L | 25L'),
p('Green Dream Bathroom Vision','T763P','washroom','Limpador líquido espesso para superfícies de casa de banho.','Thick liquid bathroom surface cleaner.','750ml | 5L | 25L'),
p('Fantabulous','T608','fabric','Pó de lavagem de baixa espuma reforçado com enzimas para manchas difíceis.','Enzyme-enhanced low-foam laundry powder for tough stains.','5kg | 25kg'),
p('Flutterby Laundry Detergent','T510','fabric','Detergente líquido de roupa com fragrância fresca para óleos corporais e suor.','Fresh-scent liquid laundry detergent for trapped body oils and sweat.','5L | 25L'),
p('Easy Wash','T410','fabric','Pó de lavagem económico de baixa espuma para máquinas domésticas e comerciais.','Economical low-foam laundry powder for domestic and commercial machines.','5kg | 25kg'),
p('Power Bright','T408','fabric','Pó concentrado de baixa espuma para máquina, sem fragrância.','Concentrated low-foam machine washing powder, fragrance free.','5kg | 12.5kg | 25kg'),
p('Power Bright Apple','T808','fabric','Pó concentrado de baixa espuma com fragrância de maçã.','Concentrated low-foam machine washing powder with apple fragrance.','5kg | 25kg'),
p('Hypawash','T409','fabric','Pó de alta espuma para lavagem manual e máquinas twin-tub.','High-foam powder for hand washing and twin-tub machines.','5kg | 10kg'),
p('High Foam Hand Wash','T509','fabric','Pó de lavagem de alta espuma e elevada economia.','Highly economical high-foam washing powder.','5kg | 10kg | 25kg'),
p('Yummy Citrus','T395','fabric','Ambientador cítrico concentrado, diluível para utilização em spray.','Concentrated citrus air freshener that can be diluted for spray use.','500ml | 5L | 25L'),
p('Cherry Air Freshener','T400','fabric','Ambientador pronto a usar com fragrância de cereja.','Ready-to-use air freshener with cherry fragrance.','1L | 5L | 25L'),
p('Bio-Organic Odour Killer','15-BDI','fabric','Neutralizador enzimático de odores para caixotes, odores de animais, carpetes húmidas e resíduos.','Enzyme-based odour neutraliser for bins, pet odours, wet carpets and waste.','500ml | 5L'),
p('Flutterby Fabric Softener','T547','fabric','Amaciador ultracondicionante com fragrância duradoura.','Ultra-conditioning fabric softener with long-lasting fresh scent.','5L | 25L'),
p('Bunny Soft','T747','fabric','Amaciador pronto a usar com fragrância de kiwi.','Ready-to-use fabric softener with kiwi scent.','5L | 25L'),
p('Flower Power','T433','fabric','Removedor de manchas e desengordurante sem solventes nem lixívia.','Environmentally friendly spot remover and degreaser with no solvents or bleach.','500g | 1kg | 5kg | 20kg'),
p('Double D','T650','fabric','Pré-lavagem para fatos-macaco e roupa industrial com gordura e óleo.','Presoak for overalls and industrial clothing with grease and oil.','1L | 5L | 25L'),
p('Car Wash Red','T446','vehicle','Champô automóvel multiuso; variante verde disponível como T445.','General-purpose car wash; green variant available as T445.','500ml | 1L | 3L | 5L | 25L'),
p('Happy Car','T556','vehicle','Combinação detergente e cera para acabamento brilhante.','Car detergent and wax combination for a glossy finish.','1L | 5L | 25L'),
p('Fleet Wash','T550','vehicle','Lavagem suave para frotas, equipamentos, camiões e reboques.','Mild wash for fleets, equipment, trucks and trailers.','5L | 25L'),
p('TNT','T450','vehicle','Lavagem pesada para camiões e reboques.','Heavy-duty truck and trailer wash.','1L | 5L | 25L'),
p('Silprolease','76-D02','vehicle','Protege borracha, vinil e plásticos com acabamento brilhante.','Protects rubber, vinyl and plastics with a glossy finish.','1L | 5L | 25L'),
p('Silprolease Citrus','76-D01','vehicle','Rejuvenesce borracha, vinil e plástico com acabamento mate e fragrância de limão.','Rejuvenates rubber, vinyl and plastics with a matt lemon-scented finish.','500ml | 1L | 5L | 25L'),
p('Black Tyre Polish','20-1307','vehicle','Polidor para pneus e para-choques, disponível em líquido ou pasta.','Tyre and bumper polish available as liquid or paste.','5L'),
p('Tyre Gloss','T449','vehicle','Abrilhantador líquido para pneus.','Liquid tyre dressing.','5L | 25L'),
p('Tar Remover','T534','vehicle','Remove alcatrão, adesivo e resíduos secos em veículos e oficinas.','Removes tar, adhesive and dried-on residues from vehicles and workshops.','5L | 25L'),
p('Cream Tar Remover','T634','vehicle','Removedor cremoso de alcatrão e adesivos, adere a superfícies verticais.','Cream tar and adhesive remover that clings to vertical surfaces.','1kg | 5kg'),
p('Tyre Glide','T448','vehicle','Lubrificante para paredes de pneus durante montagem e desmontagem.','Lubricant for tyre walls during rim changes.','5L | 25L'),
p('SafetySolv','T432','vehicle','Limpador aquoso para aplicação manual ou por lavadora de pressão.','Aqua-based cleaner for manual or pressure-washer use.','500ml | 1L | 5L | 25L'),
p('Solvent Based Engine Cleaner','T431/8','vehicle','Limpador pesado para depósitos severos e remoção de alcatrão.','Heavy-duty engine cleaner for severe deposits and tar removal.','5L | 25L'),
p('Triple Four','T444','vehicle','Limpador pesado diluível, também indicado como limpador de porões.','Heavy-duty dilutable cleaner, also suitable as a bilge cleaner.','5L | 25L'),
p('Tauralum','T412','maintenance','Limpador de alumínio e aço inoxidável para manchas, oxidação e descoloração.','Aluminium and stainless-steel cleaner for stains, oxidation and discolouration.','500ml | 1L | 5L | 25L'),
p('Treat','T454','maintenance','Removedor pesado de ferrugem e incrustações.','Heavy-duty rust and scale remover.','1L | 5L | 25L'),
p('Taurment','T456','maintenance','Limpador de tijolo e removedor de cimento, resíduos de obra e algas.','Brick cleaner and cement remover for grout smears, construction dirt and algae.','1L | 5L | 25L'),
p('Penet Oil','22-512','maintenance','Óleo penetrante de ação rápida para lubrificação e prevenção de ferrugem.','Fast-acting penetrating oil that lubricates and helps prevent rust.','500ml'),
p('Teak Oil','20-1505','maintenance','Óleo mineral refinado para tratamento de madeira, transparente ou vermelho.','Highly refined mineral oil for wood treatment, clear or red.','5L | 20L'),
p('Anti-Seize Copper Paste','22-734','maintenance','Pasta de cobre para montagem de roscas e facilitar desmontagem.','Copper paste for threaded assembly and easier disassembly.','500g'),
p('Battery Water','03-008','maintenance','Água desionizada de elevada pureza para baterias e aplicações industriais.','High-purity deionised water for batteries and industrial applications.','750ml | 5L | 25L'),
p('Battery Acid','03-004','maintenance','Ácido para baterias recarregáveis de chumbo-ácido.','Acid for rechargeable lead-acid batteries.','1L | 31.5kg'),
p('Pool Acid','03-048','maintenance','Ácido clorídrico para manutenção ou ajuste do pH de piscinas.','Hydrochloric acid for maintaining or adjusting pool pH.','5L | 28.5kg'),
p('HTH','15-HTH','maintenance','Cloro granulado para controlo de bactérias e algas em piscinas.','Granular chlorine for bacteria control and algae management in pools.','4kg | 5kg | 15kg | 25kg'),
p('Easy Flow','T503','maintenance','Limpador líquido de drenos para uso interior e exterior.','Liquid drain cleaner for indoor and outdoor drains.','1L | 3L | 5L | 25L'),
p('Free Flow','T603','maintenance','Desentupidor de força máxima para drenos exteriores.','Maximum-strength drain opener for outdoor drains.','1L'),
p('Taurdrain','T464','maintenance','Desentupidor granulado para óleo, gordura e cabelos.','Granular drain cleaner for oil, grease and hair clumps.','1kg | 5kg | 20kg'),
p('Bioflow','15-B03','maintenance','Tratamento para gordura, resíduos orgânicos, caixas de gordura e drenos.','Treatment for grease, organic residue, grease traps and drains.','500ml | 1L | 5L | 25L'),
p('Breakdown','15-B01','maintenance','Tratamento enzimático para resíduos orgânicos, fossas sépticas e latrinas.','Enzyme treatment for organic waste, septic tanks and pit latrines.','500ml | 1L | 5L | 25L'),
p('Taurasan Blue','T465','maintenance','Detergente e liquefator para sanitários portáteis/químicos.','Detergent and liquefier for portable and chemical toilets.','1L | 5L | 25L'),
p('Chemtreat','15-BIOCHEM','maintenance','Dispersante enzimático pronto a usar para sanitários portáteis e tanques de retenção.','Ready-to-use enzyme dispersant for portable toilets and holding tanks.','5L | 25L'),
p('Floor Fresh Lavender','T470','floor','Limpador para pisos duros, também utilizável em carpetes.','Cleaner for hard floors, also suitable for carpets.','500ml | 1L | 5L | 25L'),
p('Low Foam Neutral Detergent','T505','floor','Detergente neutro de baixa espuma para uso manual ou máquinas de limpeza de piso.','Low-foam neutral detergent for manual use or floor scrubbers.','5L | 25L'),
p('Taurdegreaser','T434','floor','Desengordurante para óleo e gordura em betão e pavimentos intertravados.','Degreaser for oil and fat on concrete and interlocks.','5L | 25L'),
p('Floor Degreasing Powder','T430','floor','Pó para remoção intensiva de óleo, gordura e sujidade de pisos.','Powder for intensive removal of oil, grease and dirt from floors.','1kg | 5kg | 25kg'),
p('Carpet Glow','T406','floor','Champô concentrado de baixa espuma para carpetes e máquinas de extração.','Concentrated low-foam carpet shampoo for spray-extraction machines.','500ml | 1L | 5L | 25L'),
p('Lemon Breeze','T605','floor','Limpador de baixa espuma para pisos e carpetes.','Low-foam cleaner for floors and carpets.','500ml | 1L | 5L | 25L'),
p('Taurafloor','T499','floor','Polidor macio antiderrapante para pisos de vinil e plástico de tráfego médio.','Soft non-slip polish for vinyl and plastic medium-traffic floors.','1L | 5L | 25L'),
p('Mirror Floor','T1000','floor','Revestimento polimérico duro antiderrapante para pisos de alto tráfego.','Hard non-slip polymer dressing for high-traffic floors.','1L | 5L | 25L'),
p('Ultra Polish','T2000','floor','Revestimento polimérico resistente a riscos com brilho elevado e longa duração.','Scuff-resistant high-gloss polymer floor dressing.','5L | 25L'),
p('Liquid Wax Polish','20-1100','floor','Polidor líquido para pisos duros como madeira e pedra natural.','Liquid polish for hard floors such as wood and natural stone.','5L | 25L'),
p('White Wax Polish','20-1305','floor','Polidor para pisos de cimento e madeira, também disponível com lavanda.','Polish for cement and wood floors, also available with lavender fragrance.','5kg'),
p('UV Resistant Sealer','T3000','floor','Selante/base para pisos exteriores, disponível mate ou brilhante.','Sealer/base coat for outdoor floors, available matt or gloss.','1L | 5L'),
p('Taurastrip Blue','T598','floor','Decapante para remover cera e polimento antigos; também atua como limpador alcalino pesado.','Floor stripper for old wax and polish; also a heavy-duty alkaline cleaner.','1L | 5L | 25L'),
p('Wax Off','T498','floor','Decapante pesado para cera, cola e adesivos antigos.','Heavy-duty floor stripper for old wax, glue and adhesives.','5L | 25L')
];
window.HMATIAS_CLEAN_PRODUCTS=products;
const en=(document.documentElement.lang||'').toLowerCase().startsWith('en');
const img=document.querySelector('[data-taurus-image]');if(img)img.src=TAURUS_IMAGE;
const root=document.querySelector('#clean-catalog-results');
const tabs=document.querySelector('#clean-catalog-tabs');
const search=document.querySelector('#clean-catalog-search');
const count=document.querySelector('#clean-catalog-count');
const select=document.querySelector('#clean-product');
if(select){const existing=new Set([...select.options].map(o=>o.value));products.forEach(x=>{const label=`${x.name} ${x.code}`;if(!existing.has(label)){const o=document.createElement('option');o.value=label;o.textContent=label;select.appendChild(o)}})}
let active='all';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderTabs(){
  if(!tabs)return;
  const all=en?'All':'Todos';
  tabs.innerHTML=`<button type="button" class="active" data-cat="all" aria-pressed="true">${all}</button>`+
    Object.entries(categories).map(([k,v])=>`<button type="button" data-cat="${k}" aria-pressed="false">${esc(v[en?1:0])}</button>`).join('');
  tabs.addEventListener('click',e=>{
    const b=e.target.closest('button[data-cat]');
    if(!b)return;
    active=b.dataset.cat;
    tabs.querySelectorAll('button').forEach(x=>{
      const selected=x===b;
      x.classList.toggle('active',selected);
      x.setAttribute('aria-pressed',String(selected));
    });
    render();
  });
}
function render(){if(!root)return;const term=(search?.value||'').trim().toLowerCase();const rows=products.filter(x=>(active==='all'||x.cat===active)&&(!term||`${x.name} ${x.code} ${x.pt} ${x.en} ${x.sizes}`.toLowerCase().includes(term)));if(count)count.textContent=en?`${rows.length} products`:`${rows.length} produtos`;root.innerHTML=rows.map(x=>`<article class="clean-catalog-item"><div class="clean-catalog-item-head"><div><span>${esc(categories[x.cat][en?1:0])}</span><h3>${esc(x.name)}</h3><small>${esc(x.code)}</small></div><span class="clean-order-status">${en?'On order · Stock on request':'Sob encomenda · Stock sob consulta'}</span></div><p>${esc(en?x.en:x.pt)}</p><div class="clean-catalog-meta"><strong>${en?'Formats':'Formatos'}</strong><span>${esc(x.sizes)}</span></div><a href="#${en?'quote':'cotacao'}" data-clean-product="${esc(`${x.name} ${x.code}`)}">${en?'Request quotation →':'Pedir cotação →'}</a></article>`).join('')||`<p class="clean-catalog-empty">${en?'No products found.':'Nenhum produto encontrado.'}</p>`}
renderTabs();if(search)search.addEventListener('input',render);render();
})();