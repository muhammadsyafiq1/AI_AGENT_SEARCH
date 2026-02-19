import { env } from "./env";
import { ChatOpenAI } from "@langchain/openai";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatGroq } from "@langchain/groq";
import { BaseChatModel } from "@langchain/core/language_models/chat_models";

type ModelOptions = {
    temperature?: number;
    maxTokens?: number;
}

export function getChatModel(options: ModelOptions = {}): BaseChatModel {
    const temperature = options.temperature ?? 0.7;

    switch (env.PROVIDER) {
        case "openai":
            return new ChatOpenAI({
                modelName: env.OPENAI_MODEL,
                temperature,
                apiKey: env.OPENAI_API_KEY,
            });
        case "gemini":
            return new ChatGoogleGenerativeAI({
                model: env.GEMINI_MODEL,
                apiKey: env.GOOGLE_API_KEY,
                temperature,
            });
        case "groq":
            return new ChatGroq({
                model: env.GROQ_MODEL,
                temperature,
                apiKey: env.GROQ_API_KEY,
            });
        default:
            throw new Error(`Unsupported provider: ${env.PROVIDER}`);
    }
}