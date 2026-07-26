import React, { useState } from "react";

interface SmartImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string | null;
  alt: string;
  fallbackName?: string;
  fallbackType?: "avatar" | "card";
  className?: string;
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
    return `https://ui-avatars.com/api/?name=${name}&background=0a192f text-white&color=ffffff&size=512&font-size=0.33`;
  }
  return url;
}

export function SmartImage({
  src,
  alt,
  fallbackName,
  fallbackType = "card",
  className = "",
  onError,
  onLoad,
  ...props
}: SmartImageProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const reliableSrc = getReliableImageUrl(src, fallbackName);

  if (!reliableSrc || hasError) {
    if (fallbackType === "avatar") {
      return (
        <div className={`flex items-center justify-center bg-accent text-accent-foreground font-semibold text-xs select-none ${className}`}>
          {getInitials(fallbackName || alt)}
        </div>
      );
    }

    return (
      <div className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0a192f] via-[#112240] to-[#0a192f] text-slate-200 p-4 text-center select-none ${className}`}>
        <div className="w-12 h-12 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-lg font-bold text-white mb-1 shadow-inner">
          {getInitials(fallbackName || alt)}
        </div>
      </div>
    );
  }

  return (
    <img
      {...props}
      src={reliableSrc}
      alt={alt}
      className={`${className} transition-opacity duration-300 ${isLoaded ? "opacity-100" : "opacity-80"}`}
      onLoad={(e) => {
        setIsLoaded(true);
        if (onLoad) onLoad(e);
      }}
      onError={(e) => {
        setHasError(true);
        if (onError) onError(e);
      }}
    />
  );
}
