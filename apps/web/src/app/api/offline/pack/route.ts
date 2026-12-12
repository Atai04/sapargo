import { pickLocalizedField, isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import {
  FEATURED_DESTINATIONS,
  OFFLINE_REGIONAL_PACKS,
  PHRASE_CARDS,
  type DestinationPreview,
} from "@sapargo/shared";
import { NextResponse } from "next/server";

function escapeXml(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildCombinedGpx(title: string, dests: readonly DestinationPreview[]): string {
  const waypoints = dests
    .flatMap((dest) => {
      const mainWp = `  <wpt lat="${dest.latitude}" lon="${dest.longitude}">
    <ele>${dest.elevationMeters}</ele>
    <name>${escapeXml(dest.nameI18n.en)}</name>
    <desc>${escapeXml(dest.summaryI18n.en)}</desc>
  </wpt>`;
      const subs = dest.waypoints.map(
        (wp) => `  <wpt lat="${wp.latitude}" lon="${wp.longitude}">
    <ele>${wp.elevationMeters}</ele>
    <name>${escapeXml(`${dest.nameI18n.en} — ${wp.name}`)}</name>
    <type>${escapeXml(wp.kind)}</type>
  </wpt>`,
      );
      return [mainWp, ...subs];
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="SaparGo Kyrgyzstan" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${escapeXml(title)}</name>
    <desc>SaparGo Offline GPX Pack — Open with Organic Maps, Maps.me, or Garmin</desc>
  </metadata>
${waypoints}
</gpx>`;
}

function buildPrintableOfflineGuide(
  title: string,
  locale: SupportedLocale,
  dests: readonly DestinationPreview[],
): string {
  const routeCards = dests
    .map((d) => {
      const wps = d.waypoints
        .map(
          (w) =>
            `<li><strong>${escapeXml(w.name)}</strong> (${w.kind}, ${w.elevationMeters}m) — <code>${w.latitude.toFixed(4)}, ${w.longitude.toFixed(4)}</code></li>`,
        )
        .join("");
      return `<article class="card">
        <h3>${escapeXml(pickLocalizedField(d.nameI18n, locale))} <span class="badge">${d.elevationMeters} m</span></h3>
        <p>${escapeXml(pickLocalizedField(d.summaryI18n, locale))}</p>
        <p class="meta">GPS: ${d.latitude.toFixed(4)}° N, ${d.longitude.toFixed(4)}° E • ${d.requiresBorderPermit ? "Border Permit REQUIRED (gps.gov.kg)" : "No Border Permit Needed"}</p>
        <ul>${wps}</ul>
      </article>`;
    })
    .join("");

  const phraseRows = PHRASE_CARDS.slice(0, 10)
    .map(
      (p) =>
        `<tr><td>${escapeXml(pickLocalizedField(p.meaningI18n, locale))}</td><td><strong>${escapeXml(p.kyrgyz)}</strong><br><small>${escapeXml(p.kyrgyzPhonetic)}</small></td><td><strong>${escapeXml(p.russian)}</strong></td></tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SaparGo Offline Guide — ${escapeXml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 18px; line-height: 1.5; }
    .wrap { max-width: 780px; margin: 0 auto; }
    .topbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; background: #0f4c5c; color: #fff; padding: 16px 20px; border-radius: 18px; margin-bottom: 16px; }
    .topbar h1 { margin: 0; font-size: 20px; }
    .topbar p { margin: 4px 0 0; font-size: 12px; opacity: 0.85; }
    .btn { background: #19b22e; color: #fff; border: 0; border-radius: 999px; padding: 10px 16px; font-size: 13px; font-weight: 800; cursor: pointer; }
    .sos { background: #fef2f2; border: 1.5px solid #ef4444; color: #7f1d1d; border-radius: 14px; padding: 12px 16px; font-size: 13px; margin-bottom: 16px; }
    .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 16px; margin-bottom: 12px; page-break-inside: avoid; }
    .card h3 { margin: 0 0 6px; font-size: 16px; }
    .badge { display: inline-block; background: #e0f2fe; color: #0369a1; font-size: 11px; padding: 2px 8px; border-radius: 999px; margin-left: 6px; }
    .meta { color: #0f766e; font-size: 12px; font-weight: 700; margin: 8px 0; }
    ul { padding-left: 18px; margin: 6px 0 0; font-size: 12.5px; }
    table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; font-size: 12.5px; }
    th { background: #f1f5f9; text-align: left; padding: 10px; font-size: 12px; }
    td { padding: 9px 10px; border-top: 1px solid #e2e8f0; vertical-align: top; }
    @media print { .no-print { display: none !important; } body { background: #fff; padding: 0; } }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="topbar">
      <div>
        <h1>SaparGo — ${escapeXml(title)}</h1>
        <p>100% Offline Mountain Survival Guide • Save as PDF on iPhone/Android (Share → Print / Save to Books)</p>
      </div>
      <button class="btn no-print" onclick="window.print()">📄 Save as PDF / Print</button>
    </div>

    <div class="sos">
      <strong>Kyrgyzstan Emergency SOS:</strong> Unified <strong>112</strong> • Police <strong>102</strong> • Ambulance <strong>103</strong> • Mountain Rescue <strong>161</strong> • SaparGo 24/7 WhatsApp: <strong>+996 709 391 777</strong>
    </div>

    <h2>Routes &amp; GPS Waypoints</h2>
    ${routeCards}

    <h2>Offline Kyrgyz &amp; Russian Phrasebook</h2>
    <table>
      <thead><tr><th>Meaning</th><th>Kyrgyz (KY)</th><th>Russian (RU)</th></tr></thead>
      <tbody>${phraseRows}</tbody>
    </table>
  </div>
</body>
</html>`;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const packId = url.searchParams.get("pack") ?? "";
  const slug = url.searchParams.get("slug") ?? "";
  const format = url.searchParams.get("format") === "guide" ? "guide" : "gpx";
  const rawLocale = url.searchParams.get("locale") ?? "en";
  const locale: SupportedLocale = isValidLocale(rawLocale) ? rawLocale : "en";

  let title = "SaparGo Kyrgyzstan";
  let filenameBase = "sapargo-kyrgyzstan";
  let dests: DestinationPreview[] = [];

  if (packId) {
    const pack = OFFLINE_REGIONAL_PACKS.find((p) => p.id === packId);
    if (!pack) {
      return NextResponse.json({ error: "Pack not found" }, { status: 404 });
    }
    title = pickLocalizedField(pack.titleI18n, locale);
    filenameBase = `sapargo-${pack.id}`;
    dests = pack.destinationSlugs
      .map((s) => FEATURED_DESTINATIONS.find((d) => d.slug === s))
      .filter((d): d is DestinationPreview => Boolean(d));
  } else if (slug) {
    const dest = FEATURED_DESTINATIONS.find((d) => d.slug === slug);
    if (!dest) {
      return NextResponse.json({ error: "Destination not found" }, { status: 404 });
    }
    title = pickLocalizedField(dest.nameI18n, locale);
    filenameBase = `sapargo-${dest.slug}`;
    dests = [dest];
  } else {
    dests = [...FEATURED_DESTINATIONS];
  }

  if (format === "guide") {
    const html = buildPrintableOfflineGuide(title, locale, dests);
    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  const gpx = buildCombinedGpx(title, dests);
  return new NextResponse(gpx, {
    status: 200,
    headers: {
      "Content-Type": "application/gpx+xml; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filenameBase}.gpx"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
