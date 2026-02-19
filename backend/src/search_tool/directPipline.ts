// Mengimpor RunnableLambda dari LangChain
// RunnableLambda digunakan untuk membuat satu langkah (step) dalam pipeline
import { RunnableLambda } from "@langchain/core/runnables";

// Tipe candidate adalah tipe data hasil akhir yang akan dikembalikan
// berisi: answer, sources, dan mode
import { candidate } from "./types";

// Fungsi untuk mengambil instance model LLM (misalnya OpenAI, dll)
import { getChatModel } from "../shared/models";

// Class pesan untuk role system dan user (human)
import { HumanMessage, SystemMessage } from "@langchain/core/messages";


// directPath adalah pipeline sederhana (tanpa web search)
// langsung mengirim pertanyaan user ke LLM
export const directPath = RunnableLambda.from(
  async (input: { q: string; mode: "web" | "direct" }): Promise<candidate> => {

    const model = getChatModel({ temperature: 0.2 });

    const res = await model.invoke([
      new SystemMessage(
        [
          `Today is ${new Date().toDateString()}`,
          "You answer briefly and clearly for beginners",
          "If unsure, say so",
        ].join("\n")
      ),

      // Pertanyaan dari user
      new HumanMessage(input.q),
    ]);

    // Pastikan output dari LLM berbentuk string
    // Karena res.content bisa saja bukan string (misalnya array atau object)
    const directAns = (
      typeof res.content === "string" ? res.content : String(res.content)
    ).trim();

    // Kembalikan hasil dalam format tipe candidate
    return {
      answer: directAns,  // Jawaban dari LLM
      sources: [],        // Kosong karena tidak pakai web search
      mode: "direct",     // Mode direct (bukan web)
    };
  }
);
