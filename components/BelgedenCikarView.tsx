"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  FileText,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import {
  BankaSorusu,
  CikarilanSoru,
  GozdenGecirmeSorusu,
  SINIF_SEVIYELERI,
} from "@/lib/types";
import { yeniKimlikUret } from "@/lib/banka-storage";
import GozdenGecirmePanel from "./GozdenGecirmePanel";
import OnayModali from "./OnayModali";

const MAKSIMUM_DOSYA_BOYUTU = 4 * 1024 * 1024; // 4 MB

interface BelgedenCikarViewProps {
  gozdenGecirmeSorulari: GozdenGecirmeSorusu[];
  mevcutBanka: BankaSorusu[];
  onGozdenGecirmeDegistir: (sorular: GozdenGecirmeSorusu[]) => void;
  onOnaylananlariKaydet: (onaylananlar: GozdenGecirmeSorusu[]) => {
    eklenenSayisi: number;
    atlananTekrarlar: string[];
  };
  onBankayaGit: () => void;
}

function varsayilanDagilimHesapla(toplam: number): {
  kolay: number;
  orta: number;
  zor: number;
} {
  const kolay = Math.max(1, Math.round(toplam * 0.3));
  const orta = Math.max(1, Math.round(toplam * 0.5));
  const zor = Math.max(0, toplam - kolay - orta);
  if (kolay + orta + zor !== toplam) {
    return { kolay, orta: toplam - kolay, zor: 0 };
  }
  return { kolay, orta, zor };
}

export default function BelgedenCikarView({
  gozdenGecirmeSorulari,
  mevcutBanka,
  onGozdenGecirmeDegistir,
  onOnaylananlariKaydet,
  onBankayaGit,
}: BelgedenCikarViewProps) {
  const dosyaInputRef = useRef<HTMLInputElement | null>(null);

  const [seciliDosya, setSeciliDosya] = useState<File | null>(null);
  const [konuEtiketi, setKonuEtiketi] = useState("");
  const [sinifSeviyesi, setSinifSeviyesi] = useState("7. Sınıf");
  const [soruSayisi, setSoruSayisi] = useState<number>(10);
  const [kolaySayisi, setKolaySayisi] = useState<number>(3);
  const [ortaSayisi, setOrtaSayisi] = useState<number>(5);
  const [zorSayisi, setZorSayisi] = useState<number>(2);

  const [yukleniyor, setYukleniyor] = useState(false);
  const [hataMesaji, setHataMesaji] = useState<string | null>(null);
  const [degisimOnayiAcik, setDegisimOnayiAcik] = useState(false);

  const zorlukToplami = kolaySayisi + ortaSayisi + zorSayisi;
  const dagilimGecerli = zorlukToplami === soruSayisi;

  const dosyaSec = (dosya: File | null) => {
    setHataMesaji(null);
    if (!dosya) {
      setSeciliDosya(null);
      return;
    }

    const uzanti = dosya.name.toLowerCase().split(".").pop() ?? "";
    if (uzanti !== "pdf" && uzanti !== "docx" && uzanti !== "txt") {
      setSeciliDosya(null);
      if (dosyaInputRef.current) dosyaInputRef.current.value = "";
      setHataMesaji(
        "Desteklenmeyen dosya türü. Yalnızca PDF, DOCX veya TXT dosyası yükleyebilirsiniz."
      );
      return;
    }

    if (dosya.size > MAKSIMUM_DOSYA_BOYUTU) {
      setSeciliDosya(null);
      if (dosyaInputRef.current) dosyaInputRef.current.value = "";
      setHataMesaji(
        "Dosya çok büyük. Belgeyi bölün ya da metnini TXT olarak kaydedin."
      );
      return;
    }

    setSeciliDosya(dosya);
  };

  const soruSayisiDegistir = (yeniSayi: number) => {
    const sinirli = Math.min(20, Math.max(5, Number.isNaN(yeniSayi) ? 5 : yeniSayi));
    setSoruSayisi(sinirli);
    const d = varsayilanDagilimHesapla(sinirli);
    setKolaySayisi(d.kolay);
    setOrtaSayisi(d.orta);
    setZorSayisi(d.zor);
  };

  const sorulariCikarIstegiGonder = async () => {
    if (!seciliDosya) {
      setHataMesaji("Lütfen önce PDF, DOCX veya TXT formatında bir belge yükleyin.");
      return;
    }

    if (seciliDosya.size > MAKSIMUM_DOSYA_BOYUTU) {
      setHataMesaji(
        "Dosya çok büyük. Belgeyi bölün ya da metnini TXT olarak kaydedin."
      );
      return;
    }

    const temizKonu = konuEtiketi.trim();
    if (!temizKonu) {
      setHataMesaji("Lütfen bir konu etiketi girin.");
      return;
    }

    if (!dagilimGecerli) {
      setHataMesaji(
        `Zorluk dağılımı toplamı (${zorlukToplami}) soru sayısına (${soruSayisi}) eşit olmalıdır.`
      );
      return;
    }

    setHataMesaji(null);
    setYukleniyor(true);

    try {
      const formData = new FormData();
      formData.append("dosya", seciliDosya);
      formData.append("konuEtiketi", temizKonu);
      formData.append("sinifSeviyesi", sinifSeviyesi);
      formData.append("soruSayisi", String(soruSayisi));
      formData.append("kolaySayisi", String(kolaySayisi));
      formData.append("ortaSayisi", String(ortaSayisi));
      formData.append("zorSayisi", String(zorSayisi));

      const response = await fetch("/api/sorulari-cikar", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json().catch(() => null)) as {
        sorular?: CikarilanSoru[];
        error?: string;
      } | null;

      if (!response.ok) {
        setHataMesaji(
          data?.error ||
            "Sorular çıkarılırken bir hata oluştu. Lütfen tekrar deneyin."
        );
        return;
      }

      if (!data?.sorular || !Array.isArray(data.sorular)) {
        setHataMesaji("Sunucudan geçerli soru listesi alınamadı.");
        return;
      }

      const gozdenGecirmeListesi: GozdenGecirmeSorusu[] = data.sorular.map(
        (s) => ({
          ...s,
          geciciId: yeniKimlikUret(),
          konuEtiketi: temizKonu,
          sinifSeviyesi,
          onaylandi: false,
        })
      );

      onGozdenGecirmeDegistir(gozdenGecirmeListesi);
    } catch {
      setHataMesaji(
        "Sunucuya bağlanılamadı. İnternet bağlantınızı kontrol edin."
      );
    } finally {
      setYukleniyor(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (gozdenGecirmeSorulari.length > 0) {
      setDegisimOnayiAcik(true);
      return;
    }
    void sorulariCikarIstegiGonder();
  };

  const dosyaBoyutuMetni = (bayt: number): string => {
    if (bayt < 1024) return `${bayt} B`;
    if (bayt < 1024 * 1024) return `${(bayt / 1024).toFixed(1)} KB`;
    return `${(bayt / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-10">
      {/* Başlık ve form alanı */}
      <section className="space-y-6">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Belgeden Soru Çıkar
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            Ders notu, çalışma yaprağı veya okuma metni yükleyin. Üretilen
            sorular doğrudan bankaya girmez; önce gözden geçirme ekranında
            onaylamanız gerekir.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 lg:p-8"
        >
          {hataMesaji && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <span>{hataMesaji}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
            {/* Sol taraf: Dosya yükleme */}
            <div className="lg:col-span-5">
              <span className="block text-sm font-medium text-slate-800">
                Kaynak Belge (PDF, DOCX veya TXT)
              </span>
              <p className="mt-1 text-xs text-slate-500">
                En fazla 4 MB boyutunda tek bir dosya yükleyebilirsiniz.
              </p>

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0] ?? null;
                  dosyaSec(file);
                }}
                className="mt-3 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-7 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/30 sm:px-6 sm:py-8"
              >
                <input
                  ref={dosyaInputRef}
                  id="belge-yukle"
                  type="file"
                  accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  onChange={(e) => dosyaSec(e.target.files?.[0] ?? null)}
                  className="sr-only"
                />

                {seciliDosya ? (
                  <div className="w-full space-y-3">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                      <FileText className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="truncate text-sm font-medium text-slate-900">
                        {seciliDosya.name}
                      </p>
                      <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-500">
                        {dosyaBoyutuMetni(seciliDosya.size)}
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-3 pt-1">
                      <label
                        htmlFor="belge-yukle"
                        className="cursor-pointer py-1 text-xs font-medium text-blue-700 hover:underline"
                      >
                        Değiştir
                      </label>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSeciliDosya(null);
                          if (dosyaInputRef.current)
                            dosyaInputRef.current.value = "";
                        }}
                        className="inline-flex items-center gap-1 py-1 text-xs font-medium text-slate-600 hover:text-red-700"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Kaldır
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600">
                      <Upload className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-slate-800">
                      Belgeyi sürükleyip bırakın
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      veya bilgisayarınızdan seçin
                    </p>
                    <label
                      htmlFor="belge-yukle"
                      className="mt-4 inline-flex min-h-[40px] cursor-pointer items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      Dosya Seç
                    </label>
                  </>
                )}
              </div>
            </div>

            {/* Sağ taraf: Konu, sınıf, sayı ve zorluk dağılımı */}
            <div className="space-y-5 lg:col-span-7">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="konu-etiketi"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Konu Etiketi
                  </label>
                  <input
                    id="konu-etiketi"
                    type="text"
                    value={konuEtiketi}
                    onChange={(e) => setKonuEtiketi(e.target.value)}
                    placeholder="Örn. 7. sınıf Fen, Kuvvet ve Enerji"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sinif-seviyesi"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Sınıf Seviyesi
                  </label>
                  <select
                    id="sinif-seviyesi"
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
              </div>

              {/* Soru sayısı */}
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="soru-sayisi"
                    className="text-sm font-medium text-slate-800"
                  >
                    Soru Sayısı (5–20)
                  </label>
                  <span className="font-mono text-sm font-semibold tabular-nums text-blue-700">
                    {soruSayisi} soru
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-3 sm:gap-4">
                  <input
                    id="soru-sayisi"
                    type="range"
                    min={5}
                    max={20}
                    step={1}
                    value={soruSayisi}
                    onChange={(e) => soruSayisiDegistir(Number(e.target.value))}
                    className="h-2 w-full cursor-pointer accent-blue-700"
                  />
                  <input
                    type="number"
                    min={5}
                    max={20}
                    aria-label="Soru sayısı sayısal giriş"
                    value={soruSayisi}
                    onChange={(e) => soruSayisiDegistir(Number(e.target.value))}
                    className="w-16 shrink-0 rounded-lg border border-slate-300 px-2 py-1.5 text-center font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none sm:w-20 sm:px-3"
                  />
                </div>
              </div>

              {/* Zorluk dağılımı */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-slate-800">
                    Zorluk Dağılımı
                  </span>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      dagilimGecerli
                        ? "text-slate-500"
                        : "font-semibold text-red-600"
                    }`}
                  >
                    Toplam: {zorlukToplami} / {soruSayisi}
                  </span>
                </div>

                <div className="mt-2 grid grid-cols-3 gap-2 sm:gap-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 sm:p-3">
                    <label
                      htmlFor="kolay-sayisi"
                      className="block text-xs font-medium text-slate-600"
                    >
                      Kolay
                    </label>
                    <input
                      id="kolay-sayisi"
                      type="number"
                      min={0}
                      max={20}
                      value={kolaySayisi}
                      onChange={(e) =>
                        setKolaySayisi(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none sm:px-2.5"
                    />
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 sm:p-3">
                    <label
                      htmlFor="orta-sayisi"
                      className="block text-xs font-medium text-slate-600"
                    >
                      Orta
                    </label>
                    <input
                      id="orta-sayisi"
                      type="number"
                      min={0}
                      max={20}
                      value={ortaSayisi}
                      onChange={(e) =>
                        setOrtaSayisi(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none sm:px-2.5"
                    />
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-2.5 sm:p-3">
                    <label
                      htmlFor="zor-sayisi"
                      className="block text-xs font-medium text-slate-600"
                    >
                      Zor
                    </label>
                    <input
                      id="zor-sayisi"
                      type="number"
                      min={0}
                      max={20}
                      value={zorSayisi}
                      onChange={(e) =>
                        setZorSayisi(Math.max(0, Number(e.target.value) || 0))
                      }
                      className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 font-mono text-sm tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none sm:px-2.5"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end pt-2">
                <button
                  type="submit"
                  disabled={yukleniyor}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-blue-400 whitespace-nowrap shrink-0 sm:min-h-0 sm:w-auto"
                >
                  {yukleniyor && (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {yukleniyor ? "Sorular Çıkarılıyor..." : "Soruları Çıkar"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </form>
      </section>

      {/* Gözden Geçirme Ekranı */}
      {gozdenGecirmeSorulari.length > 0 && (
        <GozdenGecirmePanel
          sorular={gozdenGecirmeSorulari}
          mevcutBanka={mevcutBanka}
          onSorularDegistir={onGozdenGecirmeDegistir}
          onOnaylananlariKaydet={onOnaylananlariKaydet}
          onBankayaGit={onBankayaGit}
        />
      )}

      {/* Mevcut gözden geçirme listesi varken yeni çıkarma uyarısı */}
      <OnayModali
        acik={degisimOnayiAcik}
        baslik="Kaydedilmemiş Sorular Silinecek"
        mesaj="Gözden geçirme ekranında henüz bankaya kaydedilmemiş sorular bulunuyor. Yeni belge işlerseniz bu liste temizlenir. Devam etmek istiyor musunuz?"
        onayMetni="Devam Et ve Çıkar"
        iptalMetni="Vazgeç"
        onOnayla={() => {
          setDegisimOnayiAcik(false);
          void sorulariCikarIstegiGonder();
        }}
        onIptal={() => setDegisimOnayiAcik(false)}
      />
    </div>
  );
}
