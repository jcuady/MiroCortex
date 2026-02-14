# MiroCortex - Setup & Testing Guide

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ installed
- Supabase account (free tier works)
- Google Gemini API key (free tier works)

### 1. Environment Setup

Create `.env.local` in the project root:

```bash
# Google Gemini API Configuration 
GOOGLE_GENERATIVE_AI_API_KEY=AIzaSyBUCxeKO2tTy3Hmx_sbWuPFzExGs0W_Ir8

# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://bxdfyswsdasxomnkpldf.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ4ZGZ5c3dzZGFzeG9tbmtwbGRmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEwNjU3NDAsImV4cCI6MjA4NjY0MTc0MH0.W5aX9LH4tnpLjkj1_SBW-m85kmoFSMUhdrTRtSe2--Q
```

### 2. Database Setup

1. Go to Supabase SQL Editor:
   https://supabase.com/dashboard/project/bxdfyswsdasxomnkpldf/sql/new

2. Copy & paste the entire content from `supabase/mvp_setup.sql`

3. Click "Run" - this will:
   - Enable pgvector extension
   - Create all tables (documents, document_chunks, messages, memory, flashcards)
   - Create vector search functions
   - Set up indexes for performance

### 3. Install Dependencies

```bash
npm install
```

### 4. Build & Verify

```bash
npm run build
```

This should complete without errors. If you see TypeScript errors, check the output.

### 5. Start the Server

```bash
npm run dev
```

Server will start at http://localhost:3000

---

## 🧪 Testing

### Option 1: Full System Test (Recommended)

Tests **everything** - environment, database, APIs, RAG, embeddings:

```bash
npm run test:system
```

This will:
- ✓ Verify environment variables
- ✓ Check Supabase connection & tables
- ✓ Test vector search functions (RAG)
- ✓ Seed Miro sample boards
- ✓ Test chat API with streaming
- ✓ Test upload API with file processing
- ✓ Verify RAG end-to-end
- ✓ Check database content

**Expected output:**
```
✓ NEXT_PUBLIC_SUPABASE_URL is set
✓ Supabase connection successful
✓ match_document_chunks function exists
✓ Miro sample boards seeded successfully
✓ Chat returns streaming response
✓ Upload creates chunks
...
🎉 All tests passed! MiroCortex is fully functional.
```

### Option 2: Integration Test (Frontend ↔ Backend)

Tests that UI components properly call backend APIs:

```bash
# Make sure server is running first!
npm run dev

# In another terminal:
npm run test:integration
```

This tests:
- ✓ Chat interface → Chat API integration
- ✓ Upload component → Upload API integration
- ✓ Documents page → Supabase integration
- ✓ Complete RAG flow (upload → embed → chat → retrieve)
- ✓ Error handling & fallback logic

### Option 3: Build Test

Verifies no TypeScript/compilation errors:

```bash
npm run build
```

Should show:
```
✓ Compiled successfully
✓ Finished TypeScript
✓ Generating static pages
```

---

## 📋 Testing Checklist

### Database Setup Verification

```sql
-- Run this in Supabase SQL Editor to verify setup

-- Check pgvector extension
SELECT extname FROM pg_extension WHERE extname = 'vector';

-- Check tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('documents', 'document_chunks', 'messages', 'memory', 'flashcards');

-- Check vector search functions
SELECT routine_name FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_name LIKE 'match_%';

-- Count seeded data
SELECT type, COUNT(*) FROM documents GROUP BY type;
SELECT COUNT(*) as chunk_count FROM document_chunks;
```

### Manual Testing Steps

1. **Upload Test**
   - Go to http://localhost:3000/chat
   - Upload a PDF or TXT file
   - Verify processing completes
   - Check that file appears in /memory page

2. **Chat Test**
   - Ask: "What is MiroCortex?"
   - Should get response mentioning roadmap, features, or technical architecture
   - Response should cite sources (mentions document names)

3. **RAG Test**
   - Upload a document about a specific topic
   - Wait 2-3 seconds for processing
   - Ask a question about that topic
   - AI should answer using your uploaded document

4. **Miro Boards Test**
   - Go to Boards page (/mind)
   - Should see explanation about Miro import
   - Check that /memory shows 5 Miro boards if seeded

---

## 🔧 Troubleshooting

### "Supabase connection failed"
- Check `.env.local` has correct SUPABASE_URL and SUPABASE_ANON_KEY
- Verify you ran `mvp_setup.sql` in Supabase SQL Editor

### "Tables not created"
- Go to Supabase Dashboard → SQL Editor
- Run the entire `supabase/mvp_setup.sql` file
- Check for any error messages in the SQL output

### "Chat returns empty/generic responses"
- Run `POST http://localhost:3000/api/seed` to load sample data
- Or upload your own documents first
- Wait a few seconds after upload for embedding processing

### "Upload fails"
- Check file size < 10MB
- Verify Gemini API key is correct
- Check browser console for errors
- Try with a simple TXT file first

### "Build fails with TypeScript errors"
- Run `npm install` to ensure all dependencies
- Check that all imports are correct
- Look for the specific file and line number in error message

### "npm run dev fails"
- Kill any existing Node processes:
  ```bash
  Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
  ```
- Delete `.next` folder and try again
- Check that port 3000 is not in use

---

## 🎯 What Works Now

### ✅ Backend (APIs)
- `/api/chat` - RAG-powered chat with Gemini 2.0 Flash
- `/api/upload` - File processing (PDF, DOCX, TXT, images, CSV)
- `/api/seed` - Loads 5 Miro sample boards for demo
- Vector search with pgvector (768-dimensional embeddings)
- Streaming responses for real-time feel

### ✅ Frontend (UI)
- Chat interface with real API integration
- File upload with progress indicator
- Document library (/memory page)
- Knowledge graph (/network page)
- Boards page (/mind page)
- Light mode as default with Miro colors

### ✅ RAG System
- Document chunking (1500-2000 chars per chunk)
- Gemini embeddings (768 dimensions)
- Cosine similarity search
- Source attribution in responses
- Conversation memory for context
- Fallback to sample data if no documents

---

## 📊 Architecture Overview

```
User Input → Frontend (React)
    ↓
Chat Interface → POST /api/chat
    ↓
Embed query → Gemini embedding-001
    ↓
Vector search → Supabase pgvector (match_document_chunks)
    ↓
Retrieve top 20 chunks → Construct context
    ↓
Stream response ← Gemini 2.0 Flash with context
    ↓
Display to user ← Frontend receives streaming text
```

```
File Upload → Frontend
    ↓
FormData → POST /api/upload
    ↓
Extract content (PDF/DOCX/TXT/Image)
    ↓
Chunk text (1500 chars, 300 overlap)
    ↓
Batch embed chunks → Gemini embedding-001
    ↓
Store in Supabase → documents + document_chunks
    ↓
Return metadata ← Frontend shows success
```

---

## 🎨 Demo Data

The system includes 5 Miro sample boards:
1. **Product Roadmap Q1 2026** - Features, initiatives, milestones
2. **Design Sprint Workshop Notes** - UX research, user personas
3. **Team Retrospective - Sprint 23** - Agile retrospective results
4. **API Architecture Diagram** - Technical architecture details
5. **Competitive Analysis Board** - Market analysis, competitors

Load them with:
```bash
curl -X POST http://localhost:3000/api/seed
# or
Invoke-WebRequest -Uri http://localhost:3000/api/seed -Method POST
```

---

## 💡 Tips

- **Use real documents**: Upload your own PDFs for best results
- **Be specific**: Ask detailed questions to get better RAG responses
- **Check sources**: AI responses cite which documents were used
- **Chunk size**: Larger documents are automatically split into optimal chunks
- **Wait for processing**: File uploads take 2-5 seconds for embedding generation

---

## 📚 File Structure

```
MiroCortex/
├── app/
│   ├── api/
│   │   ├── chat/route.ts         # RAG-powered chat endpoint
│   │   ├── upload/route.ts       # File processing endpoint
│   │   └── seed/route.ts         # Sample data loader
│   ├── chat/page.tsx             # Main chat interface
│   ├── memory/page.tsx           # Document library
│   └── network/page.tsx          # Knowledge graph
├── components/
│   ├── chat-interface.tsx        # Chat UI (now uses real API)
│   └── sidebar.tsx               # Navigation
├── lib/
│   ├── brain-context.tsx         # Upload logic (now uses real API)
│   └── hooks/
│       ├── useDocuments.ts       # Fetch documents from Supabase
│       └── useKnowledgeGraph.ts  # Build knowledge graph
├── scripts/
│   ├── test-full-system.mjs      # Comprehensive system test
│   └── test-integration.mjs      # Frontend-backend integration test
├── supabase/
│   └── mvp_setup.sql             # Database schema & functions
└── .env.local                    # Environment variables
```

---

## 🚢 Next Steps

1. Run `npm run test:system` to verify everything works
2. Upload your own documents via /chat
3. Try asking questions about your documents
4. Check /memory to see your knowledge base
5. View /network to see document connections

---

## ❓ FAQ

**Q: Do I need Supabase Pro?**
A: No, free tier works fine for MVP/demo.

**Q: Is my data private?**
A: Current MVP has no RLS - don't upload sensitive data. Add auth in production.

**Q: Can I use different AI models?**
A: Yes, code uses Vercel AI SDK - swap Gemini for OpenAI/Anthropic easily.

**Q: What file types are supported?**
A: PDF, DOCX, TXT, Markdown, CSV, and images (with vision).

**Q: How accurate is the RAG?**
A: Depends on document quality. Best with well-structured technical docs.

---

Built for Miro Hackathon 2026 🎨
