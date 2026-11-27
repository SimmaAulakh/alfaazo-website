// Helpers for reading structured pieces out of a post's HTML content.
// Shared by the blog post page (FAQPage schema) and the llms.txt routes.

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,!?;:])/g, "$1")
    .trim();
}

// Pulls FAQ question/answer pairs out of a post's HTML so they can be emitted as
// FAQPage structured data. Expects the house convention:
//   <h2>Frequently Asked Questions</h2> <h3>Question</h3> <p>Answer</p> ...
// Posts without that section simply yield no pairs (and no FAQ schema).
export function extractFaqs(
  html: string
): { question: string; answer: string }[] {
  const section = html.match(
    /<h2[^>]*>\s*Frequently Asked Questions\s*<\/h2>([\s\S]*?)(?=<h2[\s>]|$)/i
  );
  if (!section) return [];

  const faqs: { question: string; answer: string }[] = [];
  const pair = /<h3[^>]*>([\s\S]*?)<\/h3>([\s\S]*?)(?=<h3[\s>]|$)/gi;
  let match: RegExpExecArray | null;
  while ((match = pair.exec(section[1])) !== null) {
    const question = stripHtml(match[1]);
    const answer = stripHtml(match[2]);
    if (question && answer) faqs.push({ question, answer });
  }
  return faqs;
}

// Where the in-article app CTA goes: straight after the first table (the reader
// has just got the words they came for), otherwise one full section in, before
// the second <h2>. Returns null for posts too short to interrupt, which then
// render as a single block with only the post's own closing CTA.
export function splitForInlineCta(html: string): [string, string] | null {
  const table = /<\/table>/i.exec(html);
  if (table) {
    const at = table.index + table[0].length;
    return [html.slice(0, at), html.slice(at)];
  }

  const h2 = /<h2[\s>]/gi;
  let seen = 0;
  let match: RegExpExecArray | null;
  while ((match = h2.exec(html)) !== null) {
    seen += 1;
    if (seen === 2) return [html.slice(0, match.index), html.slice(match.index)];
  }
  return null;
}

// ---- Layout helpers (added Nov 2026 for the richer post layout) ----

const slugifyHeading = (text: string) =>
  text
    .toLowerCase()
    .replace(/&[a-z]+;|&#\d+;/g, " ")
    .replace(/[^a-z0-9਀-੿]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "section";

/** Adds an id to every <h2> (unique, slugified from its text) and returns the
 *  headings in order, for an in-page table of contents and jump links. H2s that
 *  already carry an id keep it. */
export function addHeadingIds(html: string): {
  html: string;
  headings: { id: string; text: string }[];
} {
  const seen = new Map<string, number>();
  const headings: { id: string; text: string }[] = [];
  const out = html.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/gi, (whole, attrs: string | undefined, inner: string) => {
    const text = stripHtml(inner);
    const existing = attrs?.match(/\bid="([^"]+)"/)?.[1];
    let id = existing ?? slugifyHeading(text);
    if (!existing) {
      const n = seen.get(id) ?? 0;
      seen.set(id, n + 1);
      if (n) id = `${id}-${n + 1}`;
    }
    headings.push({ id, text });
    return existing ? whole : `<h2 id="${id}"${attrs ?? ""}>${inner}</h2>`;
  });
  return { html: out, headings };
}

/** Copies each table's column header onto its cells as data-label, so CSS can
 *  stack the rows as cards on narrow screens while the <table> markup (and what
 *  crawlers read) stays exactly the same. */
export function labelTableCells(html: string): string {
  return html.replace(/<table[\s\S]*?<\/table>/gi, (table) => {
    const headRow = table.match(/<thead[\s\S]*?<\/thead>/i)?.[0] ?? table.match(/<tr[\s\S]*?<\/tr>/i)?.[0] ?? "";
    const labels = [...headRow.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi)].map((m) =>
      stripHtml(m[1]).replace(/"/g, "&quot;")
    );
    if (!labels.length) return table;
    return table.replace(/<tr[\s\S]*?<\/tr>/gi, (row) => {
      if (/<th[\s>]/i.test(row)) return row;
      let i = 0;
      return row.replace(/<td(\s[^>]*)?>/gi, (cell, attrs: string | undefined) => {
        const label = labels[i++] ?? "";
        if (!label || /data-label=/.test(attrs ?? "")) return cell;
        return `<td data-label="${label}"${attrs ?? ""}>`;
      });
    });
  });
}
