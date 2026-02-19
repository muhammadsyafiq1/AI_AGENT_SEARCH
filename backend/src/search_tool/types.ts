export type candidate = {
  answer: string
  sources: string[]
  mode: "web" | "direct"
}

// User Query
//    ↓
// Routing Strategy (regex)
//    ↓
// ┌──────────────┬──────────────┐
// │  Direct Path │   Web Path   │
// │              │              │
// │ LLM Answer   │ Search → URL │
// │              │ → Summarize  │
// └───────┬──────┴──────┬───────┘
//         ↓              ↓
//         └── Candidate (same shape)
//                  ↓
//               UI / Next Chain
