"use client";

import { AlertTriangle, X } from "lucide-react";

interface OnayModaliProps {
  acik: boolean;
  baslik: string;
  mesaj: string;
  onayMetni?: string;
  iptalMetni?: string;
  tehlikeli?: boolean;
  onOnayla: () => void;
  onIptal: () => void;
}

export default function OnayModali({
  acik,
  baslik,
  mesaj,
  onayMetni = "Onayla",
  iptalMetni = "Vazgeç",
  tehlikeli = false,
  onOnayla,
  onIptal,
}: OnayModaliProps) {
  if (!acik) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onay-modal-baslik"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                tehlikeli
                  ? "bg-red-50 text-red-600"
                  : "bg-amber-50 text-amber-600"
              }`}
            >
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3
              id="onay-modal-baslik"
              className="text-base font-semibold text-slate-900"
            >
              {baslik}
            </h3>
          </div>
          <button
            type="button"
            onClick={onIptal}
            aria-label="Kapat"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">{mesaj}</p>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
          <button
            type="button"
            onClick={onIptal}
            className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 sm:min-h-0 sm:w-auto"
          >
            {iptalMetni}
          </button>
          <button
            type="button"
            onClick={onOnayla}
            className={`min-h-[44px] w-full rounded-lg px-4 py-2 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 sm:min-h-0 sm:w-auto ${
              tehlikeli
                ? "bg-red-600 hover:bg-red-700"
                : "bg-blue-700 hover:bg-blue-800"
            }`}
          >
            {onayMetni}
          </button>
        </div>
      </div>
    </div>
  );
}
