"use client";

import Link from "next/link";
import {
  otherStore,
  storeFor,
  storeLabel,
  storeUrl,
  trackStoreClick,
} from "@/lib/analytics";
import { APP } from "@/lib/appFacts";
import { usePlatform } from "@/lib/usePlatform";

// The post's closing app pitch. Until Nov 2026 this lived as an <h2> + <p> at
// the end of every post body, with the same two sentences repeated across the
// whole blog. Now the heading and the post-specific lead come from Firestore
// (ctaHeading / ctaLead) and the rest is rendered here, so the body text of
// each post is only that post's own writing. Both store links, /app and
// /pricing stay as real anchors in the server-rendered HTML.
const DEFAULT: Record<string, { heading: string; lead: string }> = {
  Script: {
    heading: "Learn Gurmukhi stroke by stroke",
    lead: "The script is the first unit of the app, with native audio on every letter and word.",
  },
  Culture: {
    heading: "Say it to the family, not just read it",
    lead: "Hear every phrase spoken by a native speaker and practise it in short daily lessons.",
  },
  default: {
    heading: "Hear these words spoken by native speakers",
    lead: "Short daily lessons with native audio, from the Gurmukhi script to real conversation.",
  },
};

export default function ClosingAppCta({
  slug,
  tag,
  heading,
  lead,
}: {
  slug: string;
  tag: string;
  heading?: string;
  lead?: string;
}) {
  const platform = usePlatform();
  const fallback = DEFAULT[tag] ?? DEFAULT.default;
  const primary = platform ? storeFor(platform) : null;
  const secondary = primary ? otherStore(primary) : null;
  const stores = primary && secondary ? [primary, secondary] : (["app_store", "play_store"] as const);

  return (
    <section
      aria-label="Get the Alfaazo app"
      className="mt-14 rounded-[22px] border border-primary/12 bg-light-sand/70 px-6 py-7 md:px-8 md:py-8"
    >
      <h2 className="font-heading text-[1.35rem] font-bold text-primary-dark leading-snug m-0">
        {heading?.trim() || fallback.heading}
      </h2>
      <p className="text-[0.95rem] text-warm-brown/80 leading-relaxed mt-3 mb-0">
        {lead?.trim() || fallback.lead}{" "}
        <Link href="/app" className="text-primary font-medium">
          Alfaazo
        </Link>{" "}
        is free to download, with {APP.lessons} lessons and the Gurmukhi script
        taught from lesson one;{" "}
        <Link href="/pricing" className="text-primary font-medium">
          Plus
        </Link>{" "}
        unlocks the rest.
      </p>
      <div className="flex flex-wrap items-center gap-3 mt-5">
        {stores.map((store, i) => (
          <a
            key={store}
            href={storeUrl(store, { placement: "post_closing", slug })}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              trackStoreClick({ placement: "post_closing", store, platform, slug })
            }
            className={
              i === 0
                ? "no-underline inline-flex items-center justify-center rounded-full bg-primary text-white font-semibold text-[0.9rem] px-5 py-2.5 whitespace-nowrap transition-all duration-300 hover:bg-primary-dark hover:-translate-y-0.5"
                : "no-underline inline-flex items-center justify-center rounded-full border border-primary/25 text-primary font-semibold text-[0.9rem] px-5 py-2.5 whitespace-nowrap transition-all duration-300 hover:bg-primary/5"
            }
          >
            {i === 0 ? "Get it on " : ""}
            {storeLabel(store)}
          </a>
        ))}
      </div>
    </section>
  );
}
