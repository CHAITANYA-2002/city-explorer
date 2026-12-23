import type { CategoryType, Location } from "@shared/schema";

const NOMINATIM_ENDPOINT = "https://nominatim.openstreetmap.org/search";

/** Marks a Location as coming from an external provider rather than our catalogue. */
export const EXTERNAL_ID_PREFIX = "ext-";

export function isExternalLocation(location: Pick<Location, "id">): boolean {
  return String(location.id).startsWith(EXTERNAL_ID_PREFIX);
}

interface NominatimResult {
  place_id?: number | string;
  display_name?: string;
  lat?: string;
  lon?: string;
  type?: string;
  class?: string;
}

export interface DiscoveryOptions {
  query: string;
  limit?: number;
  /** [west, north, east, south] — restricts results to the visible map area. */
  viewbox?: [number, number, number, number];
  signal?: AbortSignal;
}

/**
 * Nominatim returns arbitrary user-contributed strings and occasionally
 * unparseable coordinates, so every field is normalised into a complete
 * Location before it reaches the UI.
 */
function toLocation(
  result: NominatimResult,
  category: CategoryType,
  index: number
): Location | null {
  const latitude = Number.parseFloat(result.lat ?? "");
  const longitude = Number.parseFloat(result.lon ?? "");
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;

  const displayName = (result.display_name ?? "").trim();
  const name = displayName.split(",")[0]?.trim();
  if (!name) return null;

  const tags = [result.type, result.class].filter(
    (t): t is string => typeof t === "string" && t.length > 0
  );

  return {
    id: `${EXTERNAL_ID_PREFIX}${result.place_id ?? `${latitude},${longitude}-${index}`}`,
    name,
    description: displayName,
    shortDescription: result.type ? result.type.replace(/_/g, " ") : null,
    category,
    cityId: "extern",
    latitude,
    longitude,
    imageUrl: null,
    gallery: [],
    rating: null,
    reviewCount: null,
    openingHours: null,
    closingHours: null,
    entryFee: null,
    address: displayName,
    phone: null,
    website: null,
    tags,
    isFeatured: false,
  };
}

/**
 * Queries OpenStreetMap's Nominatim service. Callers must pass an AbortSignal
 * so superseded searches (typing, panning) don't race each other — the public
 * instance is rate-limited and stale responses would overwrite fresh ones.
 */
export async function searchExternalPlaces(
  { query, limit = 10, viewbox, signal }: DiscoveryOptions,
  category: CategoryType = "popular"
): Promise<Location[]> {
  const params = new URLSearchParams({
    format: "json",
    q: query,
    limit: String(limit),
  });

  if (viewbox) {
    params.set("viewbox", viewbox.join(","));
    params.set("bounded", "1");
  }

  const res = await fetch(`${NOMINATIM_ENDPOINT}?${params.toString()}`, {
    signal,
    headers: { Accept: "application/json" },
  });

  if (!res.ok) {
    throw new Error(`Place search failed (${res.status})`);
  }

  const data: unknown = await res.json();
  if (!Array.isArray(data)) return [];

  const seen = new Set<string>();
  return data
    .map((result, index) => toLocation(result as NominatimResult, category, index))
    .filter((loc): loc is Location => loc !== null)
    .filter(loc => {
      // Nominatim frequently returns several rows for the same place.
      if (seen.has(loc.name)) return false;
      seen.add(loc.name);
      return true;
    });
}

/** True when a rejected promise is just an aborted (superseded) request. */
export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}
