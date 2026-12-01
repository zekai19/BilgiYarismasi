import {
  BankaSorusu,
  GozdenGecirmeSorusu,
  IceAktarmaDenetimSonucu,
  IceAktarmaHataSatiri,
  SecenekDortlu,
  Zorluk,
} from "./types";

const STORAGE_KEY = "bilgi_yarismasi_soru_bankasi_v1";

export function normalizeSoruMetni(metin: string): string {
  return metin
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("tr-TR");
}

export function yeniKimlikUret(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `soru_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function bankayiOku(): BankaSorusu[] {
  if (typeof window === "undefined") return [];
  try {
    const ham = window.localStorage.getItem(STORAGE_KEY);
    if (!ham) return [];
    const veri = JSON.parse(ham);
    if (!Array.isArray(veri)) return [];
    return veri.filter((item): item is BankaSorusu => {
      return (
        item &&
        typeof item.id === "string" &&
        typeof item.soru === "string" &&
        Array.isArray(item.secenekler) &&
        item.secenekler.length === 4 &&
        typeof item.dogruCevap === "string" &&
        typeof item.aciklama === "string" &&
        (item.zorluk === "kolay" || item.zorluk === "orta" || item.zorluk === "zor") &&
        typeof item.belgedekiYeri === "string"
      );
    });
  } catch {
    return [];
  }
}

export function bankayiKaydet(sorular: BankaSorusu[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sorular));
}

export function ayniSoruVarMi(
  sorular: BankaSorusu[],
  soruMetni: string,
  haricTutulanId?: string
): boolean {
  const aranan = normalizeSoruMetni(soruMetni);
  if (!aranan) return false;
  return sorular.some(
    (s) => s.id !== haricTutulanId && normalizeSoruMetni(s.soru) === aranan
  );
}

export function jsonDisaAktarMetniOlustur(
  sorular: BankaSorusu[],
  konuEtiketi?: string
): string {
  const filtrelenmis =
    konuEtiketi && konuEtiketi !== "TÜMÜ"
      ? sorular.filter((s) => s.konuEtiketi === konuEtiketi)
      : sorular;

  const temizKayitlar = filtrelenmis.map((s) => ({
    id: s.id,
    soru: s.soru,
    secenekler: s.secenekler,
    dogruCevap: s.dogruCevap,
    aciklama: s.aciklama,
    zorluk: s.zorluk,
    belgedekiYeri: s.belgedekiYeri,
    konuEtiketi: s.konuEtiketi,
    sinifSeviyesi: s.sinifSeviyesi,
    olusturmaTarihi: s.olusturmaTarihi,
  }));

  return JSON.stringify(temizKayitlar, null, 2);
}

const GECERLI_ZORLUKLAR: ReadonlySet<string> = new Set(["kolay", "orta", "zor"]);

export function denetleIceAktarilanSorular(
  hamJsonMetni: string,
  varsayilanKonuEtiketi = "Genel",
  varsayilanSinifSeviyesi = "Genel"
): IceAktarmaDenetimSonucu {
  const temizMetin = hamJsonMetni.trim();
  if (!temizMetin) {
    return {
      gecerliSorular: [],
      hataliKayitlar: [],
      toplamKayit: 0,
      yapisalHata: "İçe aktarılacak JSON içeriği boş.",
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(temizMetin);
  } catch {
    return {
      gecerliSorular: [],
      hataliKayitlar: [],
      toplamKayit: 0,
      yapisalHata:
        "JSON formatı geçersiz. Dosyanın veya yapıştırılan metnin sözdizimini kontrol edin.",
    };
  }

  let liste: unknown[] | null = null;
  if (Array.isArray(parsed)) {
    liste = parsed;
  } else if (
    parsed &&
    typeof parsed === "object" &&
    "sorular" in parsed &&
    Array.isArray((parsed as { sorular: unknown }).sorular)
  ) {
    liste = (parsed as { sorular: unknown[] }).sorular;
  }

  if (!liste) {
    return {
      gecerliSorular: [],
      hataliKayitlar: [],
      toplamKayit: 0,
      yapisalHata:
        'JSON verisi bir soru dizisi ([...]) veya { "sorular": [...] } nesnesi olmalıdır.',
    };
  }

  if (liste.length === 0) {
    return {
      gecerliSorular: [],
      hataliKayitlar: [],
      toplamKayit: 0,
      yapisalHata: "JSON listesinde hiç soru kaydı bulunamadı.",
    };
  }

  const gecerliSorular: GozdenGecirmeSorusu[] = [];
  const hataliKayitlar: IceAktarmaHataSatiri[] = [];

  liste.forEach((eleman, index) => {
    const satirNo = index + 1;
    const hatalar: string[] = [];

    if (!eleman || typeof eleman !== "object" || Array.isArray(eleman)) {
      hataliKayitlar.push({
        satirNo,
        hatalar: ["Kayıt geçerli bir JSON nesnesi değil."],
        hamVeri: JSON.stringify(eleman),
      });
      return;
    }

    const kayit = eleman as Record<string, unknown>;

    const soru = typeof kayit.soru === "string" ? kayit.soru.trim() : "";
    if (!soru) {
      hatalar.push('"soru" alanı eksik veya boş.');
    }

    const aciklama =
      typeof kayit.aciklama === "string" ? kayit.aciklama.trim() : "";
    if (!aciklama) {
      hatalar.push('"aciklama" alanı eksik veya boş.');
    }

    const belgedekiYeri =
      typeof kayit.belgedekiYeri === "string" ? kayit.belgedekiYeri.trim() : "";
    if (!belgedekiYeri) {
      hatalar.push('"belgedekiYeri" alanı eksik veya boş.');
    }

    const zorlukHam =
      typeof kayit.zorluk === "string"
        ? kayit.zorluk.trim().toLocaleLowerCase("tr-TR")
        : "";
    if (!GECERLI_ZORLUKLAR.has(zorlukHam)) {
      hatalar.push(
        '"zorluk" alanı geçersiz (yalnızca "kolay", "orta" veya "zor" olabilir).'
      );
    }

    let seceneklerTemiz: string[] = [];
    if (!Array.isArray(kayit.secenekler)) {
      hatalar.push('"secenekler" alanı bir dizi değil.');
    } else if (kayit.secenekler.length !== 4) {
      hatalar.push(
        `"secenekler" tam 4 tane olmalıdır (şu an ${kayit.secenekler.length} tane).`
      );
    } else {
      const bosOlanVar = kayit.secenekler.some(
        (s) => typeof s !== "string" || !s.trim()
      );
      if (bosOlanVar) {
        hatalar.push('"secenekler" içindeki tüm seçenekler dolu metin olmalıdır.');
      } else {
        seceneklerTemiz = kayit.secenekler.map((s) => (s as string).trim());
      }
    }

    const dogruCevap =
      typeof kayit.dogruCevap === "string" ? kayit.dogruCevap.trim() : "";
    if (!dogruCevap) {
      hatalar.push('"dogruCevap" alanı eksik veya boş.');
    } else if (
      seceneklerTemiz.length === 4 &&
      !seceneklerTemiz.includes(dogruCevap)
    ) {
      hatalar.push(
        '"dogruCevap" değeri "secenekler" dizisindeki seçeneklerden biriyle harfi harfine eşleşmiyor.'
      );
    }

    if (hatalar.length > 0) {
      hataliKayitlar.push({
        satirNo,
        hatalar,
        hamVeri: soru || JSON.stringify(kayit).slice(0, 120),
      });
      return;
    }

    const konuEtiketi =
      typeof kayit.konuEtiketi === "string" && kayit.konuEtiketi.trim()
        ? kayit.konuEtiketi.trim()
        : varsayilanKonuEtiketi;

    const sinifSeviyesi =
      typeof kayit.sinifSeviyesi === "string" && kayit.sinifSeviyesi.trim()
        ? kayit.sinifSeviyesi.trim()
        : varsayilanSinifSeviyesi;

    gecerliSorular.push({
      geciciId: yeniKimlikUret(),
      soru,
      secenekler: seceneklerTemiz as SecenekDortlu,
      dogruCevap,
      aciklama,
      zorluk: zorlukHam as Zorluk,
      belgedekiYeri,
      konuEtiketi,
      sinifSeviyesi,
      onaylandi: false,
    });
  });

  return {
    gecerliSorular,
    hataliKayitlar,
    toplamKayit: liste.length,
  };
}
