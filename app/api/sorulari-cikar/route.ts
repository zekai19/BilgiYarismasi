import { NextRequest, NextResponse } from "next/server";
import { Type } from "@google/genai";
import mammoth from "mammoth";
import { ASISTAN_TALIMATI } from "@/lib/talimat";
import { createGeminiClient, GEMINI_MODEL } from "@/lib/gemini";
import { CikarilanSoru, SecenekDortlu, Zorluk } from "@/lib/types";

export const runtime = "nodejs";

const MAKSIMUM_DOSYA_BOYUTU = 4 * 1024 * 1024; // 4 MB

const KOTA_MESAJI =
  "Bugünkü ücretsiz kota dolmuş olabilir. Daha sonra tekrar deneyin, belgeyi bölün ya da soruları elle ekleyin.";

function dosyaUzantisiAl(dosyaAdi: string): string {
  const parcalar = dosyaAdi.toLowerCase().split(".");
  return parcalar.length > 1 ? parcalar[parcalar.length - 1] : "";
}

function kotaHatasiMi(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { status?: number; code?: number; message?: string };
  if (e.status === 429 || e.code === 429) return true;
  const msg = (e.message || String(err)).toLowerCase();
  return (
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("quota") ||
    msg.includes("rate limit")
  );
}

function kisaHataMesajiAl(err: unknown): string {
  if (!err) return "Bilinmeyen bir hata oluştu.";
  if (typeof err === "string") return err.slice(0, 180);
  if (err instanceof Error) {
    const msg = err.message.trim();
    if (
      msg.toLowerCase().includes("api_key_invalid") ||
      msg.toLowerCase().includes("permission_denied") ||
      msg.includes("GEMINI_API_KEY")
    ) {
      return "API anahtarı geçersiz veya sunucuda tanımlı değil.";
    }
    return msg.length > 180 ? `${msg.slice(0, 180)}...` : msg;
  }
  return "Sunucu isteği işlenemedi.";
}

function sorulariNormalizeEt(hamVeri: unknown): CikarilanSoru[] {
  if (!hamVeri || typeof hamVeri !== "object") return [];
  const obj = hamVeri as { sorular?: unknown };
  if (!Array.isArray(obj.sorular)) return [];

  const sonuc: CikarilanSoru[] = [];
  for (const item of obj.sorular) {
    if (!item || typeof item !== "object") continue;
    const s = item as Record<string, unknown>;
    const soru = typeof s.soru === "string" ? s.soru.trim() : "";
    const aciklama = typeof s.aciklama === "string" ? s.aciklama.trim() : "";
    const belgedekiYeri =
      typeof s.belgedekiYeri === "string" && s.belgedekiYeri.trim()
        ? s.belgedekiYeri.trim()
        : "Belirtilmedi";

    const zorlukHam =
      typeof s.zorluk === "string"
        ? s.zorluk.trim().toLocaleLowerCase("tr-TR")
        : "orta";
    const zorluk: Zorluk =
      zorlukHam === "kolay" || zorlukHam === "orta" || zorlukHam === "zor"
        ? zorlukHam
        : "orta";

    if (!Array.isArray(s.secenekler)) continue;
    const temizSecenekler = s.secenekler
      .map((sec) => (typeof sec === "string" ? sec.trim() : ""))
      .filter(Boolean);

    if (temizSecenekler.length !== 4 || !soru || !aciklama) continue;

    const secenekler = temizSecenekler as SecenekDortlu;
    const dogruHam =
      typeof s.dogruCevap === "string" ? s.dogruCevap.trim() : "";
    const dogruCevap = secenekler.includes(dogruHam)
      ? dogruHam
      : secenekler[0];

    sonuc.push({
      soru,
      secenekler,
      dogruCevap,
      aciklama,
      zorluk,
      belgedekiYeri,
    });
  }

  return sonuc;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const dosya = formData.get("dosya");

    if (!(dosya instanceof File)) {
      return NextResponse.json(
        { error: "Lütfen geçerli bir belge dosyası yükleyin." },
        { status: 400 }
      );
    }

    if (dosya.size > MAKSIMUM_DOSYA_BOYUTU) {
      return NextResponse.json(
        {
          error:
            "Dosya çok büyük. Belgeyi bölün ya da metnini TXT olarak kaydedin.",
        },
        { status: 400 }
      );
    }

    if (dosya.size === 0) {
      return NextResponse.json(
        { error: "Yüklenen dosya boş." },
        { status: 400 }
      );
    }

    const uzanti = dosyaUzantisiAl(dosya.name);
    if (uzanti !== "pdf" && uzanti !== "docx" && uzanti !== "txt") {
      return NextResponse.json(
        {
          error:
            "Desteklenmeyen dosya türü. Yalnızca PDF, DOCX veya TXT dosyaları yükleyebilirsiniz.",
        },
        { status: 400 }
      );
    }

    const konuEtiketi = String(formData.get("konuEtiketi") ?? "").trim();
    const sinifSeviyesi = String(formData.get("sinifSeviyesi") ?? "Genel").trim();
    const soruSayisi = Number(formData.get("soruSayisi") ?? 10);
    const kolaySayisi = Number(formData.get("kolaySayisi") ?? 0);
    const ortaSayisi = Number(formData.get("ortaSayisi") ?? 0);
    const zorSayisi = Number(formData.get("zorSayisi") ?? 0);

    if (!konuEtiketi) {
      return NextResponse.json(
        { error: "Konu etiketi boş bırakılamaz." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(soruSayisi) || soruSayisi < 5 || soruSayisi > 20) {
      return NextResponse.json(
        { error: "Soru sayısı 5 ile 20 arasında olmalıdır." },
        { status: 400 }
      );
    }

    if (
      kolaySayisi < 0 ||
      ortaSayisi < 0 ||
      zorSayisi < 0 ||
      kolaySayisi + ortaSayisi + zorSayisi !== soruSayisi
    ) {
      return NextResponse.json(
        {
          error:
            "Zorluk dağılımındaki kolay, orta ve zor sayılarının toplamı seçilen soru sayısına eşit olmalıdır.",
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await dosya.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const istemciParcalari: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [];

    if (uzanti === "pdf") {
      istemciParcalari.push({
        inlineData: {
          mimeType: "application/pdf",
          data: buffer.toString("base64"),
        },
      });
    } else if (uzanti === "docx") {
      const sonuc = await mammoth.extractRawText({ buffer });
      const metin = sonuc.value.trim();
      if (!metin) {
        return NextResponse.json(
          {
            error:
              "DOCX dosyasından okunabilir metin çıkarılamadı. Belge boş olabilir.",
          },
          { status: 400 }
        );
      }
      istemciParcalari.push({
        text: `BELGE İÇERİĞİ (${dosya.name}):\n\n${metin}`,
      });
    } else {
      const metin = buffer.toString("utf-8").trim();
      if (!metin) {
        return NextResponse.json(
          { error: "TXT dosyası boş." },
          { status: 400 }
        );
      }
      istemciParcalari.push({
        text: `BELGE İÇERİĞİ (${dosya.name}):\n\n${metin}`,
      });
    }

    const kullaniciIstemi = [
      `Konu etiketi: ${konuEtiketi}`,
      `Sınıf seviyesi: ${sinifSeviyesi}`,
      `Toplam soru sayısı: ${soruSayisi}`,
      `Zorluk dağılımı: ${kolaySayisi} kolay, ${ortaSayisi} orta, ${zorSayisi} zor`,
      "",
      "Yukarıdaki ölçütlere göre yalnızca ekteki/verilen belgedeki bilgilerden yararlanarak çoktan seçmeli sorular üret.",
      "Her soruda secenekler dizisi tam 4 seçenek içersin ve dogruCevap alanı secenekler dizisindeki doğru şıkkın metniyle harfi harfine aynı olsun.",
      "Aciklama alanı tek cümle olsun.",
    ].join("\n");

    istemciParcalari.push({ text: kullaniciIstemi });

    const ai = createGeminiClient();

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: { parts: istemciParcalari },
      config: {
        systemInstruction: ASISTAN_TALIMATI,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sorular: {
              type: Type.ARRAY,
              description: "Belgeden çıkarılan çoktan seçmeli sorular listesi.",
              items: {
                type: Type.OBJECT,
                properties: {
                  soru: {
                    type: Type.STRING,
                    description: "En fazla 25 kelimelik soru metni.",
                  },
                  secenekler: {
                    type: Type.ARRAY,
                    description:
                      "Tam 4 adet seçenek metni (her biri en fazla 6 kelime).",
                    items: { type: Type.STRING },
                  },
                  dogruCevap: {
                    type: Type.STRING,
                    description:
                      "secenekler dizisindeki doğru seçenek metniyle harfi harfine aynı değer.",
                  },
                  aciklama: {
                    type: Type.STRING,
                    description: "Doğru cevabı açıklayan tek cümle.",
                  },
                  zorluk: {
                    type: Type.STRING,
                    enum: ["kolay", "orta", "zor"],
                    description: "Sorunun zorluk seviyesi.",
                  },
                  belgedekiYeri: {
                    type: Type.STRING,
                    description:
                      "Sorunun dayandığı sayfa numarası veya bölüm başlığı.",
                  },
                },
                required: [
                  "soru",
                  "secenekler",
                  "dogruCevap",
                  "aciklama",
                  "zorluk",
                  "belgedekiYeri",
                ],
              },
            },
          },
          required: ["sorular"],
        },
      },
    });

    const hamJson = (response.text ?? "").trim();
    if (!hamJson) {
      return NextResponse.json(
        { error: "Modelden geçerli bir yanıt alınamadı." },
        { status: 502 }
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(hamJson);
    } catch {
      return NextResponse.json(
        { error: "Model yanıtı JSON formatında çözümlenemedi." },
        { status: 502 }
      );
    }

    const sorular = sorulariNormalizeEt(parsed);
    if (sorular.length === 0) {
      return NextResponse.json(
        {
          error:
            "Belgeden ölçütlere uygun soru çıkarılamadı. Belgenin içerik yoğunluğunu kontrol edin.",
        },
        { status: 422 }
      );
    }

    return NextResponse.json({ sorular });
  } catch (err) {
    if (kotaHatasiMi(err)) {
      return NextResponse.json({ error: KOTA_MESAJI }, { status: 429 });
    }

    return NextResponse.json(
      { error: kisaHataMesajiAl(err) },
      { status: 500 }
    );
  }
}
