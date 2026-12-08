import Link from "next/link";
import type { Metadata } from "next";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import { notFound } from "next/navigation";
import { getAllSlugs, getPostBySlug, getRecentPosts } from "@/lib/blog";
import { getAuthorByName } from "@/lib/authors";
import { addHeadingIds, extractFaqs, labelTableCells, splitForInlineCta, stripHtml } from "@/lib/postContent";
import InlineAppCta from "@/components/blog/InlineAppCta";
import StickyAppBar from "@/components/blog/StickyAppBar";
import ClosingAppCta from "@/components/blog/ClosingAppCta";
import TableOfContents from "@/components/blog/TableOfContents";
import KeyFacts from "@/components/blog/KeyFacts";
import AuthorBox from "@/components/blog/AuthorBox";

// Daily safety net only. Publishing and edits go through scripts/revalidate.mjs
// → /api/revalidate, which regenerates exactly the pages that changed. The old
// 5-minute timer regenerated every crawled page 288 times a day and blew through
// Vercel's ISR-write quota (267K writes in a month, Dec 2026) for no freshness gain.
export const revalidate = 86400;

export async function generateStaticParams() {
  const slugs = await getAllSlugs();
  return slugs.map((slug) => ({ slug }));
}

export const dynamicParams = true;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  // An empty object here let the 404 inherit the homepage title, which Search
  // Console then indexed as duplicate titles on dead URLs.
  if (!post) return { title: "Page not found", robots: { index: false, follow: true } };

  // Auto-generate keywords from title and tag
  const titleWords = post.title.toLowerCase().split(/[\s—:,]+/).filter(w => w.length > 3);
  const keywords = [
    "learn Punjabi",
    "Punjabi app",
    "Alfaazo",
    post.tag,
    ...titleWords,
  ];

  // Snippet copy can be tuned for click-through without touching the H1 or
  // the on-page excerpt (set via scripts/set-post-meta.mjs in the worktree).
  const seoTitle = post.metaTitle?.trim() || post.title;
  const seoDescription = post.metaDescription?.trim() || post.excerpt;

  return {
    title: seoTitle,
    description: seoDescription,
    keywords,
    openGraph: {
      title: seoTitle,
      description: seoDescription,
      type: "article",
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      authors: [post.author],
      url: `https://www.alfaazo.com/blog/${slug}`,
      siteName: "Alfaazo",
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: seoTitle,
      description: seoDescription,
    },
    alternates: {
      canonical: `https://www.alfaazo.com/blog/${slug}`,
    },
  };
}

// Pulls ordered steps out of a "step-by-step" section so procedural posts can
// emit HowTo structured data. Convention: a heading containing "step by step"
// (or "step-by-step") followed by an <ol>; each <li> becomes a step. Posts
// without that pattern yield nothing (and no HowTo schema).
function extractHowToSteps(html: string): string[] {
  const section = html.match(
    /<h[23][^>]*>[^<]*step[\s-]?by[\s-]?step[^<]*<\/h[23]>([\s\S]*?)(?=<h2[\s>]|$)/i
  );
  if (!section) return [];

  const ol = section[1].match(/<ol[^>]*>([\s\S]*?)<\/ol>/i);
  if (!ol) return [];

  const steps: string[] = [];
  const li = /<li[^>]*>([\s\S]*?)<\/li>/gi;
  let match: RegExpExecArray | null;
  while ((match = li.exec(ol[1])) !== null) {
    const text = stripHtml(match[1]);
    if (text) steps.push(text);
  }
  return steps;
}

export default async function BlogPost({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  // Layout v2 (Nov 2026): heading ids feed the in-page contents, and table cells
  // carry their column name so phones can stack rows as cards. Both are plain
  // HTML attributes; the text crawlers read is unchanged.
  const withIds = addHeadingIds(post.content);
  const bodyHtml = labelTableCells(withIds.html);

  // "Keep learning": the post's own curated links first (post.related, moved
  // out of the body HTML in Nov 2026), topped up with recent posts so the
  // section is never shorter than three cards.
  const curated = (post.related ?? []).filter((r) => r.slug !== slug);
  const allRecent = await getRecentPosts(6);
  const fill = allRecent
    .filter((p) => p.slug !== slug && !curated.some((r) => r.slug === p.slug))
    .slice(0, Math.max(0, 3 - curated.length));
  const relatedPosts: { slug: string; title: string; tag?: string; excerpt?: string }[] = [
    ...curated.map((r) => ({ slug: r.slug, title: r.title })),
    ...fill,
  ];
  const authorInfo = getAuthorByName(post.author);

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: post.title,
        description: post.excerpt,
        image: `https://www.alfaazo.com/blog/${slug}/opengraph-image`,
        datePublished: post.date,
        dateModified: post.updated ?? post.date,
        author: {
          "@type": "Person",
          name: post.author,
          ...(authorInfo
            ? { url: `https://www.alfaazo.com/author/${authorInfo.slug}` }
            : {}),
        },
        publisher: {
          "@type": "Organization",
          name: "Alfaazo",
          url: "https://www.alfaazo.com",
          logo: {
            "@type": "ImageObject",
            url: "https://www.alfaazo.com/logo.png",
          },
        },
        mainEntityOfPage: `https://www.alfaazo.com/blog/${slug}`,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: "https://www.alfaazo.com",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Blog",
            item: "https://www.alfaazo.com/blog",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: post.title,
            item: `https://www.alfaazo.com/blog/${slug}`,
          },
        ],
      },
    ],
  };

  const faqs = extractFaqs(post.content);
  if (faqs.length > 0) {
    (articleJsonLd["@graph"] as Record<string, unknown>[]).push({
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    });
  }

  const howToSteps = extractHowToSteps(post.content);
  if (howToSteps.length > 1) {
    (articleJsonLd["@graph"] as Record<string, unknown>[]).push({
      "@type": "HowTo",
      name: post.title,
      step: howToSteps.map((text, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        text,
      })),
    });
  }

  // The app CTA is rendered by React between two halves of the post HTML (not
  // written into Firestore), so its copy and tracking can change without
  // touching 90 documents. Schema extraction above still reads the full content.
  // Posts that already pitch the app in their body (comparison and "best app"
  // pieces, with store links before the split point or beyond the usual closing
  // pair) don't get a second card: it read as promotional stacking. Links to
  // the site's own /app and /pricing fact pages count as pitches too.
  const split = splitForInlineCta(bodyHtml);
  const PITCH = /apps\.apple\.com|play\.google\.com|href="\/(?:app|pricing)(?:[\/"#?])/g;
  const storeLinkCount = (post.content.match(PITCH) ?? []).length;
  const pitchesEarly = split ? new RegExp(PITCH.source).test(split[0]) : false;
  // bodyVersion 2 bodies no longer carry the closing CTA's two store links, so
  // any pitch link left in the body means the post already sells the app.
  const pitchesInBody =
    post.bodyVersion === 2 ? storeLinkCount >= 1 : storeLinkCount > 2;
  const contentParts = split && !pitchesInBody && !pitchesEarly ? split : null;

  return (
    <div className="blog-type min-h-screen bg-cream">
      <Nav />
      <StickyAppBar slug={slug} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <article className="layout-v2 max-w-[720px] mx-auto px-6 md:px-10 py-32">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex items-center gap-2 text-[0.78rem] text-warm-brown/40">
            <li>
              <Link
                href="/"
                className="hover:text-primary transition-colors no-underline"
              >
                Home
              </Link>
            </li>
            <li>/</li>
            <li>
              <Link
                href="/blog"
                className="hover:text-primary transition-colors no-underline"
              >
                Blog
              </Link>
            </li>
            <li>/</li>
            <li className="text-warm-brown/60 truncate max-w-[200px]">
              {post.title}
            </li>
          </ol>
        </nav>

        {/* Header */}
        <div className="mb-12">
          <Link
            href="/blog"
            className="text-primary text-sm font-medium hover:text-primary-light transition-colors no-underline"
          >
            &larr; Back to journal
          </Link>

          <div className="mt-8 mb-4">
            <span className="inline-block px-3 py-1 rounded-full bg-primary/12 text-[0.72rem] font-semibold text-primary uppercase tracking-[0.06em]">
              {post.tag}
            </span>
          </div>

          <h1 className="font-heading text-[clamp(2rem,4vw,2.8rem)] font-black text-primary-dark leading-tight mb-4">
            {post.title}
          </h1>

          <div className="flex gap-4 text-sm text-warm-brown/50">
            <span>
              By{" "}
              {authorInfo ? (
                <Link
                  href={`/author/${authorInfo.slug}`}
                  className="text-warm-brown/60 hover:text-primary transition-colors no-underline"
                >
                  {post.author}
                </Link>
              ) : (
                post.author
              )}
            </span>
            <span>&middot;</span>
            <span>
              {new Date(post.date).toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <span>&middot;</span>
            <span>{post.readTime} read</span>
            {post.updated && post.updated > post.date && (
              <>
                <span>&middot;</span>
                <span>
                  Updated{" "}
                  {new Date(post.updated).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </>
            )}
          </div>
          {post.disclosure && (
            <p className="mt-3 mb-0 text-[0.78rem] text-warm-brown/50">
              Disclosure: Alfaazo is our app. Other apps and prices are checked on
              the date given in the article.
            </p>
          )}
        </div>

        {/* Quick answer (decision posts) or excerpt summary. The quick answer is
            the first body text on the page so search and answer engines lift it
            as the snippet; the excerpt still feeds listings and metadata. */}
        {post.quickAnswer?.trim() ? (
          <div className="quick-answer mb-10 p-5 md:p-6 rounded-2xl bg-primary/5 border-l-4 border-primary/40">
            <p className="m-0 mb-2 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-primary">
              Quick answer
            </p>
            <p className="m-0 text-[1.05rem] text-ink leading-relaxed">
              {post.quickAnswer.trim()}
            </p>
          </div>
        ) : (
          post.excerpt && (
            <div className="mb-10 p-5 rounded-2xl bg-primary/5 border-l-4 border-primary/40">
              <p className="text-[0.95rem] text-warm-brown/70 leading-relaxed m-0 italic">
                {post.excerpt}
              </p>
            </div>
          )
        )}

        <KeyFacts facts={post.keyFacts} />
        <TableOfContents headings={withIds.headings} />

        {/* Blog Content */}
        {contentParts ? (
          <>
            <div
              className="prose-alfaazo"
              dangerouslySetInnerHTML={{ __html: contentParts[0] }}
            />
            <InlineAppCta slug={slug} tag={post.tag} />
            <div
              className="prose-alfaazo"
              dangerouslySetInnerHTML={{ __html: contentParts[1] }}
            />
          </>
        ) : (
          <div
            className="prose-alfaazo"
            dangerouslySetInnerHTML={{ __html: bodyHtml }}
          />
        )}

        <AuthorBox author={authorInfo} />

        {/* Legacy bodies (bodyVersion undefined) still end with their own
            closing CTA paragraph; migrated bodies get the component instead,
            so a deploy before the migration changes nothing on those pages. */}
        {post.bodyVersion === 2 && (
          <ClosingAppCta
            slug={slug}
            tag={post.tag}
            heading={post.ctaHeading}
            lead={post.ctaLead}
          />
        )}

        {/* Keep learning: curated links + recent posts */}
        {relatedPosts.length > 0 && (
          <div className="mt-16 pt-10 border-t border-primary/12">
            <h2 className="font-heading text-[1.3rem] font-bold text-primary-dark mb-6">
              Keep learning Punjabi
            </h2>
            <div className="grid gap-4">
              {relatedPosts.map((rp) => (
                <Link
                  key={rp.slug}
                  href={`/blog/${rp.slug}`}
                  className="group block p-5 rounded-2xl bg-light-sand/60 border border-primary/6 no-underline hover:border-primary/15 hover:bg-light-sand transition-all duration-300"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      {rp.tag && (
                        <span className="inline-block px-2 py-0.5 rounded-full bg-primary/10 text-[0.65rem] font-semibold text-primary uppercase tracking-[0.05em] mb-2">
                          {rp.tag}
                        </span>
                      )}
                      <h3 className="text-[0.95rem] font-semibold text-ink group-hover:text-primary transition-colors leading-snug m-0">
                        {rp.title}
                      </h3>
                      {rp.excerpt && (
                        <p className="text-[0.8rem] text-warm-brown/50 mt-1 line-clamp-1">
                          {rp.excerpt}
                        </p>
                      )}
                    </div>
                    <span className="text-primary/40 group-hover:text-primary group-hover:translate-x-1 transition-all mt-2 text-lg shrink-0">
                      →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Footer nav */}
        <div className="mt-10 pt-8 border-t border-primary/12 text-center">
          <Link
            href="/blog"
            className="text-primary font-medium hover:text-primary-light transition-colors no-underline"
          >
            &larr; More from the journal
          </Link>
        </div>
      </article>
      <Footer />
    </div>
  );
}
