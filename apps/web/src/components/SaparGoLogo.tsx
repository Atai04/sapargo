import React from "react";

interface SaparGoLogoProps {
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg";
  subtitle?: string;
}

export function SaparGoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <img
      src="/images/sapargo-icon.png"
      alt="SaparGo"
      className={`${className} object-cover`}
    />
  );
}

export function SaparGoLogo({
  showWordmark = true,
  size = "md",
  subtitle,
}: SaparGoLogoProps) {
  const iconClass =
    size === "sm" ? "h-8 w-8" : size === "lg" ? "h-11 w-11" : "h-9 w-9";
  const textClass =
    size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg";

  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="overflow-hidden rounded-xl shadow-lg shadow-black/40 ring-1 ring-white/20 transition-transform group-hover:scale-105">
        <SaparGoMark className={iconClass} />
      </span>
      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className={`${textClass} font-black tracking-tight`}>
            <span className="text-white">Sapar</span>
            <span className="text-teal-300">Go</span>
          </span>
          {subtitle && (
            <span className="mt-0.5 text-[10px] font-semibold text-teal-300/90">
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
