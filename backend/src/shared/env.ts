import z from "zod";


const EnvSchema = z.object({
    PORT: z.string().default("5000"),
    PROVIDER: z.enum(["openai", "gemini", "groq"]).default("openai"),
    OPENAI_MODEL: z.string().default("gpt-4.1-mini"),
    GEMINI_MODEL: z.string().default("gemini-2.0-flash-lite"),
    GROQ_MODEL: z.string().default("llama-3.1-8b-instant"),
    SEARCH_PROVIDER: z.enum(["tavily", "serper"]).default("tavily"),
    TAVILY_API_KEY: z.string().optional(),
    ALLOWED_ORIGIN: z.string().default("http://localhost:3000"),
    OPENAI_API_KEY: z.string().optional(),
    GOOGLE_API_KEY: z.string().optional(),
    GROQ_API_KEY: z.string().optional(),
})

export const env = EnvSchema.parse(process.env)