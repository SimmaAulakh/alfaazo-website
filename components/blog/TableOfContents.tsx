// In-page contents for long posts: one jump link per <h2>, rendered server-side
// so the anchors are in the HTML (Google uses them for "Jump to" sitelinks).
export default function TableOfContents({
  headings,
}: {
  headings: { id: string; text: string }[];
}) {
  if (headings.length < 4) return null;
  return (
    <nav
      aria-label="On this page"
      className="toc mb-10 rounded-2xl border border-primary/10 bg-white/60 px-5 py-5 md:px-6"
    >
      <p className="m-0 mb-3 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-primary">
        On this page
      </p>
      <ol className="m-0 grid list-none gap-x-8 gap-y-1.5 p-0 md:grid-cols-2">
        {headings.map((h, i) => (
          <li key={h.id} className="flex gap-3 text-[0.92rem] leading-snug">
            <span className="w-5 shrink-0 tabular-nums text-primary/50">{i + 1}</span>
            <a
              href={`#${h.id}`}
              className="text-ink/85 no-underline hover:text-primary transition-colors"
            >
              {h.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
