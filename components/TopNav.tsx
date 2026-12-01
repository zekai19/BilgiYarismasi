"use client";

import { useState } from "react";
import { Menu, Plus, X } from "lucide-react";
import { AktifSekme } from "@/lib/types";

interface TopNavProps {
  aktifSekme: AktifSekme;
  bankaSayisi: number;
  gozdenGecirmeSayisi: number;
  onSekmeSec: (sekme: AktifSekme) => void;
  onYeniSoruAc: () => void;
}

export default function TopNav({
  aktifSekme,
  bankaSayisi,
  gozdenGecirmeSayisi,
  onSekmeSec,
  onYeniSoruAc,
}: TopNavProps) {
  const [mobilMenuAcik, setMobilMenuAcik] = useState(false);

  const sekmeSecVeKapat = (sekme: AktifSekme) => {
    onSekmeSec(sekme);
    setMobilMenuAcik(false);
  };

  const navOgeleri: Array<{
    id: AktifSekme;
    etiket: string;
    sayi?: number;
  }> = [
    {
      id: "belgeden-cikar",
      etiket: "Belgeden Soru Çıkar",
      sayi: gozdenGecirmeSayisi > 0 ? gozdenGecirmeSayisi : undefined,
    },
    {
      id: "soru-bankasi",
      etiket: "Soru Bankası",
      sayi: bankaSayisi > 0 ? bankaSayisi : undefined,
    },
    {
      id: "yedekleme",
      etiket: "Yedekleme",
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Bölge 1: Marka başlığı (tek satır) */}
        <button
          type="button"
          onClick={() => sekmeSecVeKapat("belgeden-cikar")}
          className="text-left text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 sm:text-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Bilgi Yarışması
        </button>

        {/* Bölge 2: Ana gezinme bağlantıları (masaüstü lg ve üzeri) */}
        <nav
          aria-label="Ana menü"
          className="hidden lg:flex items-center gap-6 text-sm font-medium"
        >
          {navOgeleri.map((oge) => {
            const aktif = aktifSekme === oge.id;
            return (
              <button
                key={oge.id}
                type="button"
                onClick={() => sekmeSecVeKapat(oge.id)}
                aria-current={aktif ? "page" : undefined}
                className={`relative py-5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                  aktif
                    ? "text-blue-700 font-semibold"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <span>{oge.etiket}</span>
                {typeof oge.sayi === "number" && (
                  <span className="ml-1.5 font-mono text-xs tabular-nums text-slate-500">
                    ({oge.sayi})
                  </span>
                )}
                {aktif && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700"
                  />
                )}
              </button>
            );
          })}

          <span
            aria-disabled="true"
            title="Yarışma ekranı bir sonraki sürümde eklenecektir"
            className="py-5 text-slate-400 cursor-not-allowed select-none whitespace-nowrap shrink-0"
          >
            Yarışma (yakında)
          </span>
        </nav>

        {/* Bölge 3: Tek birincil eylem düğmesi + mobil/tablet menü açıcı */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onYeniSoruAc}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 sm:px-4 sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Yeni Soru</span>
          </button>

          <button
            type="button"
            onClick={() => setMobilMenuAcik((onceki) => !onceki)}
            aria-expanded={mobilMenuAcik}
            aria-label={mobilMenuAcik ? "Menüyü kapat" : "Menüyü aç"}
            className="inline-flex min-h-[40px] min-w-[40px] lg:hidden items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
          >
            {mobilMenuAcik ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobil ve tablet menü çekmecesi (< lg) */}
      {mobilMenuAcik && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 sm:px-6 lg:hidden">
          <nav aria-label="Mobil menü" className="flex flex-col gap-1">
            {navOgeleri.map((oge) => {
              const aktif = aktifSekme === oge.id;
              return (
                <button
                  key={oge.id}
                  type="button"
                  onClick={() => sekmeSecVeKapat(oge.id)}
                  className={`flex min-h-[44px] items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                    aktif
                      ? "bg-blue-50 text-blue-700 font-semibold"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{oge.etiket}</span>
                  {typeof oge.sayi === "number" && (
                    <span className="font-mono text-xs tabular-nums text-slate-500">
                      {oge.sayi}
                    </span>
                  )}
                </button>
              );
            })}
            <span
              aria-disabled="true"
              className="flex min-h-[44px] items-center px-3 py-2.5 text-sm text-slate-400 cursor-not-allowed"
            >
              Yarışma (yakında)
            </span>
          </nav>
        </div>
      )}
    </header>
  );
}
