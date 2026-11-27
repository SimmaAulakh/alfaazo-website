import Image from "next/image";
import Link from "next/link";
import type { Author } from "@/lib/authors";

// Byline card at the end of a post: who wrote it and why they are placed to.
// Uses the app logo until a headshot is added to lib/authors.ts.
export default function AuthorBox({ author }: { author?: Author }) {
  if (!author) return null;
  const short = author.bio.split(/(?<=\.)\s+/).slice(0, 2).join(" ");
  return (
    <aside
      aria-label="About the author"
      className="mt-14 flex gap-5 rounded-[22px] border border-primary/10 bg-white/60 px-6 py-6"
    >
      <Image
        src={author.image ?? "/logo.png"}
        alt=""
        width={56}
        height={56}
        className="h-14 w-14 shrink-0 rounded-2xl object-cover"
      />
      <div className="min-w-0">
        <p className="m-0 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-primary">
          Written by
        </p>
        <p className="m-0 mt-1 font-heading text-[1.1rem] font-bold text-primary-dark">
          <Link href={`/author/${author.slug}`} className="no-underline hover:text-primary">
            {author.name}
          </Link>
          <span className="block font-sans text-[0.8rem] font-normal text-warm-brown/55 sm:ml-2 sm:inline">
            {author.role}
          </span>
        </p>
        <p className="m-0 mt-2 text-[0.9rem] leading-relaxed text-warm-brown/80">{short}</p>
      </div>
    </aside>
  );
}
