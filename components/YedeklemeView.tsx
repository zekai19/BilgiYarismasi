"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileJson,
  Send,
  Upload,
} from "lucide-react";
import {
  BankaSorusu,
  GozdenGecirmeSorusu,
  IceAktarmaDenetimSonucu,
  SINIF_SEVIYELERI,
} from "@/lib/types";
import {
  denetleIceAktarilanSorular,
  jsonDisaAktarMetniOlustur,
} from "@/lib/banka-storage";

interface YedeklemeViewProps {
  bankaSorulari: BankaSorusu[];
  onGozdenGecirmeyeGonder: (gecerliSorular: GozdenGecirmeSorusu[]) => void;
}

export default function YedeklemeView({
  bankaSorulari,
  onGozdenGecirmeyeGonder,
}: YedeklemeViewProps) {
  const jsonDosyaRef = useRef<HTMLInputElement | null>(null);

  const [seciliKonu, setSeciliKonu] = useState("TÜMÜ");
  const [disaAktarMesaji, setDisaAktarMesaji] = useState<string | null>(null);

  const [jsonMetni, setJsonMetni] = useState("");
  const [varsayilanKonu, setVarsayilanKonu] = useState("Genel");
  const [varsayilanSinif, setVarsayilanSinif] = useState("Genel");
  const [denetimSonucu, setDenetimSonucu] =
    useState<IceAktarmaDenetimSonucu | null>(null);

  const konuSecenekleri = useMemo(() => {
    const set = new Set<string>();
    bankaSorulari.forEach((s) => {
      if (s.konuEtiketi.trim()) set.add(s.konuEtiketi.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, "tr-TR"));
  }, [bankaSorulari]);

  const disaAktarilacakSayi = useMemo(() => {
    if (seciliKonu === "TÜMÜ") return bankaSorulari.length;
    return bankaSorulari.filter((s) => s.konuEtiketi === seciliKonu).length;
  }, [bankaSorulari, seciliKonu]);

  const handleDisaAktar = () => {
    if (disaAktarilacakSayi === 0) return;
    const icerik = jsonDisaAktarMetniOlustur(bankaSorulari, seciliKonu);
    const blob = new Blob([icerik], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const bugun = new Date().toISOString().slice(0, 10);
    const dosyaAdi =
      seciliKonu === "TÜMÜ"
        ? `soru-bankasi-yedek-${bugun}.json`
        : `soru-bankasi-${seciliKonu
            .toLocaleLowerCase("tr-TR")
            .replace(/[^a-z0-9çğıöşü]+/g, "-")
            .replace(/^-|-$/g, "")}-${bugun}.json`;

    const a = document.createElement("a");
    a.href = url;
    a.download = dosyaAdi;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setDisaAktarMesaji(
      `${disaAktarilacakSayi} soru JSON dosyası olarak indirildi.`
    );
  };

  const handleJsonDosyaSec = async (dosya: File | null) => {
    if (!dosya) return;
    const metin = await dosya.text();
    setJsonMetni(metin);
    setDenetimSonucu(null);
  };

  const handleDenetle = () => {
    const sonuc = denetleIceAktarilanSorular(
      jsonMetni,
      varsayilanKonu.trim() || "Genel",
      varsayilanSinif
    );
    setDenetimSonucu(sonuc);
  };

  const handleGozdenGecirmeyeGonder = () => {
    if (!denetimSonucu || denetimSonucu.gecerliSorular.length === 0) return;
    onGozdenGecirmeyeGonder(denetimSonucu.gecerliSorular);
  };

  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
          Yedekleme
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
          Soru bankanızı JSON olarak yedekleyebilir veya başka bir yedek
          dosyasındaki soruları denetleyip gözden geçirme ekranına
          aktarabilirsiniz.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Dışa Aktarma */}
        <section
          aria-labelledby="disa-aktar-baslik"
          className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-5"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <Download className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2
              id="disa-aktar-baslik"
              className="text-lg font-semibold text-slate-900"
            >
              Soruları Dışa Aktar
            </h2>
          </div>

          <p className="mt-2 text-sm text-slate-600">
            Bankanın tamamını veya belirli bir konu etiketindeki soruları JSON
            dosyası olarak indirin.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="yedek-konu-sec"
                className="block text-sm font-medium text-slate-700"
              >
                Aktarılacak Kapsam
              </label>
              <select
                id="yedek-konu-sec"
                value={seciliKonu}
                onChange={(e) => {
                  setSeciliKonu(e.target.value);
                  setDisaAktarMesaji(null);
                }}
                className="mt-1.5 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                <option value="TÜMÜ">Tüm Soru Bankası</option>
                {konuSecenekleri.map((konu) => (
                  <option key={konu} value={konu}>
                    {konu}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
              <span className="text-slate-600">Seçili kapsamdaki soru:</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {disaAktarilacakSayi} soru
              </span>
            </div>

            <button
              type="button"
              onClick={handleDisaAktar}
              disabled={disaAktarilacakSayi === 0}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 sm:min-h-0"
            >
              <FileJson className="h-4 w-4" aria-hidden="true" />
              <span>Soruları Dışa Aktar</span>
            </button>

            {disaAktarMesaji && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                <span>{disaAktarMesaji}</span>
              </div>
            )}
          </div>
        </section>

        {/* İçe Aktarma */}
        <section
          aria-labelledby="ice-aktar-baslik"
          className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-7"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <Upload className="h-4 w-4" aria-hidden="true" />
            </div>
            <h2
              id="ice-aktar-baslik"
              className="text-lg font-semibold text-slate-900"
            >
              Soruları İçe Aktar
            </h2>
          </div>

          <p className="mt-2 text-sm text-slate-600">
            JSON dosyası yükleyin veya metni aşağıya yapıştırın. Her kayıt
            denetlenir; yalnızca geçerli sorular gözden geçirme ekranına
            gönderilir.
          </p>

          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                ref={jsonDosyaRef}
                id="json-dosya-yukle"
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const dosya = e.target.files?.[0] ?? null;
                  void handleJsonDosyaSec(dosya);
                }}
                className="sr-only"
              />
              <label
                htmlFor="json-dosya-yukle"
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>JSON Dosyası Seç</span>
              </label>

              {jsonMetni.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setJsonMetni("");
                    setDenetimSonucu(null);
                    if (jsonDosyaRef.current) jsonDosyaRef.current.value = "";
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Alanı Temizle
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="json-metin-kutusu"
                className="block text-sm font-medium text-slate-700"
              >
                JSON İçeriği
              </label>
              <textarea
                id="json-metin-kutusu"
                rows={7}
                value={jsonMetni}
                onChange={(e) => {
                  setJsonMetni(e.target.value);
                  setDenetimSonucu(null);
                }}
                placeholder='[{"soru": "...", "secenekler": ["A", "B", "C", "D"], "dogruCevap": "A", "aciklama": "...", "zorluk": "kolay", "belgedekiYeri": "Sayfa 1"}]'
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50/40 px-3.5 py-2.5 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="varsayilan-konu"
                  className="block text-xs font-medium text-slate-600"
                >
                  Eksikse Kullanılacak Konu Etiketi
                </label>
                <input
                  id="varsayilan-konu"
                  type="text"
                  value={varsayilanKonu}
                  onChange={(e) => setVarsayilanKonu(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="varsayilan-sinif"
                  className="block text-xs font-medium text-slate-600"
                >
                  Eksikse Kullanılacak Sınıf Seviyesi
                </label>
                <select
                  id="varsayilan-sinif"
                  value={varsayilanSinif}
                  onChange={(e) => setVarsayilanSinif(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {SINIF_SEVIYELERI.map((sinif) => (
                    <option key={sinif} value={sinif}>
                      {sinif}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleDenetle}
                className="min-h-[44px] w-full rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 sm:min-h-0 sm:w-auto"
              >
                Kayıtları Denetle
              </button>
            </div>

            {/* Denetim Sonuçları */}
            {denetimSonucu && (
              <div className="space-y-4 border-t border-slate-200 pt-4">
                {denetimSonucu.yapisalHata ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                  >
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                    <span>{denetimSonucu.yapisalHata}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                      <span className="text-slate-700">
                        Toplam{" "}
                        <strong className="font-mono tabular-nums">
                          {denetimSonucu.toplamKayit}
                        </strong>{" "}
                        kayıt denetlendi:
                      </span>
                      <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                        <span className="font-semibold text-emerald-700">
                          {denetimSonucu.gecerliSorular.length} geçerli
                        </span>
                        <span className="font-semibold text-red-700">
                          {denetimSonucu.hataliKayitlar.length} hatalı
                        </span>
                      </div>
                    </div>

                    {/* Hatalı kayıtların satır satır dökümü */}
                    {denetimSonucu.hataliKayitlar.length > 0 && (
                      <div
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 p-4"
                      >
                        <div className="flex items-center gap-2 text-sm font-semibold text-red-900">
                          <AlertCircle className="h-4 w-4 text-red-600" />
                          <span>
                            Hatalı Kayıtlar (Gözden Geçirme Ekranına Alınmayacak)
                          </span>
                        </div>
                        <ul className="mt-3 max-h-60 space-y-2 overflow-y-auto text-xs text-red-900">
                          {denetimSonucu.hataliKayitlar.map((kayit) => (
                            <li
                              key={kayit.satirNo}
                              className="rounded-md border border-red-200 bg-white px-3 py-2"
                            >
                              <div className="font-mono font-semibold text-red-700">
                                Kayıt #{kayit.satirNo}
                                {kayit.hamVeri
                                  ? ` — "${kayit.hamVeri.slice(0, 70)}${
                                      kayit.hamVeri.length > 70 ? "..." : ""
                                    }"`
                                  : ""}
                              </div>
                              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-red-800">
                                {kayit.hatalar.map((hata, idx) => (
                                  <li key={idx}>{hata}</li>
                                ))}
                              </ul>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Geçerli olanları Gözden Geçirme ekranına gönder */}
                    {denetimSonucu.gecerliSorular.length > 0 ? (
                      <div className="flex flex-col gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2.5 text-sm text-emerald-900">
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
                          <span>
                            <strong className="font-mono tabular-nums">
                              {denetimSonucu.gecerliSorular.length}
                            </strong>{" "}
                            geçerli soru gözden geçirilmeye hazır.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleGozdenGecirmeyeGonder}
                          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 sm:min-h-0 sm:w-auto"
                        >
                          <Send className="h-4 w-4" aria-hidden="true" />
                          <span>Gözden Geçirme Ekranına Gönder</span>
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-600">
                        Gözden geçirme ekranına gönderilecek geçerli kayıt
                        bulunamadı.
                      </p>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
