import { RunnableLambda, RunnableSequence } from "@langchain/core/runnables";
import { webSearch } from "../utils/webSearch";
import { summarize } from "../utils/summarize";
import { getChatModel } from "../shared/models";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { openUrl } from "../utils/openUrls";
import { candidate } from "./types";

// Berapa banyak hasil teratas yang akan proses
// Ini penting untuk mengontrol biaya & waktu (jangan semua URL dibuka)
const setTopResults = 5;

/**
 * STEP 1 — Web Search
 * ---------------------
 * Mencari hasil pencarian berdasarkan query user.
 * Step ini hanya dipanggil jika mode = "web"
 */
export const webSearchStep = RunnableLambda.from(
  async (input: { q: string; mode: "web" | "direct" }) => {
    // Panggil fungsi webSearch (menggunakan Tavily)
    const results = await webSearch(input.q);

    // Kembalikan input + hasil pencarian
    return {
      ...input,
      results,
    };
  }
);

/**
 * STEP 2 — Open URL + Summarize
 * --------------------------------
 * - Ambil beberapa hasil teratas
 * - Buka halaman satu per satu
 * - Ringkas kontennya
 * - Handle error menggunakan Promise.allSettled
 */
export const openAndSummarizeStep = RunnableLambda.from(
  async (input: { q: string; mode: "web" | "direct"; results: any[] }) => {

    // Edge case: tidak ada hasil sama sekali
    if (!Array.isArray(input.results) || input.results.length === 0) {
      return {
        ...input,
        pageSummaries: [],
        fallback: "no-results" as const,
      };
    }

    // Ambil hanya top N hasil
    const extractTopResults = input.results.slice(0, setTopResults);

    // Buka URL dan ringkas secara paralel
    const settledResults = await Promise.allSettled(
      extractTopResults.map(async (result: any) => {
        const opened = await openUrl(result.url); // ambil isi halaman
        const summarizeContent = await summarize(opened.content); // ringkas isi

        return {
          url: opened.url,
          summary: summarizeContent.summary,
        };
      })
    );

    // Ambil hanya yang berhasil (fulfilled)
    const settledResultsPageSummaries = settledResults
      .filter((settledResult) => settledResult.status === "fulfilled")
      .map((s) => s.value);

    // Edge case: semua gagal dibuka / diringkas
    if (settledResultsPageSummaries.length === 0) {

      // Fallback: pakai snippet hasil search saja
      const fallbackSnippetSummaries = extractTopResults
        .map((result: any) => ({
          url: result.url,
          summary: String(result.snippet || result.title || "").trim(),
        }))
        .filter((x: any) => x.summary.length > 0);

      return {
        ...input,
        pageSummaries: fallbackSnippetSummaries,
        fallback: "snippets" as const,
      };
    }

    // Jika ada yang berhasil
    return {
      ...input,
      pageSummaries: settledResultsPageSummaries,
      fallback: "none" as const,
    };
  }
);

/**
 * STEP 3 — Compose Final Answer
 * --------------------------------
 * - Jika tidak ada page summaries → fallback ke direct answer
 * - Jika ada summaries → gabungkan menjadi jawaban final
 * - Return dalam bentuk Candidate
 */
export const ComposeStep = RunnableLambda.from(
  async (input: {
    q: string;
    pageSummaries: Array<{ url: string; summary: string }>;
    mode: "web" | "direct";
    fallback: "no-results" | "snippets" | "none";
  }): Promise<candidate> => {

    const model = getChatModel({ temperature: 0.2 });

    /**
     * Jika tidak ada summary sama sekali,
     * fallback ke direct mode (LLM jawab langsung)
     */
    if (!input.pageSummaries || input.pageSummaries.length === 0) {
      const directResponseFromModel = await model.invoke([
        new SystemMessage(
          [
            `Today is ${new Date().toDateString()}`,
            "You answer briefly and clearly for beginners",
            "If unsure, say so",
          ].join("\n")
        ),
        new HumanMessage(input.q),
      ]);

      const directAns = (
        typeof directResponseFromModel.content === "string"
          ? directResponseFromModel.content
          : String(directResponseFromModel.content)
      ).trim();

      return {
        answer: directAns,
        sources: [],
        mode: "direct",
      };
    }

    /**
     * Jika ada summaries:
     * - LLM akan menyusun jawaban berdasarkan ringkasan halaman
     */
    const res = await model.invoke([
      new SystemMessage(
        [
           `Today is ${new Date().toDateString()}`,
          "You concisely answer questions using provided page summaries",
          "Rules:",
          "- Be accurate and netral",
          "- 5-8 sentences max",
          "- Use only the provided summaries; do not invent new facts",
        ].join("\n")
      ),
      new HumanMessage(
        [
          `Question: ${input.q}`,
          "Summaries:",
          JSON.stringify(input.pageSummaries, null, 2),
        ].join("\n")
      ),
    ]);

    const finalAns =
      typeof res.content === "string" ? res.content : String(res.content);

    // Ambil URL sebagai sources
    const extractSources = input.pageSummaries.map((x) => x.url);

    return {
      answer: finalAns,
      sources: extractSources,
      mode: "web",
    };
  }
);

/**
 * WEB PIPELINE
 * --------------
 * Ini adalah urutan eksekusi untuk web mode:
 * 1. Search
 * 2. Open & Summarize
 * 3. Compose final answer
 */
export const webPath = RunnableSequence.from([
  webSearchStep,
  openAndSummarizeStep,
  ComposeStep,
]);
