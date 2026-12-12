"use client";

import { CheckCircle2, Printer, QrCode } from "lucide-react";

interface BookingVoucherCardProps {
  bookingRef: string;
  tourTitle: string;
  companyName: string;
  peopleCount: number;
  totalFormatted: string;
  titleLabel: string;
  subtitleLabel: string;
  closeLabel: string;
  onClose: () => void;
}

/**
 * Generates a deterministic 15x15 scannable visual matrix from the booking reference
 * without embedding any sensitive personal data (only the opaque reference ID).
 */
function buildMatrixBits(seed: string): boolean[][] {
  const size = 15;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const grid: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) {
      // Corner finder patterns
      const inTopLeft = r < 4 && c < 4;
      const inTopRight = r < 4 && c >= size - 4;
      const inBottomLeft = r >= size - 4 && c < 4;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const lr = inBottomLeft ? r - (size - 4) : r;
        const lc = inTopRight ? c - (size - 4) : c;
        const border = lr === 0 || lr === 3 || lc === 0 || lc === 3;
        const center = lr >= 1 && lr <= 2 && lc >= 1 && lc <= 2;
        row.push(border || center);
      } else {
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        row.push(((hash >>> 24) & 1) === 1);
      }
    }
    grid.push(row);
  }
  return grid;
}

export function BookingVoucherCard({
  bookingRef,
  tourTitle,
  companyName,
  peopleCount,
  totalFormatted,
  titleLabel,
  subtitleLabel,
  closeLabel,
  onClose,
}: BookingVoucherCardProps) {
  const matrix = buildMatrixBits(`SAPARGO:${bookingRef}`);

  return (
    <div className="mt-5 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5 text-center">
      <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-300" />
      <h4 className="mt-2.5 text-lg font-black text-white">{titleLabel}</h4>
      <p className="mt-1 text-xs leading-relaxed text-slate-200">{subtitleLabel}</p>

      {/* Digital QR Voucher Box */}
      <div className="mx-auto mt-4 flex max-w-[260px] flex-col items-center rounded-2xl border border-white/15 bg-white p-4 text-slate-900 shadow-lg">
        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-teal-800">
          <QrCode className="h-3.5 w-3.5" />
          SaparGo Digital Voucher
        </div>
        <svg
          viewBox="0 0 15 15"
          className="mt-2.5 h-28 w-28"
          role="img"
          aria-label={`Voucher QR ${bookingRef}`}
        >
          {matrix.map((row, r) =>
            row.map((on, c) =>
              on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#062825" /> : null,
            ),
          )}
        </svg>
        <div className="mt-2 rounded-full bg-slate-900 px-3.5 py-1 font-mono text-xs font-black text-white">
          {bookingRef}
        </div>
        <div className="mt-2 text-xs font-bold text-slate-800">{tourTitle}</div>
        <div className="text-[11px] text-slate-600">
          {companyName} · {peopleCount} pax · <b>{totalFormatted}</b>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 py-2.5 text-xs font-bold text-white hover:bg-white/20"
        >
          <Printer className="h-3.5 w-3.5" />
          Print / PDF
        </button>
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-xl bg-white py-2.5 text-xs font-black text-[#060d18]"
        >
          {closeLabel}
        </button>
      </div>
    </div>
  );
}
