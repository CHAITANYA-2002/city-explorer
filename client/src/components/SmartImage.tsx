import { useEffect, useState } from "react";
import { cn, initialOf } from "@/lib/utils";

interface SmartImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  /** Shown while loading and whenever the image is missing or fails. */
  fallbackLabel?: string;
  loading?: "lazy" | "eager";
}

/**
 * Remote imagery (Unsplash, third-party results) regularly 404s or is blocked,
 * which left broken-image icons all over the UI. This renders a branded
 * monogram instead of a broken image, and covers the no-src case too.
 */
export function SmartImage({
  src,
  alt,
  className,
  fallbackLabel,
  loading = "lazy",
}: SmartImageProps) {
  const [failed, setFailed] = useState(false);

  // A new src deserves a fresh attempt.
  useEffect(() => setFailed(false), [src]);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-gradient-to-br from-secondary via-primary/80 to-foreground",
          className
        )}
        role="img"
        aria-label={alt}
      >
        <span className="font-serif italic text-white/25 text-[2.5em] leading-none select-none">
          {initialOf(fallbackLabel ?? alt)}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
