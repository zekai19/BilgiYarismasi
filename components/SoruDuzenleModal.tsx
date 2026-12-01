"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import {
  BankaSorusu,
  SecenekDortlu,
  SINIF_SEVIYELERI,
  Zorluk,
} from "@/lib/types";

export interface SoruFormVerisi {
  soru: string;
  secenekler: SecenekDortlu;
  dogruCevap: string;
  aciklama: string;
  zorluk: Zorluk;
  belgedekiYeri: string;
  konuEtiketi: string;
  sinifSeviyesi: string;
}

interface SoruDuzenleModalProps {
  acik: boolean;
  baslik: string;
  baslangicVerisi?: Partial<BankaSorusu>;
  tekrarKontrol?: (soruMetni: string) => boolean;
  onKaydet: (veri: SoruFormVerisi) => void;
  onKapat: () => void;
}

interface SoruDuzenleFormIcerikProps {
  baslik: string;
  baslangicVerisi?: Partial<BankaSorusu>;
  tekrarKontrol?: (soruMetni: string) => boolean;
  onKaydet: (veri: SoruFormVerisi) => void;
  onKapat: () => void;
}

function SoruDuzenleFormIcerik({
  baslik,
  baslangicVerisi,
  tekrarKontrol,
  onKaydet,
  onKapat,
}: SoruDuzenleFormIcerikProps) {
  const basSecenekler: SecenekDortlu =
    baslangicVerisi?.secenekler && baslangicVerisi.secenekler.length === 4
      ? ([...baslangicVerisi.secenekler] as SecenekDortlu)
      : ["", "", "", ""];

  const bulunanIndeks = baslangicVerisi?.dogruCevap
    ? basSecenekler.findIndex((s) => s === baslangicVerisi.dogruCevap)
    : 0;

  const [soru, setSoru] = useState(baslangicVerisi?.soru ?? "");
  const [secenekler, setSecenekler] = useState<SecenekDortlu>(basSecenekler);
  const [dogruIndeks, setDogruIndeks] = useState<number>(
    bulunanIndeks >= 0 ? bulunanIndeks : 0
  );
  const [aciklama, setAciklama] = useState(baslangicVerisi?.aciklama ?? "");
  const [zorluk, setZorluk] = useState<Zorluk>(
    baslangicVerisi?.zorluk ?? "orta"
  );
  const [belgedekiYeri, setBelgedekiYeri] = useState(
    baslangicVerisi?.belgedekiYeri ?? ""
  );
  const [konuEtiketi, setKonuEtiketi] = useState(
    baslangicVerisi?.konuEtiketi ?? ""
  );
  const [sinifSeviyesi, setSinifSeviyesi] = useState(
    baslangicVerisi?.sinifSeviyesi ?? "7. Sınıf"
  );
  const [hata, setHata] = useState<string | null>(null);

  const secenekGuncelle = (indeks: number, deger: string) => {
    const kopya = [...secenekler] as SecenekDortlu;
    kopya[indeks] = deger;
    setSecenekler(kopya);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHata(null);

    const temizSoru = soru.trim();
    const temizSecenekler = secenekler.map((s) => s.trim()) as SecenekDortlu;
    const temizAciklama = aciklama.trim();
    const temizYer = belgedekiYeri.trim();
    const temizKonu = konuEtiketi.trim();

    if (!temizSoru) {
      setHata("Soru metni boş bırakılamaz.");
      return;
    }

    if (temizSecenekler.some((s) => !s)) {
      setHata("Tüm 4 seçenek alanı doldurulmalıdır.");
      return;
    }

    const benzersiz = new Set(
      temizSecenekler.map((s) => s.toLocaleLowerCase("tr-TR"))
    );
    if (benzersiz.size !== 4) {
      setHata("Seçeneklerin her biri birbirinden farklı olmalıdır.");
      return;
    }

    if (!temizAciklama) {
      setHata("Açıklama alanı boş bırakılamaz.");
      return;
    }

    if (!temizYer) {
      setHata("Belgedeki yeri (veya kaynak bilgisi) boş bırakılamaz.");
      return;
    }

    if (!temizKonu) {
      setHata("Konu etiketi boş bırakılamaz.");
      return;
    }

    if (tekrarKontrol && tekrarKontrol(temizSoru)) {
      setHata("Bu soru metni soru bankasında zaten mevcut.");
      return;
    }

    onKaydet({
      soru: temizSoru,
      secenekler: temizSecenekler,
      dogruCevap: temizSecenekler[dogruIndeks],
      aciklama: temizAciklama,
      zorluk,
      belgedekiYeri: temizYer,
      konuEtiketi: temizKonu,
      sinifSeviyesi,
    });
  };

  const harfler = ["A", "B", "C", "D"];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[1px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="soru-modal-baslik"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-xl sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3.5 sm:pb-4">
          <h2
            id="soru-modal-baslik"
            className="text-base font-semibold text-slate-900 sm:text-lg"
          >
            {baslik}
          </h2>
          <button
            type="button"
            onClick={onKapat}
            aria-label="Modalı kapat"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 sm:mt-5 sm:space-y-5">
          {hata && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{hata}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="modal-konu"
                className="block text-sm font-medium text-slate-700"
              >
                Konu Etiketi
              </label>
              <input
                id="modal-konu"
                type="text"
                value={konuEtiketi}
                onChange={(e) => setKonuEtiketi(e.target.value)}
                placeholder="Örn. 7. sınıf Fen, Kuvvet ve Enerji"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="modal-sinif"
                  className="block text-sm font-medium text-slate-700"
                >
                  Sınıf Seviyesi
                </label>
                <select
                  id="modal-sinif"
                  value={sinifSeviyesi}
                  onChange={(e) => setSinifSeviyesi(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  {SINIF_SEVIYELERI.map((sinif) => (
                    <option key={sinif} value={sinif}>
                      {sinif}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="modal-zorluk"
                  className="block text-sm font-medium text-slate-700"
                >
                  Zorluk
                </label>
                <select
                  id="modal-zorluk"
                  value={zorluk}
                  onChange={(e) => setZorluk(e.target.value as Zorluk)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                  <option value="kolay">Kolay</option>
                  <option value="orta">Orta</option>
                  <option value="zor">Zor</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-soru"
              className="block text-sm font-medium text-slate-700"
            >
              Soru Metni
            </label>
            <textarea
              id="modal-soru"
              rows={2}
              value={soru}
              onChange={(e) => setSoru(e.target.value)}
              placeholder="Soruyu buraya yazın..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="block text-sm font-medium text-slate-700">
                Seçenekler ve Doğru Cevap
              </span>
              <span className="text-xs text-slate-500">
                Doğru şıkkı işaretleyin
              </span>
            </div>
            <div className="mt-2 space-y-2.5">
              {secenekler.map((secenek, idx) => {
                const secili = dogruIndeks === idx;
                return (
                  <div
                    key={idx}
                    className={`flex items-center gap-2 rounded-lg border p-2 transition-colors sm:gap-2.5 ${
                      secili
                        ? "border-emerald-300 bg-emerald-50/50"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <label className="flex min-h-[36px] cursor-pointer items-center gap-2 pl-1 shrink-0">
                      <input
                        type="radio"
                        name="modal-dogru-secenek"
                        checked={secili}
                        onChange={() => setDogruIndeks(idx)}
                        className="h-4 w-4 accent-emerald-600"
                      />
                      <span className="font-mono text-xs font-semibold text-slate-600">
                        {harfler[idx]}
                      </span>
                    </label>
                    <input
                      type="text"
                      value={secenek}
                      onChange={(e) => secenekGuncelle(idx, e.target.value)}
                      placeholder={`${harfler[idx]} seçeneği`}
                      className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                    />
                    {secili && (
                      <span
                        title="Doğru cevap"
                        className="inline-flex items-center gap-1 pr-1 text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0 sm:pr-2"
                      >
                        <CheckCircle2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                        <span className="hidden sm:inline">Doğru</span>
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="modal-aciklama"
                className="block text-sm font-medium text-slate-700"
              >
                Açıklama (Tek Cümle)
              </label>
              <input
                id="modal-aciklama"
                type="text"
                value={aciklama}
                onChange={(e) => setAciklama(e.target.value)}
                placeholder="Doğru cevabın kısa açıklaması"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="modal-yer"
                className="block text-sm font-medium text-slate-700"
              >
                Belgedeki Yeri
              </label>
              <input
                id="modal-yer"
                type="text"
                value={belgedekiYeri}
                onChange={(e) => setBelgedekiYeri(e.target.value)}
                placeholder="Örn. Sayfa 4, Bölüm 2 veya Öğretmen Notu"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
            <button
              type="button"
              onClick={onKapat}
              className="min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 sm:min-h-0 sm:w-auto"
            >
              İptal
            </button>
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0 sm:min-h-0 sm:w-auto"
            >
              Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function SoruDuzenleModal({
  acik,
  baslik,
  baslangicVerisi,
  tekrarKontrol,
  onKaydet,
  onKapat,
}: SoruDuzenleModalProps) {
  if (!acik) return null;

  return (
    <SoruDuzenleFormIcerik
      key={baslangicVerisi?.id ?? baslangicVerisi?.soru ?? "yeni"}
      baslik={baslik}
      baslangicVerisi={baslangicVerisi}
      tekrarKontrol={tekrarKontrol}
      onKaydet={onKaydet}
      onKapat={onKapat}
    />
  );
}
