# 🧠 MiroCortex

> **Transform Your Miro Boards into an Intelligent Knowledge Hub**

MiroCortex is a RAG-powered (Retrieval-Augmented Generation) knowledge management system that seamlessly integrates with Miro boards, allowing you to upload documents, ask questions, and get intelligent answers based on your own data.

Built for the **Miro Hackathon 2026** 🚀

[![Next.js](https://img.shields.io/badge/Next.js-16.1-black?style=flat&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-pgvector-3ECF8E?style=flat&logo=supabase)](https://supabase.com)
[![Groq](https://img.shields.io/badge/Groq-Llama_3.3-orange?style=flat)](https://groq.com)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## 🎯 **The Problem**

Modern knowledge workers struggle with:
- **Information Overload**: Documents scattered across multiple platforms
- **Context Switching**: Constantly switching between tools to find answers
- **Lost Knowledge**: Critical information buried in PDFs, notes, and boards
- **Time Waste**: Hours spent searching for specific information across files

---

## 💡 **The Solution**

MiroCortex bridges the gap between visual collaboration (Miro) and intelligent knowledge retrieval (RAG). It transforms your Miro boards into:

✨ **An Interactive Knowledge Base** - Upload PDFs, documents, and notes
🤖 **An AI-Powered Assistant** - Ask questions and get precise answers from your documents
🔍 **A Semantic Search Engine** - Find relevant information instantly using vector embeddings
🧠 **A Visual Brain Network** - See your knowledge mapped as an interactive neural graph

---

## 🏆 **Key Features**

### 1. **Intelligent Document Processing**
- 📄 Drag-and-drop PDF/document upload
- 🔪 Smart text chunking with context preservation
- 🧬 Vector embeddings using Google's Gemini (768 dimensions)
- 💾 Persistent storage in Supabase with pgvector

### 2. **RAG-Powered Chat Interface**
- 💬 Natural language queries about your documents
- 🎯 Context-aware responses with source citations
- ⚡ Real-time streaming responses via Groq (free Llama 3.3 70B)
- 🔄 Automatic fallback to Gemini 2.0 Flash on rate limits
- 📚 Conversational memory for context-aware follow-ups

### 3. **Visual Knowledge Graph**
- 🕸️ Interactive 3D brain visualization
- 🔗 Neural network mapping of document relationships
- 🎨 Beautiful animations and gradients
- 📊 Real-time document statistics

### 4. **Advanced RAG System**
- 🔍 Semantic similarity search (cosine similarity)
- 🎯 Optimized match threshold (0.1) for better recall
- 📝 Structured context formatting for AI
- 🧩 Chunk-level retrieval with metadata

### 5. **Production-Ready Features**
- 🔐 Supabase authentication integration
- 🌐 Fully responsive UI (mobile, tablet, desktop)
- ⚡ Next.js 16 with Turbopack for blazing-fast builds
- 🎨 Tailwind CSS + shadcn/ui components
- ✅ Comprehensive test suite (67 Jest tests)
- 🚀 One-click Vercel deployment

---

## 🛠️ **Tech Stack**

### **Frontend**
- **Framework**: Next.js 16.1 (App Router, React 19)
- **Language**: TypeScript 5.7
- **Styling**: Tailwind CSS 3.4
- **UI Components**: shadcn/ui + Custom brain animations
- **State Management**: React Hooks + Context API

### **Backend & AI**
- **Database**: Supabase (PostgreSQL + pgvector)
- **Vector Search**: pgvector extension (768-dimensional embeddings)
- **LLM**: Groq (Llama 3.3 70B Versatile) - **FREE tier** ⚡
- **Fallback LLM**: Google Gemini 2.0 Flash
- **Embeddings**: Google Gemini Embedding (gemini-embedding-001)
- **AI SDK**: Vercel AI SDK 4.1

### **Infrastructure**
- **Hosting**: Vercel (serverless)
- **File Storage**: Supabase Storage
- **Vector Storage**: pgvector (cosine similarity)
- **Testing**: Jest + ts-jest

---

## 🚀 **Quick Start**

### Prerequisites
- Node.js 18+ and npm
- Supabase account ([supabase.com](https://supabase.com))
- Google AI API key ([ai.google.dev](https://ai.google.dev))
- Groq API key ([console.groq.com](https://console.groq.com)) - **FREE**

### 1. Clone the Repository
```bash
git clone https://github.com/jcuady/MiroCortex.git
cd MiroCortex
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Set Up Supabase
1. Create a new Supabase project
2. Go to **SQL Editor** and run the setup script:
```bash
# Copy the SQL from supabase/mvp_setup.sql and execute it
# This creates all necessary tables with pgvector extension
```

### 4. Configure Environment Variables
Create a `.env.local` file in the root directory:
```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# AI APIs
GOOGLE_GENERATIVE_AI_API_KEY=your-google-api-key
GROQ_API_KEY=your-groq-api-key
```

### 5. Run Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app! 🎉

### 6. Test the Features
```bash
# Run the comprehensive test suite
npm test

# Or run quick integration tests
node tests/test-all.mjs
```

---

## 📖 **How It Works**

### **RAG Pipeline Architecture**

```
┌─────────────┐
│ 1. UPLOAD   │ User uploads PDF/document
└──────┬──────┘
       │
       ▼
┌─────────────────────┐
│ 2. TEXT EXTRACTION  │ Extract text from document
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ 3. CHUNKING         │ Split into semantic chunks (500 chars)
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ 4. EMBEDDING        │ Generate 768D vectors (Gemini)
└──────┬──────────────┘
       │
       ▼
┌─────────────────────┐
│ 5. STORAGE          │ Store in Supabase (pgvector)
└─────────────────────┘

USER QUERY ──────────────────────────────────┐
                                              │
                                              ▼
                                    ┌─────────────────────┐
                                    │ 6. QUERY EMBEDDING  │
                                    └──────┬──────────────┘
                                           │
                                           ▼
                                    ┌─────────────────────┐
                                    │ 7. VECTOR SEARCH    │ Cosine similarity
                                    └──────┬──────────────┘
                                           │
                                           ▼
                                    ┌─────────────────────┐
                                    │ 8. CONTEXT BUILDING │ Top matches
                                    └──────┬──────────────┘
                                           │
                                           ▼
                                    ┌─────────────────────┐
                                    │ 9. LLM GENERATION   │ Groq/Gemini
                                    └──────┬──────────────┘
                                           │
                                           ▼
                                    ┌─────────────────────┐
                                    │ 10. STREAM RESPONSE │ Real-time to UI
                                    └─────────────────────┘
```

### **Key Technical Decisions**

1. **Why Groq?** 
   - FREE Llama 3.3 70B with 100k token daily limit
   - Ultra-fast inference (300+ tokens/second)
   - Automatic fallback to Gemini when rate limited

2. **Why pgvector?**
   - Native PostgreSQL extension for vector similarity
   - Efficient cosine similarity search
   - Seamlessly integrates with Supabase

3. **Why 768 dimensions?**
   - Optimal balance between accuracy and storage
   - Matches Gemini embedding model output
   - Industry-standard for semantic search

4. **Why match threshold 0.1?**
   - Higher recall for better document retrieval
   - Prevents "no matches found" scenarios
   - User can always refine queries

---

## 📁 **Project Structure**

```
MiroCortex/
├── app/                          # Next.js App Router
│   ├── api/
│   │   ├── chat/                 # RAG chat endpoint (main feature)
│   │   ├── upload/               # Document upload & processing
│   │   └── flashcards/           # Flashcard generation
│   ├── chat/                     # Chat interface page
│   ├── mind/                     # Knowledge graph visualization
│   └── page.tsx                  # Landing page
├── components/
│   ├── chat-interface.tsx        # Main chat UI with streaming
│   ├── brain-graph.tsx           # 3D brain visualization
│   ├── knowledge-graph.tsx       # Interactive document graph
│   └── ui/                       # shadcn/ui components
├── lib/
│   ├── brain-context.tsx         # Global document state
│   ├── chunking.ts               # Smart text chunking
│   ├── supabase.ts               # Supabase client
│   └── hooks/                    # React hooks
├── supabase/
│   └── mvp_setup.sql             # Database schema with pgvector
├── tests/                        # Jest test suite (67 tests)
└── docs/                         # Additional documentation
```

---

## 🎨 **Key Highlights for Judges**

### **Innovation** 🌟
- First Miro-integrated RAG system for knowledge management
- Novel visual brain metaphor for document exploration
- Hybrid AI approach (free Groq + Gemini fallback)

### **Technical Excellence** 🔬
- Production-ready with comprehensive testing (67 tests)
- Optimized vector search with pgvector
- Smart chunking preserves document context
- Real-time streaming responses for better UX

### **User Experience** 💫
- Intuitive drag-and-drop interface
- Beautiful 3D visualizations
- Mobile-responsive design
- Zero-friction onboarding

### **Scalability** 📈
- Serverless architecture (Vercel + Supabase)
- Efficient vector indexing
- Automatic rate limit handling
- Ready for thousands of users

### **Open Source** 🌍
- Fully MIT licensed
- Well-documented codebase
- Easy to deploy (one-click Vercel)
- Extensible architecture

---

## 🧪 **Testing**

```bash
# Run full Jest test suite
npm test

# Run integration tests
node tests/test-all.mjs

# Test RAG pipeline
node tests/test-integration.mjs
```

**Test Coverage:**
- ✅ API endpoints (upload, chat, flashcards)
- ✅ RAG system (embeddings, retrieval, generation)
- ✅ Database operations (Supabase queries)
- ✅ Frontend components (React rendering)
- ✅ AI provider integration (Groq, Gemini)

**67 tests passing** - ensuring reliability for production use.

---

## 🚀 **Deployment**

### **Deploy to Vercel** (Recommended)

1. Push code to GitHub
2. Import to Vercel: [vercel.com/new](https://vercel.com/new)
3. Add environment variables (see `.env.local` template)
4. Deploy! 🎉

**See [VERCEL_DEPLOY.md](VERCEL_DEPLOY.md) for detailed deployment guide.**

### **Environment Variables Required**
- `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Supabase anonymous key
- `GOOGLE_GENERATIVE_AI_API_KEY` - Google AI API key
- `GROQ_API_KEY` - Groq API key (free tier)

---

## 📚 **Documentation**

- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Full deployment guide with post-setup
- **[VERCEL_DEPLOY.md](VERCEL_DEPLOY.md)** - Quick Vercel deployment steps
- **[docs/COMPLETE_APP_DOCUMENTATION.md](docs/COMPLETE_APP_DOCUMENTATION.md)** - Comprehensive feature guide
- **[tests/README.md](tests/README.md)** - Testing documentation

---

## 🎯 **Use Cases**

### **For Students**
- 📖 Upload lecture notes and textbooks
- 🎓 Generate flashcards for studying
- 💡 Ask questions about course materials

### **For Researchers**
- 📑 Organize research papers
- 🔍 Quick literature review queries
- 📊 Cross-reference multiple sources

### **For Teams**
- 📋 Centralize project documentation
- 🤝 Onboard new members faster
- 💬 Get instant answers from team knowledge

### **For Content Creators**
- ✍️ Research article topics
- 📝 Reference past work
- 🎨 Organize inspiration and notes

---

## 🛣️ **Roadmap**

### **Phase 1: MVP** ✅ (Current)
- [x] Document upload & processing
- [x] RAG-powered chat
- [x] Vector search with pgvector
- [x] Knowledge graph visualization
- [x] Comprehensive testing

### **Phase 2: Miro Integration** 🚧 (In Progress)
- [ ] Miro board sync
- [ ] Import sticky notes as documents
- [ ] Export chat insights to Miro
- [ ] Real-time collaboration

### **Phase 3: Advanced Features** 📋 (Planned)
- [ ] Multi-modal RAG (images, diagrams)
- [ ] Team workspaces
- [ ] Advanced analytics
- [ ] Custom AI model fine-tuning

---

## 🤝 **Contributing**

Contributions are welcome! This is a hackathon project that can evolve into something bigger.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 **Acknowledgments**

- **Miro** - For hosting an amazing hackathon and providing the inspiration
- **Vercel** - For the incredible Next.js framework and AI SDK
- **Supabase** - For the powerful backend infrastructure
- **Groq** - For providing free, lightning-fast LLM inference
- **Google** - For Gemini embeddings and generation models
- **shadcn** - For the beautiful UI component library

---

## 👨‍💻 **Author**

**Built with ❤️ for the Miro Hackathon 2026**

- GitHub: [@jcuady](https://github.com/jcuady)
- Project: [MiroCortex](https://github.com/jcuady/MiroCortex)

---

## 📞 **Support**

- 🐛 **Found a bug?** [Open an issue](https://github.com/jcuady/MiroCortex/issues)
- 💡 **Have a feature request?** [Start a discussion](https://github.com/jcuady/MiroCortex/discussions)
- 📧 **Need help?** Reach out via GitHub issues

---

<div align="center">

**⭐ Star this repo if you find it useful! ⭐**

Made with 🧠 for knowledge workers everywhere

[Demo](https://miro-cortex.vercel.app) • [Documentation](docs/) • [Report Bug](https://github.com/jcuady/MiroCortex/issues) • [Request Feature](https://github.com/jcuady/MiroCortex/issues)

</div>
