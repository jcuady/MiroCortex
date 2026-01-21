# 🧠 CORTEX AI — Personal Knowledge AI (MVP)

## Overview
**CORTEX AI** is a minimalist, black-and-white SaaS web app that acts as a **Second Brain for Professionals**.  
Users can upload mock documents, visualize them as a “brain network,” and chat with an AI that remembers context — all simulated locally for this MVP.

This version is **front-end only** (no database, no paid APIs).  
It uses **mock JSON data** to simulate document memory, chat responses, and knowledge visualization.

---

## ⚙️ Tech Stack
- **Framework:** Next.js 14 (App Router)
- **Styling:** TailwindCSS + shadcn/ui
- **Animation:** Framer Motion
- **Icons:** Lucide React
- **Visualization:** React-Force-Graph
- **Fonts:** Inter or Satoshi
- **Theme:** Black & White only
- **Backend:** None (mock JSON only)

---

## 🎨 Design Goals
- Sleek, futuristic, **Apple-level minimalism**
- **Black background** with **white text**
- Subtle **glassmorphic** panels and shadows
- Sidebar-based **SaaS layout**
- Dynamic “living brain” feel
- Fully **responsive** (desktop + mobile)

---

## 🧩 Layout Structure

### Sidebar (Left)
- Logo: `🧠 CORTEX AI`
- Navigation:
  - **My Brain** – lists mock data categories (Projects, Research, Ideas)
  - **Upload Files** – triggers simulated upload animation
  - **Memory Simulation** – toggle ON/OFF (purely visual)
  - **Settings** – placeholder
- Footer: small copyright

### Main Panel
- Header: “Your Second Brain”
- **Chat interface**:
  - Textbox for user input
  - Message stream with mock AI answers
  - Each response includes a “Sources” drawer
- Smooth scroll and fade animations

### Brain Simulation Panel
- Optional right-side or full-screen modal
- Visualizes “knowledge network” using **React-Force-Graph**
- Nodes represent mock documents/topics
- Subtle animation of lines and pulses to mimic neuron activity
- Clicking a node opens a modal summary

---

## 📊 Mock Data Example

```json
{
  "documents": [
    { "id": 1, "title": "Project Atlas Notes", "summary": "Automation ideas for logistics systems." },
    { "id": 2, "title": "Client TGM Express", "summary": "Freight automation proposal and workflow notes." },
    { "id": 3, "title": "AI Research Snippets", "summary": "Embeddings, RAG concepts, and semantic search ideas." }
  ],
  "qa": [
    {
      "question": "What are my automation projects?",
      "answer": "You’ve explored automation concepts in Project Atlas and your TGM Express proposal.",
      "sources": ["Project Atlas Notes", "Client TGM Express"]
    },
    {
      "question": "Summarize my AI research.",
      "answer": "Your research covers embeddings, retrieval-augmented generation, and their use in personal knowledge systems.",
      "sources": ["AI Research Snippets"]
    }
  ]
}
🧠 Core Features (Simulated)
Upload Simulation

Click “Upload Files” → animate a mock upload process

Add new mock file entries in sidebar & brain visualization

Chat Interface

User types a question

App searches mock JSON for matching Q&A

Displays smooth, animated response with “Sources”

Brain Visualization

Renders dynamic, clickable nodes (documents/topics)

Lines connect related nodes (Projects → Clients → Research)

Node click shows modal with summary

Memory Simulation Toggle

When ON → nodes glow subtly, move faster

When OFF → calm, static state

Purely visual, enhances immersion

🎨 UI Design Rules
Background: #000000

Text: #FFFFFF

Accents / Dividers: #444444 or translucent glass effect

Components: rounded-xl, soft shadows, white outlines

Buttons: white border, black fill, invert on hover

Transitions: use Framer Motion for smooth state changes

💬 Copywriting
Hero Text: “Your Second Brain for Everything You Know.”

Tagline: “Upload your thoughts. Ask anything. Cortex remembers.”

Empty State: “No files yet — feed your Cortex.”

🧰 Deliverables
Fully functional Next.js project

Sidebar navigation + main chat UI

Mock data simulation (documents + Q&A)

Animated brain visualization panel

Responsive layout

No database or backend required

🚀 Goal
Deliver a free, fully local MVP prototype of CORTEX AI:

Modern SaaS design

Black-and-white minimalist theme

Interactive chat + animated brain visualization

Ready for future upgrade to Supabase + pgvector for embeddings & memory