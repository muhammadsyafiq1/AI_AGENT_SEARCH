"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";

/*
  Tipe response dari backend (/search endpoint)
*/
type SearchResponse = {
  answer: string;
  sources: string[];
};

// Turn chat adalah satu iterasi percakapan
type CurrentChatTurn =
  | {
      role: "user";
      content: string;
    }
  | {
      role: "assistant";
      content: string;
      sources: string[];
      time: number;
      error?: string;
    };

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export default function Home() {
  /*
    ==========================
    STATE MANAGEMENT
    ==========================
  */
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [chat, setChat] = useState<CurrentChatTurn[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  /*
    ==========================
    AUTO SCROLL
    ==========================
  */
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [chat]);

  /*
    ==========================
    RUN SEARCH
    ==========================
  */
  async function runSearch(prompt: string) {
    setLoading(true);

    const startTime = performance.now();

    // 1️ Tambahkan user ke chat
    const newUserTurn: CurrentChatTurn = {
      role: "user",
      content: prompt,
    };

    setChat((prev) => [...prev, newUserTurn]);

    // 2️ Bangun history dari chat + user terbaru
    const history = [...chat, newUserTurn].map((turn) => ({
      role: turn.role,
      content: turn.content,
    }));

    try {
      const res = await fetch(`${API_URL}/search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          q: prompt,
          history, // ✅ kirim history ke backend
        }),
      });

      const json = await res.json();
      const timeDiff = Math.round(performance.now() - startTime);

      if (!res.ok) {
        setChat((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              "I tried to answer, but something went wrong. Please try again.",
            sources: [],
            time: timeDiff,
            error: "Request failed",
          },
        ]);
      } else {
        const data = json as SearchResponse;

        setChat((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.answer,
            sources: data.sources,
            time: timeDiff,
          },
        ]);
      }
    } catch (error) {
      const timeDiff = Math.round(performance.now() - startTime);

      setChat((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "I tried to answer, but something went wrong. Please try again.",
          sources: [],
          time: timeDiff,
          error: "Network error",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  /*
    ==========================
    HANDLE SUBMIT
    ==========================
  */
  async function handleChatSubmit(e: FormEvent) {
    e.preventDefault();

    const prompt = query.trim();
    if (!prompt || loading) return;

    setQuery("");
    await runSearch(prompt);
  }

  /*
    ==========================
    UI
    ==========================
  */
  return (
    <div className="flex h-dvh flex-col bg-[#f9fafb] text-gray-900">
      {/* HEADER */}
      <header className="border-b bg-white px-4 py-3 text-sm flex items-center justify-between">
        <div className="flex flex-col">
          <span className="font-medium text-gray-800">
            Search V1 (LCEL Web Agent)
          </span>
          <span className="text-[12px] text-gray-500">
            Answer with sources. Some queries browse the web.
          </span>
        </div>
      </header>

      {/* MAIN CHAT */}
      <main
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-4 py-6 space-y-6"
      >
        {chat.length === 0 && (
          <div className="mx-auto max-w-2xl text-center text-sm text-gray-500">
            <div className="text-base font-semibold text-gray-800 mb-1">
              Ask anything
            </div>
          </div>
        )}

        {chat.map((turn, idx) => {
          if (turn.role === "user") {
            return (
              <div
                key={idx}
                className="mx-auto max-w-2xl flex justify-end text-right"
              >
                <div className="inline-block rounded-2xl bg-gray-900 px-4 py-3 text-sm text-white shadow-md">
                  {turn.content}
                </div>
              </div>
            );
          }

          return (
            <div
              key={idx}
              className="mx-auto max-w-2xl flex items-start gap-3 text-left"
            >
              <div className="flex h-8 w-8 flex-none items-center justify-center rounded-md bg-gray-800 text-[11px] text-white font-semibold">
                AI
              </div>

              <div className="flex-1 space-y-3">
                <div className="inline-block rounded-2xl bg-white px-4 py-3 text-sm text-gray-900 shadow-sm ring-1 ring-gray-200 whitespace-pre-wrap">
                  {turn.content}
                </div>

                <div className="text-[11px] text-gray-500 flex flex-wrap items-center gap-x-2">
                  {typeof turn.time === "number" && (
                    <span>answered in {turn.time} ms</span>
                  )}
                  {turn?.error && <span>{turn.error}</span>}
                </div>

                {turn.sources && turn.sources.length > 0 && (
                  <div className="rounded-lg bg-white px-3 py-2 text-[12px] shadow-sm ring-1 ring-gray-200">
                    <div className="text-[11px] font-medium text-gray-600 mb-1">
                      Sources
                    </div>
                    <ul className="space-y-1">
                      {turn.sources.map((source, idx) => (
                        <li key={idx} className="truncate">
                          <Link
                            href={source}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-500 underline break-all"
                          >
                            {source}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="mx-auto max-w-2xl flex items-start gap-3 text-left">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-gray-700 text-[11px] font-semibold text-white">
              ...
            </div>
            <p className="inline-block rounded-2xl bg-white px-4 py-3 text-sm text-gray-900 shadow-sm ring-1 ring-gray-200">
              Thinking...
            </p>
          </div>
        )}
      </main>

      {/* INPUT */}
      <footer className="border-t bg-white px-4 py-4">
        <form
          onSubmit={handleChatSubmit}
          className="mx-auto flex w-full max-w-2xl items-center gap-2"
        >
          <Input
            className="w-full"
            placeholder="Ask your query..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={loading}
          />
          <Button disabled={loading || query.trim().length < 2} type="submit">
            {loading ? "..." : "Send"}
          </Button>
        </form>
      </footer>
    </div>
  );
}
