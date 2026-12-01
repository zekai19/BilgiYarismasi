"use client";

import { useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileUp,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  BankaSorusu,
  Zorluk,
  ZORLUK_ETIKETLERI,
} from "@/lib/types";
import { ayniSoruVarMi } from "@/lib/banka-storage";
import OnayModali from "./OnayModali";
import SoruDuzenleModal, { SoruFormVerisi } from "./SoruDuzenleModal";

interface SoruBankasiViewProps {
  sorular: BankaSorusu[];
  onSoruEkle: (veri: SoruFormVerisi) => void;
  onSoruGuncelle: (id: string, veri: SoruFormVerisi) => void;
  onSoruSil: (id: string) => void;
  onBelgedenCikaraGit: () => void;
}

export default function SoruBankasiView({
  sorular,
  onSoruEkle,
  onSoruGuncelle,
  onSoruSil,
  onBelgedenCikaraGit,
}: SoruBankasiViewProps) {
  const [aramaMetni, setAramaMetni] = useState("");
  const [konuFiltresi, setKonuFiltresi] = useState("TÜMÜ");
  const [zorlukFiltresi, setZorlukFiltresi] = useState<"TÜMÜ" | Zorluk>(
    "TÜMÜ"
  );
  const [acikSatirId, setAcikSatirId] = useState<string | null>(null);

  const [yeniSoruModaliAcik, setYeniSoruModaliAcik] = useState(false);
  const [duzenlenenSoru, setDuzenlenenSoru] = useState<BankaSorusu | null>(
    null
  );
  const [silinecekSoru, setSilinecekSoru] = useState<BankaSorusu | null>(null);

  const konuSecenekleri = useMemo(() => {
    const set = new Set<string>();
    sorular.forEach((s) => {
      if (s.konuEtiketi.trim()) set.add(s.konuEtiketi.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr-TR"));
  }, [sorular]);

  const filtrelenmisSorular = useMemo(() => {
    const aranan = aramaMetni.trim().toLocaleLowerCase("tr-TR");
    return sorular.filter((s) => {
      if (konuFiltresi !== "TÜMÜ" && s.konuEtiketi !== konuFiltresi) {
        return false;
      }
      if (zorlukFiltresi !== "TÜMÜ" && s.zorluk !== zorlukFiltresi) {
        return false;
      }
      if (!aranan) return true;
      const birlesik = [
        s.soru,
        ...s.secenekler,
        s.aciklama,
        s.konuEtiketi,
        s.belgedekiYeri,
        s.sinifSeviyesi,
      ]
        .join(" ")
        .toLocaleLowerCase("tr-TR");
      return birlesik.includes(aranan);
    });
  }, [sorular, aramaMetni, konuFiltresi, zorlukFiltresi]);

  const zorlukMetinRengi = (z: Zorluk) => {
    if (z === "kolay") return "text-emerald-700";
    if (z === "zor") return "text-red-700";
    return "text-amber-700";
  };

  const harfler = ["A", "B", "C", "D"];

  return (
    <div className="space-y-6">
      {/* Üst başlık ve ana eylem */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Soru Bankası
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Onaylanan ve elle eklenen tüm sorular bu tarayıcıda saklanır.
            Toplam{" "}
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {sorular.length}
            </span>{" "}
            soru kayıtlı.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setYeniSoruModaliAcik(true)}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 sm:min-h-0 sm:w-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Yeni Soru</span>
        </button>
      </div>

      {/* Filtreleme ve arama çubuğu */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          {/* Arama */}
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={aramaMetni}
              onChange={(e) => setAramaMetni(e.target.value)}
              placeholder="Soru, seçenek, açıklama veya kaynak ara..."
              aria-label="Soru bankasında ara"
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          {/* Konu filtresi */}
          <div className="sm:w-64">
            <select
              aria-label="Konu etiketine göre süz"
              value={konuFiltresi}
              onChange={(e) => setKonuFiltresi(e.target.value)}
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            >
              <option value="TÜMÜ">Tüm Konu Etiketleri</option>
              {konuSecenekleri.map((konu) => (
                <option key={konu} value={konu}>
                  {konu}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Zorluk segmentli süzgeç */}
        <div
          role="group"
          aria-label="Zorluğa göre süz"
          className="grid w-full grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1 sm:inline-flex sm:w-auto sm:items-center"
        >
          {(
            [
              { deger: "TÜMÜ", etiket: "Tümü" },
              { deger: "kolay", etiket: "Kolay" },
              { deger: "orta", etiket: "Orta" },
              { deger: "zor", etiket: "Zor" },
            ] as const
          ).map((sec) => {
            const aktif = zorlukFiltresi === sec.deger;
            return (
              <button
                key={sec.deger}
                type="button"
                onClick={() => setZorlukFiltresi(sec.deger)}
                className={`min-h-[36px] rounded-md px-2.5 py-1.5 text-center text-xs font-medium transition-colors whitespace-nowrap shrink-0 sm:min-h-0 sm:px-3 ${
                  aktif
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {sec.etiket}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tablo / Mobil liste veya boş durum */}
      {sorular.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <h2 className="text-base font-semibold text-slate-900">
            Soru bankanız henüz boş
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
            Bir ders belgesinden soru çıkarabilir veya elle yeni bir soru
            ekleyebilirsiniz.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onBelgedenCikaraGit}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 sm:min-h-0 sm:w-auto"
            >
              <FileUp className="h-4 w-4" aria-hidden="true" />
              <span>Belgeden Soru Çıkar</span>
            </button>
            <button
              type="button"
              onClick={() => setYeniSoruModaliAcik(true)}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 whitespace-nowrap shrink-0 sm:min-h-0 sm:w-auto"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Yeni Soru</span>
            </button>
          </div>
        </div>
      ) : filtrelenmisSorular.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-800">
            Arama ve süzme ölçütlerinize uygun soru bulunamadı.
          </p>
          <button
            type="button"
            onClick={() => {
              setAramaMetni("");
              setKonuFiltresi("TÜMÜ");
              setZorlukFiltresi("TÜMÜ");
            }}
            className="mt-3 text-sm font-medium text-blue-700 hover:underline"
          >
            Filtreleri temizle
          </button>
        </div>
      ) : (
        <>
          {/* Mobil / Küçük ekran görünümü (< md): Yatay kaydırmasız duyarlı liste */}
          <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white md:hidden">
            {filtrelenmisSorular.map((soru, index) => {
              const detayAcik = acikSatirId === soru.id;
              return (
                <article key={soru.id} className="space-y-3 p-4">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                    <span className="font-mono font-semibold tabular-nums text-slate-700">
                      #{index + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${zorlukMetinRengi(
                        soru.zorluk
                      )}`}
                    >
                      {ZORLUK_ETIKETLERI[soru.zorluk]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{soru.sinifSeviyesi}</span>
                    <span aria-hidden="true">·</span>
                    <span>{soru.konuEtiketi}</span>
                    <span aria-hidden="true">·</span>
                    <span>{soru.belgedekiYeri}</span>
                  </div>

                  <p className="text-sm font-medium leading-snug text-slate-900">
                    {soru.soru}
                  </p>

                  <p className="text-xs font-medium text-emerald-700">
                    Doğru Cevap: {soru.dogruCevap}
                  </p>

                  <button
                    type="button"
                    onClick={() => setAcikSatirId(detayAcik ? null : soru.id)}
                    className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                  >
                    {detayAcik ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" />
                        Seçenekleri gizle
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" />
                        Seçenekler ve açıklama
                      </>
                    )}
                  </button>

                  {detayAcik && (
                    <div className="space-y-2 border-t border-slate-100 pt-2.5">
                      <ul className="space-y-1 text-xs">
                        {soru.secenekler.map((sec, idx) => {
                          const dogru = sec === soru.dogruCevap;
                          return (
                            <li
                              key={idx}
                              className={`flex items-center gap-1.5 ${
                                dogru
                                  ? "font-semibold text-emerald-800"
                                  : "text-slate-600"
                              }`}
                            >
                              <span className="font-mono text-slate-400">
                                {harfler[idx]}.
                              </span>
                              <span>{sec}</span>
                              {dogru && (
                                <Check
                                  className="h-3.5 w-3.5 text-emerald-700"
                                  aria-hidden="true"
                                />
                              )}
                            </li>
                          );
                        })}
                      </ul>
                      <p className="text-xs text-slate-600">
                        <span className="font-medium text-slate-800">
                          Açıklama:{" "}
                        </span>
                        {soru.aciklama}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        Kimlik: {soru.id}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setDuzenlenenSoru(soru)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Düzenle</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSilinecekSoru(soru)}
                      className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sil</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Masaüstü / Tablet tablo görünümü (md ve üzeri) */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th scope="col" className="w-12 px-4 py-3 font-mono">
                      #
                    </th>
                    <th scope="col" className="min-w-[260px] px-4 py-3">
                      Soru ve Doğru Cevap
                    </th>
                    <th scope="col" className="min-w-[140px] px-4 py-3">
                      Konu Etiketi
                    </th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3">
                      Sınıf
                    </th>
                    <th scope="col" className="whitespace-nowrap px-4 py-3">
                      Zorluk
                    </th>
                    <th scope="col" className="min-w-[120px] px-4 py-3">
                      Belgedeki Yeri
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 text-right"
                    >
                      İşlemler
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {filtrelenmisSorular.map((soru, index) => {
                    const detayAcik = acikSatirId === soru.id;
                    return (
                      <tr
                        key={soru.id}
                        className="align-top transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-500">
                          {index + 1}
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="space-y-1.5">
                            <p className="font-medium leading-snug text-slate-900">
                              {soru.soru}
                            </p>
                            <p className="text-xs text-emerald-700 font-medium">
                              Doğru Cevap: {soru.dogruCevap}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setAcikSatirId(detayAcik ? null : soru.id)
                              }
                              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                            >
                              {detayAcik ? (
                                <>
                                  <ChevronUp className="h-3.5 w-3.5" />
                                  Seçenekleri gizle
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="h-3.5 w-3.5" />
                                  Seçenekler ve açıklama
                                </>
                              )}
                            </button>

                            {detayAcik && (
                              <div className="mt-2 space-y-2 border-t border-slate-100 pt-2.5">
                                <ul className="space-y-1 text-xs">
                                  {soru.secenekler.map((sec, idx) => {
                                    const dogru = sec === soru.dogruCevap;
                                    return (
                                      <li
                                        key={idx}
                                        className={`flex items-center gap-1.5 ${
                                          dogru
                                            ? "font-semibold text-emerald-800"
                                            : "text-slate-600"
                                        }`}
                                      >
                                        <span className="font-mono text-slate-400">
                                          {harfler[idx]}.
                                        </span>
                                        <span>{sec}</span>
                                        {dogru && (
                                          <Check
                                            className="h-3.5 w-3.5 text-emerald-700"
                                            aria-hidden="true"
                                          />
                                        )}
                                      </li>
                                    );
                                  })}
                                </ul>
                                <p className="text-xs text-slate-600">
                                  <span className="font-medium text-slate-800">
                                    Açıklama:{" "}
                                  </span>
                                  {soru.aciklama}
                                </p>
                                <p className="font-mono text-[11px] text-slate-400">
                                  Kimlik: {soru.id}
                                </p>
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-xs text-slate-700">
                          {soru.konuEtiketi}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-700">
                          {soru.sinifSeviyesi}
                        </td>

                        <td
                          className={`whitespace-nowrap px-4 py-3.5 text-xs font-semibold ${zorlukMetinRengi(
                            soru.zorluk
                          )}`}
                        >
                          {ZORLUK_ETIKETLERI[soru.zorluk]}
                        </td>

                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {soru.belgedekiYeri}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDuzenlenenSoru(soru)}
                              aria-label="Soruyu düzenle"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Düzenle</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setSilinecekSoru(soru)}
                              aria-label="Soruyu sil"
                              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Sil</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Elle Yeni Soru ekleme modalı */}
      <SoruDuzenleModal
        acik={yeniSoruModaliAcik}
        baslik="Yeni Soru Ekle"
        tekrarKontrol={(metin) => ayniSoruVarMi(sorular, metin)}
        onKaydet={(veri) => {
          onSoruEkle(veri);
          setYeniSoruModaliAcik(false);
        }}
        onKapat={() => setYeniSoruModaliAcik(false)}
      />

      {/* Bankadaki soruyu düzenleme modalı */}
      <SoruDuzenleModal
        acik={duzenlenenSoru !== null}
        baslik="Bankadaki Soruyu Düzenle"
        baslangicVerisi={duzenlenenSoru ?? undefined}
        tekrarKontrol={(metin) =>
          ayniSoruVarMi(sorular, metin, duzenlenenSoru?.id)
        }
        onKaydet={(veri) => {
          if (duzenlenenSoru) {
            onSoruGuncelle(duzenlenenSoru.id, veri);
          }
          setDuzenlenenSoru(null);
        }}
        onKapat={() => setDuzenlenenSoru(null)}
      />

      {/* Silme onayı */}
      <OnayModali
        acik={silinecekSoru !== null}
        baslik="Soruyu Sil"
        mesaj={
          silinecekSoru
            ? `"${silinecekSoru.soru}" sorusu soru bankasından kalıcı olarak silinecek. Devam etmek istiyor musunuz?`
            : ""
        }
        onayMetni="Sil"
        iptalMetni="Vazgeç"
        tehlikeli
        onOnayla={() => {
          if (silinecekSoru) {
            onSoruSil(silinecekSoru.id);
          }
          setSilinecekSoru(null);
        }}
        onIptal={() => setSilinecekSoru(null)}
      />
    </div>
  );
}
