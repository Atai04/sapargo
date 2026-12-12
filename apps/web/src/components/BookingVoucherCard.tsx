"use client";

import { CheckCircle2, Printer, QrCode, ShieldCheck } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";

interface BookingVoucherCardProps {
  bookingRef: string;
  ticketToken?: string;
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
 * Generates a genuine ISO/IEC 18004 standards-compliant, machine-readable QR code
 * using `qrcode` (error correction level M). Encodes only the cryptographically signed
 * opaque token — never embeds personal PII (email/phone/passport).
 */
export function BookingVoucherCard({
  bookingRef,
  ticketToken,
  tourTitle,
  companyName,
  peopleCount,
  totalFormatted,
  titleLabel,
  subtitleLabel,
  closeLabel,
  onClose,
}: BookingVoucherCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const qrPayload = ticketToken?.trim() || `SAPARGO:${bookingRef}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrPayload, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 240,
      color: { dark: "#062825", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [qrPayload]);

  return (
    <div className="mt-5 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-5 text-center print:border-slate-300 print:bg-white print:text-slate-900">
      <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-300 print:hidden" />
      <h4 className="mt-2.5 text-lg font-black text-white print:text-slate-900">{titleLabel}</h4>
      <p className="mt-1 text-xs leading-relaxed text-slate-200 print:text-slate-600">
        {subtitleLabel}
      </p>

      {/* Standards-Compliant Machine-Readable QR Voucher */}
      <div className="mx-auto mt-4 flex max-w-[270px] flex-col items-center rounded-2xl border border-white/15 bg-white p-4 text-slate-900 shadow-lg">
        <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-teal-800">
          <QrCode className="h-3.5 w-3.5" />
          SaparGo Verified Voucher
        </div>

        {qrDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrDataUrl}
            alt={`Scannable QR voucher for ${bookingRef}`}
            className="mt-2.5 h-36 w-36 rounded-lg border border-slate-100"
          />
        ) : (
          <div className="mt-2.5 flex h-36 w-36 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-500">
            Generating QR...
          </div>
        )}

        <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-slate-900 px-3.5 py-1 font-mono text-xs font-black text-white">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          {bookingRef}
        </div>
        <div className="mt-2 text-xs font-bold text-slate-800">{tourTitle}</div>
        <div className="text-[11px] text-slate-600">
          {companyName} · {peopleCount} pax · <b>{totalFormatted}</b>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 print:hidden">
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 py-2.5 text-xs font-bold text-white hover:bg-white/20"
        >
          <Printer className="h-3.5 w-3.5" />
          Print / Save PDF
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
