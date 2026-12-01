"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  AktifSekme,
  BankaSorusu,
  GozdenGecirmeSorusu,
} from "@/lib/types";
import {
  ayniSoruVarMi,
  bankayiKaydet,
  bankayiOku,
  normalizeSoruMetni,
  yeniKimlikUret,
} from "@/lib/banka-storage";
import TopNav from "./TopNav";
import BelgedenCikarView from "./BelgedenCikarView";
import SoruBankasiView from "./SoruBankasiView";
import YedeklemeView from "./YedeklemeView";
import OnayModali from "./OnayModali";
import SoruDuzenleModal, { SoruFormVerisi } from "./SoruDuzenleModal";

const bosAbone = () => () => {};

export default function BilgiYarismasiApp() {
  const istemciHazir = useSyncExternalStore(
    bosAbone,
    () => true,
    () => false
  );

  const [aktifSekme, setAktifSekme] = useState<AktifSekme>("belgeden-cikar");
  const [bankaSorulari, setBankaSorulari] = useState<BankaSorusu[]>(() =>
    bankayiOku()
  );

  const [gozdenGecirmeSorulari, setGozdenGecirmeSorulari] = useState<
    GozdenGecirmeSorusu[]
  >([]);

  const [bekleyenSekme, setBekleyenSekme] = useState<AktifSekme | null>(null);
  const [globalYeniSoruAcik, setGlobalYeniSoruAcik] = useState(false);

  const gorunenBanka = istemciHazir ? bankaSorulari : [];

  // Kaydedilmemiş gözden geçirme soruları varken tarayıcı sekmesi kapatılırsa uyar
  useEffect(() => {
    if (gozdenGecirmeSorulari.length === 0) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [gozdenGecirmeSorulari.length]);

  const bankayiGuncelle = (guncelleyici: (onceki: BankaSorusu[]) => BankaSorusu[]) => {
    setBankaSorulari((onceki) => {
      const yeni = guncelleyici(onceki);
      bankayiKaydet(yeni);
      return yeni;
    });
  };

  const handleSekmeSec = (hedefSekme: AktifSekme) => {
    if (hedefSekme === aktifSekme) return;

    if (
      aktifSekme === "belgeden-cikar" &&
      gozdenGecirmeSorulari.length > 0
    ) {
      setBekleyenSekme(hedefSekme);
      return;
    }

    setAktifSekme(hedefSekme);
  };

  const handleOnaylananlariKaydet = (
    onaylananlar: GozdenGecirmeSorusu[]
  ): { eklenenSayisi: number; atlananTekrarlar: string[] } => {
    const yeniEklenenler: BankaSorusu[] = [];
    const atlananTekrarlar: string[] = [];
    const eklenenIdler = new Set<string>();
    const gorulenNormaller = new Set(
      bankaSorulari.map((s) => normalizeSoruMetni(s.soru))
    );

    const simdi = new Date().toISOString();

    for (const soru of onaylananlar) {
      const normal = normalizeSoruMetni(soru.soru);
      if (gorulenNormaller.has(normal)) {
        atlananTekrarlar.push(soru.soru);
        continue;
      }

      gorulenNormaller.add(normal);
      eklenenIdler.add(soru.geciciId);

      yeniEklenenler.push({
        id: yeniKimlikUret(),
        soru: soru.soru,
        secenekler: soru.secenekler,
        dogruCevap: soru.dogruCevap,
        aciklama: soru.aciklama,
        zorluk: soru.zorluk,
        belgedekiYeri: soru.belgedekiYeri,
        konuEtiketi: soru.konuEtiketi,
        sinifSeviyesi: soru.sinifSeviyesi,
        olusturmaTarihi: simdi,
      });
    }

    if (yeniEklenenler.length > 0) {
      bankayiGuncelle((onceki) => [...yeniEklenenler, ...onceki]);
      setGozdenGecirmeSorulari((onceki) =>
        onceki.filter((s) => !eklenenIdler.has(s.geciciId))
      );
    }

    return {
      eklenenSayisi: yeniEklenenler.length,
      atlananTekrarlar,
    };
  };

  const handleSoruEkle = (veri: SoruFormVerisi) => {
    const yeniSoru: BankaSorusu = {
      id: yeniKimlikUret(),
      ...veri,
      olusturmaTarihi: new Date().toISOString(),
    };
    bankayiGuncelle((onceki) => [yeniSoru, ...onceki]);
  };

  const handleSoruGuncelle = (id: string, veri: SoruFormVerisi) => {
    bankayiGuncelle((onceki) =>
      onceki.map((s) => (s.id === id ? { ...s, ...veri } : s))
    );
  };

  const handleSoruSil = (id: string) => {
    bankayiGuncelle((onceki) => onceki.filter((s) => s.id !== id));
  };

  const handleIceAktarGozdenGecirmeye = (
    gecerliSorular: GozdenGecirmeSorusu[]
  ) => {
    setGozdenGecirmeSorulari(gecerliSorular);
    setAktifSekme("belgeden-cikar");
  };

  return (
    <div className="min-h-screen flex flex-col">
      <TopNav
        aktifSekme={aktifSekme}
        bankaSayisi={gorunenBanka.length}
        gozdenGecirmeSayisi={gozdenGecirmeSorulari.length}
        onSekmeSec={handleSekmeSec}
        onYeniSoruAc={() => setGlobalYeniSoruAcik(true)}
      />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {aktifSekme === "belgeden-cikar" && (
          <BelgedenCikarView
            gozdenGecirmeSorulari={gozdenGecirmeSorulari}
            mevcutBanka={gorunenBanka}
            onGozdenGecirmeDegistir={setGozdenGecirmeSorulari}
            onOnaylananlariKaydet={handleOnaylananlariKaydet}
            onBankayaGit={() => handleSekmeSec("soru-bankasi")}
          />
        )}

        {aktifSekme === "soru-bankasi" && (
          <SoruBankasiView
            sorular={gorunenBanka}
            onSoruEkle={handleSoruEkle}
            onSoruGuncelle={handleSoruGuncelle}
            onSoruSil={handleSoruSil}
            onBelgedenCikaraGit={() => handleSekmeSec("belgeden-cikar")}
          />
        )}

        {aktifSekme === "yedekleme" && (
          <YedeklemeView
            bankaSorulari={gorunenBanka}
            onGozdenGecirmeyeGonder={handleIceAktarGozdenGecirmeye}
          />
        )}
      </main>

      {/* Sayfadan çıkarken kaydedilmemiş sorular uyarısı */}
      <OnayModali
        acik={bekleyenSekme !== null}
        baslik="Kaydedilmemiş Sorular Silinecek"
        mesaj="Gözden geçirme ekranında henüz bankaya kaydedilmemiş sorular var. Bu ekrandan çıkarsanız kaydedilmeyen sorular silinir. Çıkmak istediğinize emin misiniz?"
        onayMetni="Kaydetmeden Çık"
        iptalMetni="Gözden Geçirmeye Dön"
        tehlikeli
        onOnayla={() => {
          const hedef = bekleyenSekme;
          setBekleyenSekme(null);
          setGozdenGecirmeSorulari([]);
          if (hedef) setAktifSekme(hedef);
        }}
        onIptal={() => setBekleyenSekme(null)}
      />

      {/* Üst çubuktan açılan Yeni Soru modalı */}
      <SoruDuzenleModal
        acik={globalYeniSoruAcik}
        baslik="Yeni Soru Ekle"
        tekrarKontrol={(metin) => ayniSoruVarMi(gorunenBanka, metin)}
        onKaydet={(veri) => {
          handleSoruEkle(veri);
          setGlobalYeniSoruAcik(false);
        }}
        onKapat={() => setGlobalYeniSoruAcik(false)}
      />
    </div>
  );
}
