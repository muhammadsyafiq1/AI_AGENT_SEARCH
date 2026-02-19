// File ini bertugas untuk:
// 1. Memastikan format akhir output valid
// 2. Memperbaiki (repair) jika struktur JSON tidak sesuai schema
// 3. Melakukan "final polish" sebelum jawaban dikirim ke user

import { RunnableLambda } from "@langchain/core/runnables";
import { candidate } from "./types";
import { SearchAnswerSchema } from "../utils/schemas";
import { getChatModel } from "../shared/models";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";


// Step terakhir dalam pipeline
// Menerima object "candidate" (hasil dari directPath atau webPath)
export const finalValidateAndPolish = RunnableLambda.from(
  async (candidate: candidate) => {

    // Ambil hanya field yang kita butuhkan
    // Pastikan sources selalu ada (fallback ke array kosong)
    const finalDraft = {
      answer: candidate.answer,
      sources: candidate.sources ?? [],
    };

    // Validasi apakah sudah sesuai dengan schema (menggunakan Zod kemungkinan besar)
    const parsed1 = SearchAnswerSchema.safeParse(finalDraft);

    // Jika sudah valid → langsung return
    if (parsed1.success) return parsed1.data;

    // Jika tidak valid → kita coba perbaiki dengan LLM
    const repaired = await repairSearchAns(finalDraft);

    // Validasi ulang hasil perbaikan
    const parsed2 = SearchAnswerSchema.safeParse(repaired);

    // Jika sudah valid setelah diperbaiki → return
    if (parsed2.success) return parsed2.data;

    // Jika masih gagal → undefined (secara implisit)
    // (Idealnya di production sebaiknya ada fallback tambahan)
  }
);



// Fungsi ini bertugas memperbaiki struktur JSON menggunakan LLM
async function repairSearchAns(
  obj: any
): Promise<{ answer: string; sources: string[] }> {

  const model = getChatModel({ temperature: 0.2 });

  // Kirim ke LLM dengan instruksi khusus untuk memperbaiki JSON
  const response = await model.invoke([
    new SystemMessage(
      [
        "You fix json objects to match a given schema",
        "Respond only with valid json object",
        "Schema: {answer: string; sources: string[] (urls as strings) }",
      ].join("\n")
    ),
    new HumanMessage(
      [
        "Make this exactly to the schema. Ensure sources is an array of URL strings",
        "Input JSON:",
        JSON.stringify(obj),
      ].join("\n\n")
    ),
  ]);

  // Pastikan output LLM berbentuk string
  const text =
    typeof response.content === "string"
      ? response.content
      : String(response.content);

  // Ekstrak JSON dari text
  const json = extractJson(text);

  // Return object yang sudah dipastikan bentuknya benar
  return {
    answer: String(json?.answer ?? "").trim(),
    sources: Array.isArray(json?.sources) ? json?.sources?.map(String) : [],
  };
}



// Fungsi sederhana untuk mengambil JSON object dari string
function extractJson(input: string) {

  // Cari posisi kurung kurawal pertama dan terakhir
  const start = input.indexOf("{");
  const end = input.indexOf("}");

  // Jika tidak ditemukan format JSON → return object kosong
  if (start === -1 || end === -1 || end <= start) return {};

  try {
    // Ambil substring dari { sampai }
    return JSON.parse(input.slice(start, end + 1));
  } catch {
    // Jika gagal parse → return object kosong
    return {};
  }
}
