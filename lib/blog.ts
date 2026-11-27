import { db } from "./firebase";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  query,
  where,
  orderBy,
  limit,
} from "firebase/firestore";

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  date: string;
  /** ISO date of the last substantive revision; shown as "Updated" and used for dateModified. */
  updated?: string;
  /** Search-snippet title (<title>, OG, Twitter). Falls back to `title`, which stays the H1.
   *  Keep it under ~55 characters; the layout appends " — Alfaazo". */
  metaTitle?: string;
  /** Search-snippet description. Falls back to `excerpt`, which stays the on-page summary. */
  metaDescription?: string;
  /** 40–70 word direct answer to the title's question, shown in a "Quick answer" box
   *  above the body in place of the excerpt box, and listed in llms-full.txt. Plain text. */
  quickAnswer?: string;
  /** Curated "Keep learning" links, rendered by the post page (moved out of the
   *  body HTML in Nov 2026 so one sentence no longer repeats across 100 posts).
   *  `blurb` is kept for reference but not rendered. */
  related?: { slug: string; title: string; blurb?: string }[];
  /** Closing app CTA copy, rendered by ClosingAppCta instead of living in the body. */
  ctaHeading?: string;
  ctaLead?: string;
  /** Post pitches Alfaazo in its body; shows the disclosure line under the byline. */
  disclosure?: boolean;
  /** 2 = Keep-learning block and closing CTA have been migrated out of `content`. */
  bodyVersion?: number;
  /** Two to four headline figures shown as tiles under the quick answer, each with
   *  its source or check date, e.g. { value: "36.98%", label: "of Pakistan speaks Punjabi", note: "2023 census" }. */
  keyFacts?: { value: string; label: string; note?: string }[];
  tag: string;
  readTime: string;
  author: string;
  published: boolean;
}

const COLLECTION = "blogs";

export async function getAllPosts(): Promise<BlogPost[]> {
  const q = query(
    collection(db, COLLECTION),
    where("published", "==", true),
    orderBy("date", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ slug: d.id, ...d.data() }) as BlogPost);
}

export async function getPostBySlug(
  slug: string
): Promise<BlogPost | null> {
  const ref = doc(db, COLLECTION, slug);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data();
  if (!data.published) return null;
  return { slug: snap.id, ...data } as BlogPost;
}

export async function getRecentPosts(count: number): Promise<BlogPost[]> {
  const q = query(
    collection(db, COLLECTION),
    where("published", "==", true),
    orderBy("date", "desc"),
    limit(count)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ slug: d.id, ...d.data() }) as BlogPost);
}

export async function getPostsByTag(tag: string): Promise<BlogPost[]> {
  // Reuse existing (published, date) composite index and filter tag client-side
  const posts = await getAllPosts();
  return posts.filter((p) => p.tag === tag);
}

export async function getAllTags(): Promise<string[]> {
  const posts = await getAllPosts();
  return [...new Set(posts.map((p) => p.tag))];
}

export async function getAllSlugs(): Promise<string[]> {
  const posts = await getAllPosts();
  return posts.map((p) => p.slug);
}
