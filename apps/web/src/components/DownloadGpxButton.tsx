"use client";

import { generateDestinationGpx, type DestinationPreview } from "@sapargo/shared";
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
  function handleDownload() {
    const gpxXml = generateDestinationGpx(destination);
    const blob = new Blob([gpxXml], { type: "application/gpx+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `sapargo-${destination.slug}.gpx`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/30 ${className}`}
    >
      <Download className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
