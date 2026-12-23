import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Leaflet's divIcon takes a raw HTML string, and marker labels can come from
 * third-party search results — so every interpolated value must be escaped or
 * a crafted place name becomes script injection.
 */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

/** First character of a label, safe for empty/undefined names. */
export function initialOf(value: string | null | undefined): string {
  const trimmed = (value ?? "").trim()
  return trimmed ? trimmed[0].toUpperCase() : "?"
}
