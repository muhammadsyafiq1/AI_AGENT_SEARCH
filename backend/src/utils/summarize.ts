import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { getChatModel } from "../shared/models";
import { SummarizeInputSchema, SummarizeOutputSchema } from "./schemas";

/**
 * Fungsi utama untuk meringkas teks panjang
 */
export async function summarize(text: string) {
  // 1️ Validasi input menggunakan Zod
  const { text: raw } = SummarizeInputSchema.parse({ text });

  // 2️ Batasi panjang teks untuk menghemat token
  const clipped = clip(raw, 4000);

  // 3️ Ambil model LLM dengan temperature rendah (lebih faktual)
  const model = getChatModel({ temperature: 0.2 });

  // 4️ Panggil LLM dengan aturan (system) dan tugas (human)
  const res = await model.invoke([
    new SystemMessage(
      [
        "Kamu adalah asisten yang membantu membuat ringkasan singkat dan akurat.",
        "Panduan:",
        "1. Bersikap faktual dan netral, hindari bahasa promosi.",
        "2. Tulis 5-8 kalimat, jangan gunakan daftar kecuali benar-benar perlu.",
        "3. Jangan mengarang sumber; hanya ringkas teks yang diberikan.",
        "4. Gunakan bahasa yang mudah dipahami oleh pemula.",
      ].join("\n")
    ),

    new HumanMessage(
      [
        "Ringkas teks berikut agar mudah dipahami oleh pemula.",
        "Fokus pada fakta penting dan hilangkan bagian yang tidak perlu.",
        "TEKS:",
        clipped,
      ].join("\n")
    ),
  ]);

  // 5️⃣ Ambil output model sebagai string
  const rawModelOutput =
    typeof res.content === "string" ? res.content : String(res.content);

  // 6️⃣ Rapikan dan batasi output
  const summary = normalizeSummary(rawModelOutput);

  // 7️⃣ Validasi output akhir sebelum dikirim
  return SummarizeOutputSchema.parse({ summary });
}

/**
 * Memotong teks jika melebihi batas
 */
function clip(s: string, max: number) {
  return s.length > max ? s.slice(0, max) : s;
}

/**
 * Membersihkan dan menormalkan hasil ringkasan
 */
function normalizeSummary(s: string) {
  const t = s
    .replace(/\s+\n/g, "\n")   // hapus spasi sebelum newline
    .replace(/\n{3,}/g, "\n\n") // batasi newline berlebihan
    .trim();

  return t.slice(0, 2500); // batas akhir output
}
