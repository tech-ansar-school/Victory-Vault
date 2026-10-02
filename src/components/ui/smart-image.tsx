import React, { useState, useEffect } from "react";

interface SmartImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string | null;
  alt: string;
  fallbackName?: string;
  fallbackType?: "avatar" | "card";
  className?: string;
  deferLoad?: boolean;
}

export function getInitials(name?: string) {
  if (!name || !name.trim()) return "V";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

// Convert flaky pravatar URLs to reliable UI Avatars if needed
export function getReliableImageUrl(url?: string | null, fallbackName?: string): string | null {
  if (!url) return null;
  if (url.includes("i.pravatar.cc")) {
    const name = encodeURIComponent(fallbackName || "Student");
    return `https://ui-avatars.com/api/?name=${name}&background=0a192f&color=ffffff&size=512&font-size=0.33`;
  }
  return url;
}

export function SmartImage({
  src,
  alt,
  fallbackName,
  fallbackType = "card",
  className = "",
  deferLoad = true,
  onError,
  onLoad,
  ...props
}: SmartImageProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [canLoad, setCanLoad] = useState(!deferLoad);

  // Defer image loading until after the initial screen layout & text paint
  useEffect(() => {
    if (!deferLoad || canLoad) return;
    
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const handle = (window as any).requestIdleCallback(
        () => setCanLoad(true),
        { timeout: 100 }
      );
      return () => (window as any).cancelIdleCallback(handle);
    } else {
      const timer = setTimeout(() => setCanLoad(true), 30);
      return () => clearTimeout(timer);
    }
  }, [deferLoad, canLoad]);

  const reliableSrc = getReliableImageUrl(src, fallbackName);
  const initials = getInitials(fallbackName || alt);

  const placeholder =
    fallbackType === "avatar" ? (
      <div
        className={`flex items-center justify-center bg-accent text-accent-foreground font-semibold text-xs select-none ${className}`}
        aria-hidden="true"
      >
        {initials}
      </div>
    ) : (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0b3c5d] to-[#07263b] text-slate-100 p-4 text-center select-none ${className}`}
        aria-hidden="true"
      >
        <div className="w-12 h-12 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-lg font-bold text-white mb-1 shadow-inner">
          {initials}
        </div>
      </div>
    );

  if (!reliableSrc || hasError) {
    return placeholder;
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Background placeholder visible while image is deferred/loading */}
      {!isLoaded && (
        <div className="absolute inset-0 z-0">
          {placeholder}
        </div>
      )}

      {/* Image loads after first screen has mounted with low priority and async decoding */}
      {canLoad && (
        <img
          {...props}
          src={reliableSrc}
          alt={alt}
          loading="lazy"
          decoding="async"
          fetchPriority="low"
          className={`w-full h-full object-cover transition-opacity duration-300 relative z-1 ${
            isLoaded ? "opacity-100" : "opacity-0"
          }`}
          onLoad={(e) => {
            setIsLoaded(true);
            if (onLoad) onLoad(e);
          }}
          onError={(e) => {
            setHasError(true);
            if (onError) onError(e);
          }}
        />
      )}
    </div>
  );
}

