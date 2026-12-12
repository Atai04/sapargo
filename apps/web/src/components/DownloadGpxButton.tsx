"use client";

import type { DestinationPreview } from "@sapargo/shared";
import { Download } from "lucide-react";

interface DownloadGpxButtonProps {
  destination: DestinationPreview;
  label: string;
  className?: string;
}

export function DownloadGpxButton({
  destination,
  label,
  className = "",
}: DownloadGpxButtonProps) {
  return (
    <a
      href={`/api/offline/pack?slug=${encodeURIComponent(destination.slug)}&format=gpx`}
      download={`sapargo-${destination.slug}.gpx`}
      title="Open with Organic Maps or Maps.me"
      className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/30 ${className}`}
    >
      <Download className="h-3.5 w-3.5" />
      {label}
    </a>
  );
}
