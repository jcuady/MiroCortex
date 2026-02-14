import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { google } from '@ai-sdk/google';
import { embedMany } from 'ai';

// Miro Sample Board Data - Rich content for RAG demo
const MIRO_SAMPLE_BOARDS = [
    {
        title: "Product Roadmap Q1 2026",
        type: "miro-board",
        content: `# Product Roadmap Q1 2026

## Vision
Transform MiroCortex into the leading AI-powered knowledge management platform that seamlessly integrates with Miro boards.

## Key Initiatives

### 1. AI Chat Enhancement (Priority: High)
- **Goal**: Enable natural language queries across all uploaded documents and Miro boards
- **Features**:
  - Semantic search with vector embeddings
  - Multi-document summarization
  - Context-aware responses citing sources
  - Support for PDF, DOCX, images, and Miro boards
- **Timeline**: January 15 - February 15
- **Owner**: AI Team
- **Success Metrics**: 90% query accuracy, <2s response time

### 2. Miro Integration Deep Dive (Priority: High)
- **Goal**: Full bidirectional sync between MiroCortex and Miro
- **Features**:
  - Import sticky notes, shapes, and text from Miro boards
  - Auto-generate flashcards from board content
  - Create mind maps from document summaries
  - Export insights back to Miro as widgets
- **Timeline**: February 1 - March 1
- **Owner**: Integration Team
- **Dependencies**: Miro API v2, OAuth flow

### 3. Knowledge Graph Visualization (Priority: Medium)
- **Goal**: Visual representation of document relationships
- **Features**:
  - Force-directed graph of connected concepts
  - Click-through to source documents
  - Filter by document type, date, tags
- **Timeline**: February 15 - March 15
- **Owner**: Frontend Team

### 4. Study Mode & Flashcards (Priority: Medium)
- **Goal**: Active recall system for learning
- **Features**:
  - Auto-generate flashcards from any document
  - Spaced repetition algorithm
  - Progress tracking and analytics
- **Timeline**: March 1 - March 30
- **Owner**: Learning Team

## Technical Architecture
- Next.js 14 with App Router
- Supabase for database + pgvector for embeddings
- Google Gemini 2.0 Flash for AI generation
- Miro SDK for board integration

## Milestones
| Milestone | Date | Status |
|-----------|------|--------|
| MVP Chat with RAG | Jan 30 | 🟢 On Track |
| Miro Import Beta | Feb 15 | 🟡 In Progress |
| Knowledge Graph v1 | Mar 1 | ⚪ Not Started |
| Public Beta Launch | Mar 15 | ⚪ Not Started |`,
        chunks: [
            "Product Roadmap Q1 2026 Vision: Transform MiroCortex into the leading AI-powered knowledge management platform that seamlessly integrates with Miro boards.",
            "AI Chat Enhancement (Priority: High) - Goal: Enable natural language queries across all uploaded documents and Miro boards. Features include semantic search with vector embeddings, multi-document summarization, context-aware responses citing sources, and support for PDF, DOCX, images, and Miro boards. Timeline: January 15 - February 15. Owner: AI Team. Success Metrics: 90% query accuracy, <2s response time.",
            "Miro Integration Deep Dive (Priority: High) - Goal: Full bidirectional sync between MiroCortex and Miro. Features: Import sticky notes, shapes, and text from Miro boards, auto-generate flashcards from board content, create mind maps from document summaries, export insights back to Miro as widgets. Timeline: February 1 - March 1. Owner: Integration Team. Dependencies: Miro API v2, OAuth flow.",
            "Knowledge Graph Visualization (Priority: Medium) - Goal: Visual representation of document relationships. Features: Force-directed graph of connected concepts, click-through to source documents, filter by document type, date, tags. Timeline: February 15 - March 15. Owner: Frontend Team.",
            "Study Mode & Flashcards (Priority: Medium) - Goal: Active recall system for learning. Features: Auto-generate flashcards from any document, spaced repetition algorithm, progress tracking and analytics. Timeline: March 1 - March 30. Owner: Learning Team.",
            "MiroCortex Technical Architecture: Next.js 14 with App Router, Supabase for database + pgvector for embeddings, Google Gemini 2.0 Flash for AI generation, Miro SDK for board integration.",
            "MiroCortex Milestones: MVP Chat with RAG due Jan 30 (On Track), Miro Import Beta due Feb 15 (In Progress), Knowledge Graph v1 due Mar 1 (Not Started), Public Beta Launch due Mar 15 (Not Started)."
        ]
    },
    {
        title: "Design Sprint Workshop Notes",
        type: "miro-board",
        content: `# Design Sprint Workshop - MiroCortex UX

## Day 1: Map & Understand

### Problem Statement
Users struggle to find and recall information from their uploaded documents. Current search is keyword-based and misses semantic meaning.

### User Personas

**Sarah - Graduate Student**
- Uploads research papers and lecture notes
- Needs: Quick summaries, citation help, study flashcards
- Pain points: Information overload, can't find specific concepts

**Marcus - Product Manager**
- Uploads PRDs, meeting notes, competitive analysis
- Needs: Cross-document insights, trend identification
- Pain points: Context switching between tools, losing track of decisions

**Elena - Knowledge Worker**
- Uploads reports, manuals, training materials
- Needs: On-demand answers, procedural guidance
- Pain points: Outdated information, manual note-taking

### User Journey Map
1. Upload document → 2. Wait for processing → 3. Ask question → 4. Review AI answer → 5. Verify sources → 6. Take action

### Key Insights
- Users want citations to trust AI responses
- Speed matters more than perfection
- Visual organization aids memory retention

## Day 2: Sketch Solutions

### Concept A: Chat-First Interface
- Single input for everything (upload + chat)
- AI proactively suggests related content
- Inline citations with hover previews

### Concept B: Dashboard Overview
- Document grid with AI-generated summaries
- Quick actions: Summarize, Quiz Me, Find Related
- Activity timeline showing recent interactions

### Concept C: Knowledge Graph Central
- Visual network of all documents and concepts
- Click nodes to drill down
- AI explains connections between documents

### Winning Direction
Hybrid approach: Chat-first with knowledge graph sidebar. Best of conversational UX with visual exploration.

## Day 3: Prototype Key Flows

### Flow 1: Document Upload
1. Drag & drop or paste Miro board URL
2. Show processing animation with status
3. AI generates instant summary
4. Suggest follow-up questions

### Flow 2: Knowledge Query
1. User types natural question
2. Show thinking animation
3. Display answer with source documents highlighted
4. Offer related questions to explore

### Flow 3: Study Mode
1. Select documents to study
2. AI generates flashcard deck
3. Spaced repetition review
4. Track mastery progress`,
        chunks: [
            "Design Sprint Workshop - MiroCortex UX. Day 1: Map & Understand. Problem Statement: Users struggle to find and recall information from their uploaded documents. Current search is keyword-based and misses semantic meaning.",
            "User Personas - Sarah (Graduate Student): Uploads research papers and lecture notes. Needs quick summaries, citation help, study flashcards. Pain points: Information overload, can't find specific concepts.",
            "User Personas - Marcus (Product Manager): Uploads PRDs, meeting notes, competitive analysis. Needs cross-document insights, trend identification. Pain points: Context switching between tools, losing track of decisions.",
            "User Personas - Elena (Knowledge Worker): Uploads reports, manuals, training materials. Needs on-demand answers, procedural guidance. Pain points: Outdated information, manual note-taking.",
            "User Journey Map: 1. Upload document → 2. Wait for processing → 3. Ask question → 4. Review AI answer → 5. Verify sources → 6. Take action. Key Insights: Users want citations to trust AI responses, speed matters more than perfection, visual organization aids memory retention.",
            "Design Concepts - Concept A: Chat-First Interface with single input for everything (upload + chat), AI proactively suggests related content, inline citations with hover previews. Concept B: Dashboard Overview with document grid and AI-generated summaries. Concept C: Knowledge Graph Central with visual network of all documents.",
            "Winning Direction: Hybrid approach - Chat-first with knowledge graph sidebar. Best of conversational UX with visual exploration. Combines ease of chat with visual document exploration.",
            "Prototype Key Flows - Document Upload: Drag & drop or paste Miro board URL, show processing animation, AI generates instant summary, suggest follow-up questions. Knowledge Query: Natural question input, thinking animation, answer with source documents highlighted. Study Mode: Select documents, AI generates flashcard deck, spaced repetition review."
        ]
    },
    {
        title: "Team Retrospective - Sprint 23",
        type: "miro-board",
        content: `# Sprint 23 Retrospective

## Sprint Overview
- Duration: Jan 27 - Feb 10, 2026
- Team Size: 5 engineers, 1 designer, 1 PM
- Velocity: 42 story points (target: 45)

## What Went Well 🎉

### Technical Achievements
- Successfully implemented pgvector for semantic search
- Chat response time reduced from 5s to 1.8s
- Zero production incidents during sprint
- Code review turnaround < 4 hours

### Team Dynamics
- Great collaboration on complex RAG implementation
- Daily standups were focused and productive
- Knowledge sharing sessions well-attended
- New team member onboarded smoothly

### Process Improvements
- Automated deployment pipeline saved 2 hours/day
- Feature flags enabled safe rollouts
- Documentation quality improved significantly

## What Could Be Better 🔧

### Technical Debt
- Embedding batch processing needs optimization
- Some API endpoints lack proper error handling
- Test coverage at 65%, should be 80%+
- Performance monitoring gaps identified

### Communication
- Requirements clarity could improve
- Cross-team dependencies not tracked well
- Design handoff sometimes delayed
- Stakeholder updates inconsistent

### Planning
- Underestimated complexity of Miro integration
- Too many parallel work streams
- Sprint scope changed mid-sprint
- Buffer time for unknowns insufficient

## Action Items ✅

| Action | Owner | Due Date |
|--------|-------|----------|
| Add error handling middleware | Alex | Feb 15 |
| Increase test coverage to 75% | Team | Feb 20 |
| Weekly stakeholder email update | PM | Ongoing |
| Create Miro integration tech spec | Jordan | Feb 12 |
| Set up performance dashboards | DevOps | Feb 17 |

## Team Mood Score
- Overall: 7.5/10
- Workload: Balanced
- Morale: High
- Confidence in next sprint: Strong

## Kudos Corner 🌟
- Big thanks to Sarah for the late-night production fix
- Marcus's code review feedback was exceptionally helpful
- Design team delivered ahead of schedule
- Great teamwork on the demo presentation`,
        chunks: [
            "Sprint 23 Retrospective - Overview: Duration Jan 27 - Feb 10, 2026. Team Size: 5 engineers, 1 designer, 1 PM. Velocity: 42 story points (target: 45).",
            "What Went Well - Technical Achievements: Successfully implemented pgvector for semantic search, chat response time reduced from 5s to 1.8s, zero production incidents during sprint, code review turnaround under 4 hours.",
            "What Went Well - Team Dynamics: Great collaboration on complex RAG implementation, daily standups were focused and productive, knowledge sharing sessions well-attended, new team member onboarded smoothly.",
            "What Went Well - Process Improvements: Automated deployment pipeline saved 2 hours/day, feature flags enabled safe rollouts, documentation quality improved significantly.",
            "What Could Be Better - Technical Debt: Embedding batch processing needs optimization, some API endpoints lack proper error handling, test coverage at 65% should be 80%+, performance monitoring gaps identified.",
            "What Could Be Better - Communication and Planning: Requirements clarity could improve, cross-team dependencies not tracked well, underestimated complexity of Miro integration, too many parallel work streams.",
            "Sprint Action Items: Add error handling middleware (Alex, Feb 15), Increase test coverage to 75% (Team, Feb 20), Weekly stakeholder email update (PM, Ongoing), Create Miro integration tech spec (Jordan, Feb 12), Set up performance dashboards (DevOps, Feb 17).",
            "Team Mood Score: Overall 7.5/10, Workload Balanced, Morale High, Confidence in next sprint Strong. Kudos to Sarah for late-night production fix, Marcus's helpful code reviews, and design team delivering ahead of schedule."
        ]
    },
    {
        title: "API Architecture Diagram",
        type: "miro-board",
        content: `# MiroCortex API Architecture

## System Overview

MiroCortex uses a modern serverless architecture built on Next.js API routes with Supabase as the backend.

## Core Components

### 1. API Gateway Layer
- Next.js API Routes (Edge Runtime)
- Rate limiting: 100 requests/minute per user
- Authentication via Supabase JWT tokens
- CORS configuration for frontend domains

### 2. AI Processing Layer

#### Embedding Service
- Model: Google Gemini gemini-embedding-001
- Dimensions: 768 vectors
- Batch size: 20 chunks per request
- Caching: Redis for frequent queries

#### Generation Service
- Model: Google Gemini 2.0 Flash
- Context window: 1M tokens
- Temperature: 0.7 for creative, 0.3 for factual
- Streaming responses for better UX

### 3. Data Layer

#### Supabase PostgreSQL
- Tables: documents, document_chunks, messages, memory, flashcards
- pgvector extension for similarity search
- IVFFlat indexes for fast retrieval
- RLS policies for multi-tenant security

#### Vector Search Functions
- match_document_chunks: Cosine similarity search on document chunks
- match_memory: Retrieve relevant conversation history
- Threshold: 0.3 for documents, 0.5 for memory

### 4. Storage Layer
- Supabase Storage for file uploads
- Max file size: 10MB
- Supported formats: PDF, DOCX, TXT, PNG, JPG, CSV

## API Endpoints

### Chat API (/api/chat)
- POST: Send message, get AI response with RAG
- GET: Retrieve conversation history
- Streaming: Server-Sent Events for real-time

### Upload API (/api/upload)
- POST: Upload file, extract content, generate embeddings
- Supports: PDF, DOCX, images (with vision), CSV

### Flashcards API (/api/flashcards)
- GET: List flashcards for user
- POST: Create flashcard
- PATCH: Update review status
- DELETE: Remove flashcard

### Share API (/api/share)
- POST: Generate shareable link
- GET: Retrieve shared content

## Data Flow

1. User sends message → API receives request
2. Generate embedding for user query
3. Search document_chunks for relevant context (top 20)
4. Search memory for conversation history (top 5)
5. Construct prompt with context + history
6. Stream response from Gemini
7. Save message and memory with embeddings
8. Return streaming response to client

## Security Considerations
- All API routes verify authentication
- File uploads scanned for malware
- Rate limiting prevents abuse
- Input sanitization on all endpoints
- Secrets stored in environment variables`,
        chunks: [
            "MiroCortex API Architecture - System Overview: Modern serverless architecture built on Next.js API routes with Supabase as the backend. Uses Edge Runtime for API routes.",
            "API Gateway Layer: Next.js API Routes with Edge Runtime, rate limiting at 100 requests/minute per user, authentication via Supabase JWT tokens, CORS configuration for frontend domains.",
            "AI Processing Layer - Embedding Service: Model Google Gemini gemini-embedding-001, 768 dimensions, batch size 20 chunks per request, Redis caching for frequent queries.",
            "AI Processing Layer - Generation Service: Google Gemini 2.0 Flash with 1M token context window, temperature 0.7 for creative and 0.3 for factual responses, streaming for better UX.",
            "Data Layer - Supabase PostgreSQL: Tables include documents, document_chunks, messages, memory, flashcards. Uses pgvector extension for similarity search with IVFFlat indexes.",
            "Vector Search Functions: match_document_chunks uses cosine similarity search on document chunks with 0.3 threshold. match_memory retrieves relevant conversation history with 0.5 threshold.",
            "API Endpoints: Chat API (/api/chat) for messages with RAG, Upload API (/api/upload) for files including PDF, DOCX, images, CSV. Flashcards API for study cards. Share API for generating shareable links.",
            "Data Flow: 1. User sends message 2. Generate query embedding 3. Search document_chunks (top 20) 4. Search memory (top 5) 5. Construct prompt with context 6. Stream response from Gemini 7. Save message and memory 8. Return streaming response.",
            "Security: All API routes verify authentication, file uploads scanned, rate limiting prevents abuse, input sanitization on all endpoints, secrets in environment variables."
        ]
    },
    {
        title: "Competitive Analysis Board",
        type: "miro-board",
        content: `# Competitive Analysis - AI Knowledge Management

## Market Overview

The AI-powered knowledge management market is growing rapidly with estimated $12B market size by 2027.

## Key Competitors

### Notion AI
**Strengths:**
- Strong existing user base (30M+ users)
- Integrated workspace with databases
- Clean, minimalist UI
- Good search functionality

**Weaknesses:**
- AI feels bolted-on, not native
- Limited file type support
- No real knowledge graph
- Expensive team plans

**Pricing:** $10/user/month for AI features

### Mem.ai
**Strengths:**
- Built from ground up for AI
- Automatic tagging and organization
- Smart search with natural language
- Good mobile experience

**Weaknesses:**
- Limited integrations
- No visual board support
- Small team, slower development
- Privacy concerns with cloud-only

**Pricing:** $15/month for premium

### Obsidian + AI Plugins
**Strengths:**
- Local-first privacy
- Highly customizable
- Strong community plugins
- Graph view of connections

**Weaknesses:**
- Steep learning curve
- Plugin quality varies
- No native collaboration
- DIY AI integration

**Pricing:** Free + $8/month for sync

### Reflect.app
**Strengths:**
- Clean, fast interface
- Good AI summarization
- Backlinks and graph view
- End-to-end encryption

**Weaknesses:**
- Limited import options
- No team features
- Smaller ecosystem
- Basic file support

**Pricing:** $10/month

## MiroCortex Differentiation

### Unique Value Propositions

1. **Miro Integration** - Only solution with native Miro board import
2. **Visual Knowledge Graph** - See how all your documents connect
3. **Study Mode** - Flashcards and spaced repetition built-in
4. **Comprehensive RAG** - Understands 10,000+ word documents
5. **Multi-Format Support** - PDF, DOCX, images, CSV, and Miro boards

### Competitive Advantages
- Deeper AI integration than Notion
- Better visual features than Mem.ai
- Easier than Obsidian
- More file types than Reflect

### Target Market
- Students and researchers
- Product teams using Miro
- Knowledge workers with document heavy workflows
- Teams needing collaborative AI

## Strategic Recommendations

1. Focus on Miro users as initial beachhead market
2. Build strong PDF/document processing as core feature
3. Invest in visual differentiation (graphs, boards)
4. Price competitively at $12/month
5. Offer generous free tier for adoption`,
        chunks: [
            "Competitive Analysis - AI Knowledge Management Market Overview: AI-powered knowledge management market growing rapidly with estimated $12B market size by 2027.",
            "Competitor: Notion AI - Strengths: Strong user base (30M+ users), integrated workspace, clean UI, good search. Weaknesses: AI feels bolted-on, limited file types, no real knowledge graph, expensive. Pricing: $10/user/month for AI features.",
            "Competitor: Mem.ai - Strengths: Built ground up for AI, automatic tagging, smart search, good mobile. Weaknesses: Limited integrations, no visual boards, small team, privacy concerns. Pricing: $15/month premium.",
            "Competitor: Obsidian + AI Plugins - Strengths: Local-first privacy, highly customizable, strong community, graph view. Weaknesses: Steep learning curve, plugin quality varies, no native collaboration, DIY AI. Pricing: Free + $8/month sync.",
            "Competitor: Reflect.app - Strengths: Clean fast interface, good AI summarization, backlinks, end-to-end encryption. Weaknesses: Limited imports, no team features, smaller ecosystem. Pricing: $10/month.",
            "MiroCortex Unique Value Propositions: 1. Native Miro board import (only solution), 2. Visual knowledge graph showing document connections, 3. Built-in study mode with flashcards and spaced repetition, 4. Comprehensive RAG handling 10,000+ word documents, 5. Multi-format support (PDF, DOCX, images, CSV, Miro boards).",
            "MiroCortex Competitive Advantages: Deeper AI integration than Notion, better visual features than Mem.ai, easier than Obsidian, more file types than Reflect. Target markets: students, researchers, product teams using Miro, knowledge workers.",
            "Strategic Recommendations: Focus on Miro users as beachhead market, build strong PDF/document processing, invest in visual differentiation, price at $12/month, offer generous free tier."
        ]
    }
];

const EMBEDDING_BATCH_SIZE = 20;

async function batchEmbed(chunks: string[]): Promise<number[][]> {
    const allEmbeddings: number[][] = [];
    
    for (let i = 0; i < chunks.length; i += EMBEDDING_BATCH_SIZE) {
        const batch = chunks.slice(i, i + EMBEDDING_BATCH_SIZE);
        const { embeddings } = await embedMany({
            model: google.textEmbeddingModel('gemini-embedding-001'),
            values: batch,
            providerOptions: {
                google: { outputDimensionality: 768 },
            },
        });
        allEmbeddings.push(...embeddings);
    }
    
    return allEmbeddings;
}

export async function POST(req: NextRequest) {
    try {
        if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
            return NextResponse.json({ error: "Gemini API key missing" }, { status: 500 });
        }

        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        );

        // Check if already seeded
        const { data: existingDocs, error: checkError } = await supabase
            .from('documents')
            .select('id')
            .eq('type', 'miro-board')
            .limit(1);

        if (existingDocs && existingDocs.length > 0) {
            return NextResponse.json({ 
                message: "Database already seeded with Miro sample boards",
                skipped: true 
            });
        }

        const results = [];

        for (const board of MIRO_SAMPLE_BOARDS) {
            // 1. Insert document
            const { data: docData, error: docError } = await supabase
                .from('documents')
                .insert({
                    title: board.title,
                    type: board.type,
                    content: board.content,
                    user_id: 'demo-user',
                    metadata: { source: 'seed', demo: true }
                })
                .select()
                .single();

            if (docError) {
                console.error(`Error inserting ${board.title}:`, docError);
                continue;
            }

            // 2. Generate embeddings for chunks
            const embeddings = await batchEmbed(board.chunks);

            // 3. Insert chunks with embeddings
            const chunksToInsert = board.chunks.map((chunk, idx) => ({
                document_id: docData.id,
                user_id: 'demo-user',
                content: chunk,
                chunk_index: idx,
                embedding: embeddings[idx]
            }));

            const { error: chunkError } = await supabase
                .from('document_chunks')
                .insert(chunksToInsert);

            if (chunkError) {
                console.error(`Error inserting chunks for ${board.title}:`, chunkError);
            }

            results.push({
                title: board.title,
                documentId: docData.id,
                chunks: board.chunks.length
            });
        }

        return NextResponse.json({
            message: "Successfully seeded Miro sample boards",
            boards: results,
            totalChunks: results.reduce((sum, r) => sum + r.chunks, 0)
        });

    } catch (error: any) {
        console.error('Seed error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function GET(req: NextRequest) {
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    );

    const { data: documents, error } = await supabase
        .from('documents')
        .select('id, title, type, created_at')
        .order('created_at', { ascending: false });

    if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const { data: chunks } = await supabase
        .from('document_chunks')
        .select('id', { count: 'exact' });

    return NextResponse.json({
        documents: documents || [],
        totalDocuments: documents?.length || 0,
        totalChunks: chunks?.length || 0
    });
}
