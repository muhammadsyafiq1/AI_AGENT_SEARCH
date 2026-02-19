import { convert } from "html-to-text";
import { OpenUrlOutputSchema } from "./schemas";

/**
 * =====================================================
 * openUrl
 * -----------------------------------------------------
 * - Membuka sebuah URL
 * - Mengambil konten HTML / text
 * - Membersihkan konten (hapus nav, footer, script)
 * - Membatasi panjang konten
 * - Return data terstruktur & tervalidasi
 * =====================================================
 */
export async function openUrl(url: string) {
  // 1️ Validasi & normalisasi URL
  const normalized = validateUrl(url);

  // 2️ Fetch halaman dengan User-Agent khusus (biar tidak diblokir)
  const res = await fetch(normalized, {
    headers: {
      "User-Agent": "agent-core/1.0 (+course-demo)",
    },
  });

  // 3️ Jika gagal, ambil body error
  if (!res.ok) {
    const body = await safeText(res);
    throw new Error(
      `Failed to open URL: ${normalized}, status: ${res.status}, body: ${body}`
    );
  }

  // 4️ Cek content-type
  const contentType = res.headers.get("content-type") ?? "";
  const raw = await res.text();

  /**
   * 5️ Jika HTML → konversi ke text
   * Kalau bukan HTML (misalnya text/plain), pakai langsung
   */
  const text = contentType.includes("text/html")
    ? convert(raw, {
        wordwrap: false,
        selectors: [
          { selector: "nav", format: "skip" },
          { selector: "footer", format: "skip" },
          { selector: "header", format: "skip" },
          { selector: "script", format: "skip" },
        ],
      })
    : raw;

  // 6️ Rapikan whitespace & batasi ukuran
  const cleaned = collapseWhiteSpaces(text);
  const capped = cleaned.slice(0, 8000); // Batasi supaya hemat token

  // 7️ Validasi output sebelum dikirim ke chain berikutnya
  return OpenUrlOutputSchema.parse({
    url: normalized,
    content: capped,
  });
}

/**
 * =====================================================
 * Helper: Validasi & normalisasi URL
 * =====================================================
 */
function validateUrl(url: string) {
  try {
    const parsed = new URL(url);

    // Hanya izinkan http & https
    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error(`Unsupported protocol: ${parsed.protocol}`);
    }

    return parsed.toString();
  } catch {
    throw new Error(`Invalid URL: ${url}`);
  }
}

/**
 * =====================================================
 * Helper: Ambil body response dengan aman
 * =====================================================
 */
async function safeText(res: Response) {
  try {
    return await res.text();
  } catch {
    return "<no body>";
  }
}

/**
 * =====================================================
 * Helper: Rapikan whitespace
 * =====================================================
 */
function collapseWhiteSpaces(text: string) {
  return text.replace(/\s+/g, " ").trim();
}
