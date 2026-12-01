export type Zorluk = "kolay" | "orta" | "zor";

export type SecenekDortlu = [string, string, string, string];

export interface CikarilanSoru {
  soru: string;
  secenekler: SecenekDortlu;
  dogruCevap: string;
  aciklama: string;
  zorluk: Zorluk;
  belgedekiYeri: string;
}

export interface GozdenGecirmeSorusu extends CikarilanSoru {
  geciciId: string;
  konuEtiketi: string;
  sinifSeviyesi: string;
  onaylandi: boolean;
}

export interface BankaSorusu extends CikarilanSoru {
  id: string;
  konuEtiketi: string;
  sinifSeviyesi: string;
  olusturmaTarihi: string;
}

export interface IceAktarmaHataSatiri {
  satirNo: number;
  hatalar: string[];
  hamVeri: string;
}

export interface IceAktarmaDenetimSonucu {
  gecerliSorular: GozdenGecirmeSorusu[];
  hataliKayitlar: IceAktarmaHataSatiri[];
  toplamKayit: number;
  yapisalHata?: string;
}

export type AktifSekme = "belgeden-cikar" | "soru-bankasi" | "yedekleme";

export const ZORLUK_ETIKETLERI: Record<Zorluk, string> = {
  kolay: "Kolay",
  orta: "Orta",
  zor: "Zor",
};

export const SINIF_SEVIYELERI: string[] = [
  "1. Sınıf",
  "2. Sınıf",
  "3. Sınıf",
  "4. Sınıf",
  "5. Sınıf",
  "6. Sınıf",
  "7. Sınıf",
  "8. Sınıf",
  "9. Sınıf",
  "10. Sınıf",
  "11. Sınıf",
  "12. Sınıf",
  "Genel",
];
