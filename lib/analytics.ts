// Store links and GA4 tracking for every "get the app" control on the site.
// Everything that can send someone to a store goes through trackStoreClick so
// GA4 can answer "which page and which placement produce installs".

export const APP_STORE_URL =
  "https://apps.apple.com/us/app/alfaazo-learn-punjabi/id6759987308";
export const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.alfaazo.app";

/** App Store Connect campaign provider token (App Analytics → Acquisition →
 *  Campaigns). Set NEXT_PUBLIC_APPLE_PROVIDER_TOKEN in the deploy environment.
 *  Without it Apple ignores the ct= campaign name; the link still works. */
const APPLE_PROVIDER_TOKEN = process.env.NEXT_PUBLIC_APPLE_PROVIDER_TOKEN ?? "";

export type Platform = "ios" | "android" | "mac" | "other";
export type Store = "app_store" | "play_store";

/** Where a store control lives. Keep this list in step with the GA4 report. */
export type StorePlacement =
  | "nav"
  | "hero"
  | "home_cta"
  | "post_inline"
  | "post_closing"
  | "post_sticky"
  | "app_page"
  | "pricing_page"
  | "compare_page"
  | "about_page"
  | "contact_page";

/** What a store link should carry so the install can be traced to the page. */
export type StoreCampaign = { placement: StorePlacement; slug?: string };

/** Campaign name shared by both stores: web_<placement>[_<slug>], store-safe characters only. */
export function campaignName({ placement, slug }: StoreCampaign): string {
  const raw = `web_${placement}${slug ? `_${slug}` : ""}`.toLowerCase();
  return raw.replace(/[^a-z0-9_-]+/g, "-").slice(0, 100);
}

export function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent || "";
  // iPadOS identifies as a Mac but has touch points.
  const isIpadOs =
    /Macintosh/i.test(ua) &&
    typeof navigator.maxTouchPoints === "number" &&
    navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/i.test(ua) || isIpadOs) return "ios";
  if (/Android/i.test(ua)) return "android";
  if (/Macintosh/i.test(ua)) return "mac";
  return "other";
}

/** Apple devices go to the App Store; Android and other desktops to Google Play,
 *  which can install to a linked Android phone. */
export function storeFor(platform: Platform): Store {
  return platform === "ios" || platform === "mac" ? "app_store" : "play_store";
}

/** Store link for a control on the site. With a campaign, Google Play carries
 *  utm_* in the Install Referrer (Firebase reports first_open by campaign) and
 *  the App Store carries pt/ct (reported in App Store Connect App Analytics). */
export function storeUrl(store: Store, campaign?: StoreCampaign): string {
  if (!campaign) return store === "app_store" ? APP_STORE_URL : PLAY_STORE_URL;
  const name = campaignName(campaign);
  if (store === "play_store") {
    const referrer = `utm_source=alfaazo.com&utm_medium=web&utm_campaign=${name}&utm_content=${campaign.placement}`;
    return `${PLAY_STORE_URL}&referrer=${encodeURIComponent(referrer)}`;
  }
  const pt = APPLE_PROVIDER_TOKEN ? `pt=${encodeURIComponent(APPLE_PROVIDER_TOKEN)}&` : "";
  return `${APP_STORE_URL}?${pt}ct=${name}&mt=8`;
}

export function storeLabel(store: Store): string {
  return store === "app_store" ? "App Store" : "Google Play";
}

export function otherStore(store: Store): Store {
  return store === "app_store" ? "play_store" : "app_store";
}

type StoreClick = {
  placement: StorePlacement;
  store: Store;
  /** Detected platform of the visitor, if the caller already resolved it. */
  platform?: Platform | null;
  /** Blog post slug when the control sits on a post. */
  slug?: string;
  /** event_label of the pre-Nov-2026 "click" event this control used to send, so
   *  the existing GA4 "download" report stays continuous. New placements omit it. */
  legacyLabel?: string;
};

export function trackStoreClick({
  placement,
  store,
  platform,
  slug,
  legacyLabel,
}: StoreClick) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  const resolvedPlatform = platform ?? detectPlatform();

  // The one event to build reports on. Register placement, store, platform and
  // post_slug as custom dimensions in GA4 to break it down.
  window.gtag("event", "store_click", {
    placement,
    store,
    platform: resolvedPlatform,
    post_slug: slug ?? "(none)",
    page_path: window.location.pathname,
  });

  // Legacy shape (event_category "download") kept for the historical report.
  window.gtag("event", "click", {
    event_category: "download",
    event_label:
      legacyLabel ?? `${store}_${placement}${slug ? `_${slug}` : ""}`,
  });
}
