import { useEffect, useState } from "react";
import "../../styles/supply-request-checklist.css";

type SupplyRequestChecklistProps = {
  language: "pt" | "en";
  rfqHref: string;
};

type ChecklistItem = {
  id: string;
  title: string;
  detail: string;
};

const checklist: Record<"pt" | "en", {
  eyebrow: string;
  title: string;
  description: string;
  progressLabel: string;
  clear: string;
  openRfq: string;
  privacyNote: string;
  progress: (count: number, total: number) => string;
  items: ChecklistItem[];
}> = {
  pt: {
    eyebrow: "PREPARAÇÃO DO PEDIDO",
    title: "Reúna os dados antes de pedir cotação.",
    description: "Uma solicitação completa ajuda a comparar referências, disponibilidade, prazo e logística.",
    progressLabel: "Dados reunidos",
    clear: "Limpar marcações",
    openRfq: "Preparar pedido no Smart RFQ",
    privacyNote: "Esta lista é apenas local. As selecções não são guardadas nem enviadas; o pedido só é transmitido quando preencher e submeter o Smart RFQ.",
    progress: (count, total) => `${count} de ${total} pontos preparados`,
    items: [
      { id: "product", title: "Produto e referência", detail: "Nome, marca, modelo ou código do fabricante." },
      { id: "application", title: "Aplicação e material", detail: "Onde será usado e em que material." },
      { id: "dimensions", title: "Medidas e ligação", detail: "Diâmetro, secção, espessura ou interface." },
      { id: "quantity", title: "Quantidade e unidade", detail: "Unidades, metros, conjuntos ou lotes." },
      { id: "destination", title: "Local de entrega", detail: "Município, instalação ou ponto de descarga." },
      { id: "deadline", title: "Prazo pretendido", detail: "Data necessária e condições de entrega." }
    ]
  },
  en: {
    eyebrow: "REQUEST PREPARATION",
    title: "Gather the details before requesting a quote.",
    description: "A complete request makes it easier to compare references, availability, lead time and logistics.",
    progressLabel: "Details gathered",
    clear: "Clear selection",
    openRfq: "Prepare request in Smart RFQ",
    privacyNote: "This checklist stays in this page. Selections are not stored or sent; information is transmitted only when you complete and submit Smart RFQ.",
    progress: (count, total) => `${count} of ${total} details prepared`,
    items: [
      { id: "product", title: "Product and reference", detail: "Name, brand, model or manufacturer code." },
      { id: "application", title: "Application and material", detail: "Where it will be used and on which material." },
      { id: "dimensions", title: "Dimensions and interface", detail: "Diameter, section, thickness or connection." },
      { id: "quantity", title: "Quantity and unit", detail: "Units, metres, sets or lots." },
      { id: "destination", title: "Delivery location", detail: "Municipality, facility or unloading point." },
      { id: "deadline", title: "Required timing", detail: "Needed date and delivery conditions." }
    ]
  }
};

export default function SupplyRequestChecklist({ language, rfqHref }: SupplyRequestChecklistProps) {
  const content = checklist[language];
  const [checkedItems, setCheckedItems] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);
  const total = content.items.length;
  const percent = Math.round((checkedItems.length / total) * 100);

  function toggleItem(id: string) {
    setCheckedItems((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  return (
    <section className="supply-request-checklist hmtw:mx-auto hmtw:max-w-7xl hmtw:px-5 hmtw:py-10" aria-labelledby="supply-request-checklist-heading" data-hydrated={hydrated ? "true" : "false"}>
      <div className="supply-checklist-shell hmtw:rounded-hm-panel hmtw:border hmtw:border-hm-line hmtw:bg-white hmtw:p-6 hmtw:shadow-hm-panel">
        <div className="supply-checklist-layout hmtw:grid hmtw:gap-8">
          <header className="hmtw:flex hmtw:flex-col hmtw:gap-3">
            <p className="hmtw:text-xs hmtw:font-bold hmtw:uppercase hmtw:tracking-[0.16em] hmtw:text-hm-gold">{content.eyebrow}</p>
            <h2 id="supply-request-checklist-heading" className="hmtw:text-2xl hmtw:font-semibold hmtw:font-hm-display hmtw:leading-tight hmtw:tracking-tight hmtw:text-hm-navy">{content.title}</h2>
            <p className="hmtw:text-sm hmtw:leading-relaxed hmtw:text-hm-muted">{content.description}</p>
          </header>
          <div className="supply-checklist-content hmtw:flex hmtw:flex-col hmtw:gap-4">
            <div className="supply-checklist-items">
              {content.items.map((item) => {
                const checked = checkedItems.includes(item.id);
                return (
                  <label key={item.id} className={`supply-checklist-item hmtw:flex hmtw:items-start hmtw:gap-3 hmtw:rounded-xl hmtw:border hmtw:border-hm-line hmtw:bg-hm-paper hmtw:p-3 hmtw:transition-colors hmtw:hover:bg-hm-surface${checked ? " is-checked" : ""}`} data-checklist-item={item.id}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(item.id)}
                      className="hmtw:mt-1 hmtw:shrink-0 hmtw:accent-hm-blue"
                    />
                    <span className="hmtw:flex hmtw:min-w-0 hmtw:flex-col hmtw:gap-1">
                      <strong className="hmtw:text-sm hmtw:font-semibold hmtw:text-hm-navy">{item.title}</strong>
                      <span className="hmtw:text-xs hmtw:leading-relaxed hmtw:text-hm-muted">{item.detail}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            <div className="supply-checklist-progress">
              <div className="supply-checklist-progress-copy">
                <span>{content.progressLabel}</span>
                <span aria-live="polite">{content.progress(checkedItems.length, total)}</span>
              </div>
              <div
                className="supply-checklist-progress-track"
                role="progressbar"
                aria-label={content.progressLabel}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={checkedItems.length}
                aria-valuetext={content.progress(checkedItems.length, total)}
              >
                <span style={{ width: `${percent}%` }} />
              </div>
            </div>
            <div className="supply-checklist-actions hmtw:flex hmtw:flex-wrap hmtw:items-center hmtw:gap-4">
              <a className="supply-checklist-cta hmtw:inline-flex hmtw:items-center hmtw:justify-center hmtw:rounded-full hmtw:bg-hm-navy hmtw:px-5 hmtw:py-3 hmtw:text-sm hmtw:font-semibold hmtw:text-white hmtw:no-underline hmtw:transition-colors hmtw:hover:bg-hm-blue hmtw:focus-visible:outline-2 hmtw:focus-visible:outline-offset-4 hmtw:focus-visible:outline-hm-blue" href={rfqHref} data-analytics-event="quote_cta_click" data-analytics-service="supply" data-analytics-method="smart_rfq">
                {content.openRfq} <span aria-hidden="true">↗</span>
              </a>
              <button className="supply-checklist-clear hmtw:text-sm hmtw:font-medium hmtw:text-hm-muted hmtw:underline hmtw:underline-offset-4" type="button" onClick={() => setCheckedItems([])} disabled={checkedItems.length === 0}>
                {content.clear}
              </button>
            </div>
            <p className="supply-checklist-privacy hmtw:text-xs hmtw:leading-relaxed hmtw:text-hm-muted">{content.privacyNote}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
