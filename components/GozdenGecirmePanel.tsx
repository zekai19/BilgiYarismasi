"use client";

import { useState } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Pencil,
  Save,
  Trash2,
} from "lucide-react";
import {
  BankaSorusu,
  GozdenGecirmeSorusu,
  ZORLUK_ETIKETLERI,
} from "@/lib/types";
import { ayniSoruVarMi } from "@/lib/banka-storage";
import SoruDuzenleModal, { SoruFormVerisi } from "./SoruDuzenleModal";

interface GozdenGecirmePanelProps {
  sorular: GozdenGecirmeSorusu[];
  mevcutBanka: BankaSorusu[];
  onSorularDegistir: (guncel: GozdenGecirmeSorusu[]) => void;
  onOnaylananlariKaydet: (onaylananlar: GozdenGecirmeSorusu[]) => {
    eklenenSayisi: number;
    atlananTekrarlar: string[];
  };
  onBankayaGit: () => void;
}

export default function GozdenGecirmePanel({
  sorular,
  mevcutBanka,
  onSorularDegistir,
  onOnaylananlariKaydet,
  onBankayaGit,
}: GozdenGecirmePanelProps) {
  const [duzenlenenSoru, setDuzenlenenSoru] =
    useState<GozdenGecirmeSorusu | null>(null);
  const [kayitSonucu, setKayitSonucu] = useState<{
    eklenenSayisi: number;
    atlananTekrarlar: string[];
  } | null>(null);

  const onaylananlar = sorular.filter((s) => s.onaylandi);
  const onaylananSayisi = onaylananlar.length;

  const onayDurumuDegistir = (geciciId: string) => {
    setKayitSonucu(null);
    onSorularDegistir(
      sorular.map((s) =>
        s.geciciId === geciciId ? { ...s, onaylandi: !s.onaylandi } : s
      )
    );
  };

  const tumunuOnayla = () => {
    setKayitSonucu(null);
    const hepsiOnayli = sorular.every((s) => s.onaylandi);
    onSorularDegistir(
      sorular.map((s) => ({ ...s, onaylandi: !hepsiOnayli }))
    );
  };

  const soruSil = (geciciId: string) => {
    setKayitSonucu(null);
    onSorularDegistir(sorular.filter((s) => s.geciciId !== geciciId));
  };

  const duzenlemeKaydet = (veri: SoruFormVerisi) => {
    if (!duzenlenenSoru) return;
    setKayitSonucu(null);
    onSorularDegistir(
      sorular.map((s) =>
        s.geciciId === duzenlenenSoru.geciciId
          ? {
              ...s,
              ...veri,
            }
          : s
      )
    );
    setDuzenlenenSoru(null);
  };

  const bankayaKaydet = () => {
    if (onaylananSayisi === 0) return;
    const sonuc = onOnaylananlariKaydet(onaylananlar);
    setKayitSonucu(sonuc);
  };

  const harfler = ["A", "B", "C", "D"];

  return (
    <section
      aria-labelledby="gozden-gecirme-baslik"
      className="space-y-6 border-t border-slate-200 pt-8"
    >
      {/* Üst kontrol çubuğu */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2
            id="gozden-gecirme-baslik"
            className="text-lg font-semibold text-slate-900 sm:text-xl"
          >
            Gözden Geçirme Ekranı
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Onaylanmayan sorular bankaya eklenmez. Sayfadan çıkarsanız
            kaydedilmeyen sorular silinir.
          </p>
          <p className="mt-2 font-mono text-xs tabular-nums text-slate-500">
            Toplam {sorular.length} soru · Onaylanan {onaylananSayisi} soru
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 shrink-0">
          {sorular.length > 0 && (
            <button
              type="button"
              onClick={tumunuOnayla}
              className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 sm:min-h-0 sm:w-auto"
            >
              {sorular.every((s) => s.onaylandi)
                ? "Onayları Kaldır"
                : "Tümünü Onayla"}
            </button>
          )}
          <button
            type="button"
            onClick={bankayaKaydet}
            disabled={onaylananSayisi === 0}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 whitespace-nowrap shrink-0 sm:min-h-0 sm:w-auto"
          >
            <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">
              Onaylananları Bankaya Kaydet ({onaylananSayisi})
            </span>
          </button>
        </div>
      </div>

      {/* Kayıt sonucu bildirimi */}
      {kayitSonucu && (
        <div className="space-y-3">
          {kayitSonucu.eklenenSayisi > 0 && (
            <div
              role="status"
              className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
                <span>
                  <strong className="tabular-nums">
                    {kayitSonucu.eklenenSayisi}
                  </strong>{" "}
                  onaylanan soru soru bankasına kaydedildi.
                </span>
              </div>
              <button
                type="button"
                onClick={onBankayaGit}
                className="min-h-[40px] w-full rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 whitespace-nowrap shrink-0 sm:min-h-0 sm:w-auto"
              >
                Soru Bankasına Git
              </button>
            </div>
          )}

          {kayitSonucu.atlananTekrarlar.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <p className="font-medium">
                    Aşağıdaki sorular bankada zaten bulunduğu için tekrar
                    eklenmedi:
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs text-amber-800">
                    {kayitSonucu.atlananTekrarlar.map((metin, i) => (
                      <li key={i}>{metin}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Soru kartları */}
      {sorular.length > 0 && (
        <div className="space-y-4">
          {sorular.map((soru, index) => {
            const bankadaVar = ayniSoruVarMi(mevcutBanka, soru.soru);

            return (
              <motion.article
                key={soru.geciciId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className={`rounded-xl border bg-white p-4 transition-colors sm:p-6 ${
                  soru.onaylandi
                    ? "border-emerald-300 ring-1 ring-emerald-200"
                    : "border-slate-200"
                }`}
              >
                {/* Üst metadata satırı (kapsülsüz, sade ayraçlı metin) */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 sm:gap-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="font-mono font-medium tabular-nums text-slate-700">
                      Soru #{index + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-slate-700">
                      {ZORLUK_ETIKETLERI[soru.zorluk]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{soru.sinifSeviyesi}</span>
                    <span aria-hidden="true">·</span>
                    <span>{soru.konuEtiketi}</span>
                    <span aria-hidden="true">·</span>
                    <span>Kaynak: {soru.belgedekiYeri}</span>
                  </div>

                  {soru.onaylandi ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Onaylandı
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-slate-400">
                      Onay bekliyor
                    </span>
                  )}
                </div>

                {bankadaVar && (
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      Uyarı: Bu soru metni soru bankasında zaten bulunuyor.
                    </span>
                  </div>
                )}

                {/* Soru metni */}
                <h3 className="mt-4 text-base font-semibold leading-snug text-slate-900">
                  {soru.soru}
                </h3>

                {/* 4 seçenek */}
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {soru.secenekler.map((secenek, sIdx) => {
                    const dogru = secenek === soru.dogruCevap;
                    return (
                      <div
                        key={sIdx}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-sm ${
                          dogru
                            ? "border-emerald-300 bg-emerald-50 text-emerald-950 font-medium"
                            : "border-slate-200 bg-slate-50/50 text-slate-700"
                        }`}
                      >
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-500">
                            {harfler[sIdx]}.
                          </span>
                          <span>{secenek}</span>
                        </div>
                        {dogru && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Doğru Cevap
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Açıklama */}
                <p className="mt-4 text-sm text-slate-600">
                  <span className="font-medium text-slate-800">Açıklama: </span>
                  {soru.aciklama}
                </p>

                {/* Kart işlem düğmeleri */}
                <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 sm:flex sm:flex-wrap sm:items-center sm:justify-end sm:gap-2.5">
                  <button
                    type="button"
                    onClick={() => onayDurumuDegistir(soru.geciciId)}
                    className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 sm:min-h-0 sm:px-4 sm:text-sm ${
                      soru.onaylandi
                        ? "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{soru.onaylandi ? "Kaldır" : "Onayla"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDuzenlenenSoru(soru)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 sm:min-h-0 sm:px-4 sm:text-sm"
                  >
                    <Pencil className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Düzenle</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => soruSil(soru.geciciId)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 whitespace-nowrap shrink-0 sm:min-h-0 sm:px-4 sm:text-sm"
                  >
                    <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Sil</span>
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Soru düzenleme modalı */}
      <SoruDuzenleModal
        acik={duzenlenenSoru !== null}
        baslik="Soruyu Düzenle"
        baslangicVerisi={
          duzenlenenSoru
            ? {
                soru: duzenlenenSoru.soru,
                secenekler: duzenlenenSoru.secenekler,
                dogruCevap: duzenlenenSoru.dogruCevap,
                aciklama: duzenlenenSoru.aciklama,
                zorluk: duzenlenenSoru.zorluk,
                belgedekiYeri: duzenlenenSoru.belgedekiYeri,
                konuEtiketi: duzenlenenSoru.konuEtiketi,
                sinifSeviyesi: duzenlenenSoru.sinifSeviyesi,
              }
            : undefined
        }
        onKaydet={duzenlemeKaydet}
        onKapat={() => setDuzenlenenSoru(null)}
      />
    </section>
  );
}
