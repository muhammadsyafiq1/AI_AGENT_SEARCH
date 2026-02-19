import z from "zod";

/**
 * =====================================================
 * Web Search Schemas
 * =====================================================
 * Digunakan untuk memvalidasi hasil pencarian web
 * (misalnya dari Tavily)
 */

/**
 * Schema untuk 1 hasil pencarian web
 */
export const WebSearchResultSchema = z.object({
  title: z.string().min(1),                 // Judul wajib & tidak boleh kosong
  url: z.url(),                   // URL valid
  snippet: z.string().optional().default(""), // Cuplikan isi (opsional)
});

/**
 * Schema untuk kumpulan hasil pencarian
 * Maksimal 10 item (Top-K logic)
 */
export const WebSearchResultsSchema = z
  .array(WebSearchResultSchema)
  .max(10);

/**
 * TypeScript type otomatis dari schema
 */
export type WebSearchResult = z.infer<typeof WebSearchResultSchema>;


/**
 * =====================================================
 * Open URL Schemas
 * =====================================================
 * Digunakan untuk validasi hasil membuka satu URL
 */

/**
 * Input schema (opsional, bagus untuk konsistensi)
 */
export const OpenUrlInputSchema = z.object({
  url: z.url(),
});

/**
 * Output schema setelah URL dibuka & dibersihkan
 */
export const OpenUrlOutputSchema = z.object({
  url: z.url(),
  content: z.string(), // Konten text bersih
});

export const SummarizeInputSchema = z.object({
  text: z.string().min(50, 'need a bit more text to summarize'), // Minimal 50 karakter untuk bisa disummarize
});

export const SummarizeOutputSchema = z.object({
  summary: z.string().min(1)
});

export const SearchInputSchema = z.object({
  q: z.string().min(5, 'query cannot be empty'),
});

export type SearchInput = z.infer<typeof SearchInputSchema>;

export const SearchAnswerSchema = z.object({
  answer: z.string().min(1),
  sources: z.array(z.url()).default([]),
});

export type SearchAnswer = z.infer<typeof SearchAnswerSchema>;
