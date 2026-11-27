import { Section } from "@/components/layout/Primitives";

// Source-checked comparisons compiled for ALL registered ZIPs. Never a retail quote.
export function ShoppingInsights({ guidance }) {
  const cards = guidance?.cards || [];
  if (!cards.length) return null;
  return (
    <Section id="local-details" eyebrow="A closer look" title="What to know before choosing a provider" lede={guidance?.summary}>
      <div className="grid gap-4 lg:grid-cols-2" data-testid="national-local-shopping-guidance">
        {cards.map((card,i) => (
          <article className={`fin-local-insight-card rounded-xl border border-line bg-white p-5 sm:p-6 ${i===cards.length-1&&cards.length%2===1?"lg:col-span-2":""}`} key={card.family}>
            <h3 className="font-display text-xl font-bold leading-tight text-ink">{card.heading}</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-slate">{card.body}</p>
            {card.bars?.length > 0 && (
              <div className="mt-5 space-y-3" aria-label="Reported network coverage">
                {card.bars.map((bar, i) => (
                  <div key={`${bar.name}-${bar.technology}-${i}`}>
                    <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                      <span className="font-semibold text-ink">{bar.name} · {bar.technology === "dsl" ? "DSL" : bar.technology}</span>
                      <span className="shrink-0 font-bold text-ink">{bar.value.toFixed(1)}%</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-mist"><div className="h-full rounded-full bg-electric" style={{ width: `${Math.min(100,Math.max(0,bar.value))}%` }} /></div>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-5 border-t border-line pt-3 text-xs leading-relaxed text-slate">{card.source}</p>
          </article>
        ))}
      </div>
    </Section>
  );
}
