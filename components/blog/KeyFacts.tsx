// Headline figures pulled forward from the body, each with its source or check
// date. Plain text in the HTML, so nothing is hidden from crawlers.
export default function KeyFacts({
  facts,
}: {
  facts?: { value: string; label: string; note?: string }[];
}) {
  if (!facts || facts.length < 2) return null;
  const cols = facts.length === 4 ? "sm:grid-cols-4" : facts.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2";
  return (
    <dl className={`key-facts mb-10 grid grid-cols-2 gap-3 ${cols}`}>
      {facts.slice(0, 4).map((f) => (
        <div
          key={f.label}
          className="rounded-2xl bg-light-sand/70 border border-primary/8 px-4 py-4"
        >
          <dd className="m-0 font-heading text-[1.6rem] font-bold leading-none text-primary-dark">
            {f.value}
          </dd>
          <dt className="mt-2 text-[0.82rem] leading-snug text-warm-brown/80">{f.label}</dt>
          {f.note && (
            <p className="m-0 mt-1 text-[0.68rem] uppercase tracking-[0.06em] text-warm-brown/45">
              {f.note}
            </p>
          )}
        </div>
      ))}
    </dl>
  );
}
