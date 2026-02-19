// ======================================================
// Web Search Tool
// ------------------------------------------------------
// Tujuan:
// - Terima query dari user
// - Panggil Tavily Search API
// - Normalisasi hasil
// - Validasi pakai Zod
// - Return array hasil yang sudah aman
// ======================================================

import { env } from "../shared/env";
import { 
  WebSearchResultSchema, 
  WebSearchResultsSchema 
} from "./schemas";


// ======================================================
// PUBLIC FUNCTION
// Dipanggil dari luar (chain / router / agent)
// ======================================================
export async function webSearch(q: string) {
  // Bersihkan input (hindari null/undefined)
  const query = (q ?? "").trim();

  // Jika kosong → langsung return array kosong
  if (!query) return [];

  return await searchTavilyUtil(query);
}


// ======================================================
// PRIVATE FUNCTION
// Bertugas benar-benar memanggil Tavily API
// ======================================================
async function searchTavilyUtil(query: string) {

  // Pastikan API key tersedia
  if (!env.TAVILY_API_KEY) {
    throw new Error("Tavily API key is not set");
  }

  // Panggil Tavily API
  const response = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${env.TAVILY_API_KEY}`,
    },
    body: JSON.stringify({
      query,
      search_depth: "basic",  // basic / advanced
      max_results: 5,         // Top-K logic
      include_answers: false,
      include_images: false,
    }),
  });

  // Jika response gagal → ambil text error
  if (!response.ok) {
    const text = await safeText(response);
    throw new Error(
      `Tavily search failed: ${response.status} ${response.statusText} - ${text}`
    );
  }

  // Parse JSON response
  const data = await response.json();

  // Pastikan results adalah array
  const results = Array.isArray(data.results) ? data.results : [];

  // ==================================================
  // Normalisasi data (bersihkan dan samakan format)
  // ==================================================
  const normalized = results.map((r: any) =>
    WebSearchResultSchema.parse({
      title: String(r.title ?? "").trim(),
      url: String(r.url ?? "").trim(),
      snippet: String(r.content ?? "")
        .trim()
        .slice(0, 220), // batasi panjang snippet
    })
  );

  // Validasi final: harus array max 10 item
  return WebSearchResultsSchema.parse(normalized);
}


// ======================================================
// Helper: Ambil text response secara aman
// Dipakai kalau API gagal
// ======================================================
async function safeText(res: Response) {
  try {
    return await res.text(); // ambil sebagai text
  } catch (err) {
    return "<no body>";
  }
}
