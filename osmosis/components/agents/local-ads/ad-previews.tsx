"use client"

/* Ported as-is from the Market Agent prototype; these rules flag prototype
   patterns (copy apostrophes, mock data effects) rather than bugs. */
/* eslint-disable react/no-unescaped-entities, react-hooks/set-state-in-effect, react-hooks/purity, react-hooks/exhaustive-deps, @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, @next/next/no-img-element */
import { Star, Phone, MapPin, Play, ExternalLink } from "@/components/agents/local-ads/icons";
import type { AdCopyVariant, CreativeVariant } from "@/lib/agents/local-ads/campaign-types";
import { AdsBrandLogo } from "@/components/agents/local-ads/brand-logo";

/** A creative's visual: the video when there is one (muted, looping), else the image. */
export function CreativeMedia({
  creative,
  className,
  alt = "",
}: {
  creative: Pick<CreativeVariant, "image" | "video">;
  className?: string;
  alt?: string;
}) {
  if (creative.video) {
    return (
      <video
        src={creative.video}
        poster={creative.image}
        autoPlay
        muted
        loop
        playsInline
        aria-label={alt || undefined}
        className={className}
      />
    );
  }
  return <img src={creative.image} alt={alt} className={className} />;
}

// Google SERP-style search ad preview
export function SearchAdPreview({
  query,
  copy,
  business,
}: {
  query: string;
  copy: AdCopyVariant;
  business: { name: string; domain: string; phone: string; address: string; logo?: string };
}) {
  const [h1, h2, h3] = copy.headlines;
  const desc = copy.descriptions[0];
  return (
    <div className="pointer-events-none select-none overflow-hidden rounded-xl border border-border bg-white shadow-sm">
      {/* Google header */}
      <div className="flex items-center gap-3 border-b border-gray-100 bg-white px-5 py-3">
        <AdsBrandLogo brand="google" size={28} decorative={false} />
        <div className="flex-1 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 shadow-sm">
          {query}
        </div>
      </div>
      {/* Ad slot */}
      <div className="bg-white p-5">
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded-sm font-bold text-gray-900">Sponsored</span>
        </div>
        <div className="mt-2 flex items-center gap-2 text-sm">
          {business.logo ? (
            <img src={business.logo} alt="" className="h-7 w-7 rounded-full object-cover" />
          ) : (
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-700">
              {business.name.charAt(0)}
            </div>
          )}
          <div className="leading-tight">
            <div className="text-sm text-gray-900">{business.name}</div>
            <div className="text-xs text-gray-600">{business.domain}</div>
          </div>
        </div>
        <div className="mt-2 block text-[20px] font-normal leading-[26px] text-[#1a0dab]">
          {h1}
        </div>
        <div className="block text-[20px] font-normal leading-[26px] text-[#1a0dab]">
          {h2}
        </div>
        <p className="mt-1 text-sm leading-[20px] text-gray-700">{desc}</p>
        {h3 && <div className="mt-3 text-sm text-[#1a0dab]">{h3}</div>}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-600">
          <span className="inline-flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5" /> {business.phone}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5" /> {business.address}
          </span>
        </div>
      </div>
    </div>
  );
}

// Display ad on a mock publisher article
export function DisplayAdPreview({
  creative,
  copy,
  business,
}: {
  creative: CreativeVariant;
  copy: AdCopyVariant;
  business: { name: string; domain: string };
}) {
  return (
    <div className="pointer-events-none select-none overflow-hidden rounded-xl border border-border bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-gray-100 bg-white px-5 py-3 text-xs text-gray-500">
        <span className="font-serif text-sm text-gray-900">The Daily Bengaluru</span>
        <span>Local · Food · Bengaluru</span>
      </div>
      <div className="grid gap-5 p-5 md:grid-cols-[1fr_320px]">
        <div>
          <h3 className="font-serif text-lg leading-snug text-gray-900">
            5 hidden dessert spots in South Bengaluru you need to try this weekend
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            From hole-in-the-wall bakeries to family-run patisseries, here are the neighbourhood
            favourites the locals don't want you to know about…
          </p>
          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            Every one of these places serves cakes that punch well above their weight, and most
            deliver within a 2km radius of HSR Layout…
          </p>
        </div>
        {/* Ad slot 300x250-ish */}
        <div className="relative overflow-hidden rounded-lg border border-gray-200 bg-white">
          <span className="absolute left-2 top-2 z-10 rounded bg-white/90 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-gray-600">
            Ad
          </span>
          <div className="relative aspect-square">
            <img src={creative.image} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-3 text-white">
              <div className="text-xs font-semibold">{copy.headlines[0]}</div>
              <div className="mt-0.5 text-[10px] opacity-90">{copy.descriptions[0]}</div>
            </div>
          </div>
          <div className="flex items-center justify-between border-t border-gray-100 px-3 py-2 text-[10px]">
            <span className="text-gray-500">{business.domain}</span>
            <span className="rounded bg-[#1a73e8] px-2 py-0.5 font-semibold text-white">
              Order Now
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// YouTube surface
export function YoutubeAdPreview({
  creative,
  copy,
  business,
}: {
  creative: CreativeVariant;
  copy: AdCopyVariant;
  business: { name: string; domain: string };
}) {
  return (
    <div className="pointer-events-none select-none overflow-hidden rounded-xl bg-black shadow-sm">
      <div className="flex items-center gap-2 bg-white px-4 py-2.5 text-xs font-semibold text-gray-900">
        <AdsBrandLogo brand="youtube" size={24} />
        YouTube
      </div>
      <div className="relative aspect-video">
        <CreativeMedia creative={creative} className="h-full w-full object-cover" />
        {creative.video ? null : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90">
              <Play className="ml-1 h-6 w-6 text-black" fill="currentColor" />
            </div>
          </div>
        )}
        <div className="absolute left-3 top-3 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-semibold text-white">
          AD
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent p-3">
          <div className="text-sm font-semibold text-white">{copy.headlines[0]}</div>
          <div className="mt-0.5 text-[11px] text-white/80">{business.domain} · Skip Ad in 5s</div>
        </div>
      </div>
    </div>
  );
}

// Performance Max — multi-surface, optionally scoped to one surface
export function PmaxAdPreview({
  creative,
  copy,
  query,
  business,
  surface = "all",
}: {
  creative: CreativeVariant;
  copy: AdCopyVariant;
  query: string;
  business: { name: string; domain: string; phone: string; address: string; logo?: string };
  surface?: "all" | "search" | "display" | "youtube";
}) {
  if (surface === "search") return <SearchAdPreview query={query} copy={copy} business={business} />;
  if (surface === "youtube") return <YoutubeAdPreview creative={creative} copy={copy} business={business} />;
  if (surface === "display")
    return <DisplayAdPreview creative={creative} copy={copy} business={business} />;

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div>
        <div className="mb-2 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          <AdsBrandLogo brand="google" size={16} />
          Search surface
        </div>
        <SearchAdPreview query={query} copy={copy} business={business} />
      </div>
      <div>
        <div className="mb-2 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          <AdsBrandLogo brand="youtube" size={16} />
          YouTube surface
        </div>
        <YoutubeAdPreview creative={creative} copy={copy} business={business} />
      </div>
      <div className="md:col-span-2">
        <div className="mb-2 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          <AdsBrandLogo brand="google-ads" size={16} />
          <AdsBrandLogo brand="gmail" size={16} />
          Display &amp; Gmail surfaces
        </div>
        <DisplayAdPreview creative={creative} copy={copy} business={business} />
      </div>
    </div>
  );
}


// Local ad — Google Maps result
export function LocalAdPreview({
  creative,
  copy,
  business,
}: {
  creative: CreativeVariant;
  copy: AdCopyVariant;
  business: { name: string; domain: string; phone: string; address: string; logo?: string };
}) {
  return (
    <div className="pointer-events-none select-none overflow-hidden rounded-xl border border-border bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-gray-100 bg-white px-4 py-2.5 text-xs">
        <AdsBrandLogo brand="google-maps" size={20} />
        <span className="font-medium text-gray-900">Google Maps</span>
        <span className="ml-auto text-gray-500">bakery near me</span>
      </div>
      <div className="grid gap-0 md:grid-cols-[1fr_260px]">
        <div className="p-4">
          <div className="mb-2 inline-flex items-center gap-1 rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-gray-700">
            Ad
          </div>
          <div className="text-lg font-semibold text-gray-900">{business.name}</div>
          <div className="mt-1 flex items-center gap-2 text-sm">
            <span className="font-semibold text-gray-900">4.8</span>
            <span className="flex items-center text-[#fbbc05]">
              {[0, 1, 2, 3, 4].map((i) => (
                <Star key={i} className="h-3.5 w-3.5" fill="currentColor" strokeWidth={0} />
              ))}
            </span>
            <span className="text-xs text-gray-500">(524)</span>
            <span className="text-xs text-gray-500">· Bakery · ₹₹</span>
          </div>
          <div className="mt-2 text-sm text-gray-700">{copy.headlines[0]}</div>
          <div className="mt-1 text-xs text-gray-500">{business.address}</div>
          <div className="mt-1 text-xs text-gray-500">Open · Closes 10 pm</div>
          <div className="mt-3 flex gap-2">
            <button className="inline-flex items-center gap-1 rounded-full border border-[#1a73e8] px-3 py-1.5 text-xs font-semibold text-[#1a73e8]">
              <MapPin className="h-3.5 w-3.5" /> Directions
            </button>
            <button className="inline-flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700">
              <Phone className="h-3.5 w-3.5" /> Call
            </button>
            <button className="inline-flex items-center gap-1 rounded-full border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700">
              <ExternalLink className="h-3.5 w-3.5" /> Website
            </button>
          </div>
        </div>
        <div className="relative aspect-square md:aspect-auto">
          <img src={creative.image} alt="" className="h-full w-full object-cover" />
        </div>
      </div>
    </div>
  );
}
