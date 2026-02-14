import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Miro color palette
export const MIRO_COLORS = {
    yellow: '#ffd02f',
    blue: '#4262ff',
    red: '#f24726',
    green: '#8fd14f',
    violet: '#da0063',
    cyan: '#12cdd4',
    orange: '#fac710',
    pink: '#f5d128',
    dark: '#050038',
    lightBlue: '#a6ccf5',
} as const;

export type MiroItemType = 'board' | 'diagram' | 'mindmap' | 'flowchart' | 'sticky_pack' | 'wireframe';

export interface MiroItem {
    id: string;
    name: string;
    type: MiroItemType;
    thumbnail: string;
    itemCount: number;
    lastModified: string;
    color: string;
    imported: boolean;
    importedAt?: string;
    description?: string;
}

// Mock Miro boards/items that can be imported
export const MOCK_MIRO_ITEMS: MiroItem[] = [
    {
        id: 'miro-1',
        name: 'Product Roadmap 2026',
        type: 'board',
        thumbnail: '📋',
        itemCount: 47,
        lastModified: '2026-02-13T10:30:00Z',
        color: MIRO_COLORS.yellow,
        imported: false,
        description: 'Q1-Q4 product planning with milestones and dependencies'
    },
    {
        id: 'miro-2',
        name: 'System Architecture',
        type: 'diagram',
        thumbnail: '🔷',
        itemCount: 23,
        lastModified: '2026-02-12T15:45:00Z',
        color: MIRO_COLORS.blue,
        imported: false,
        description: 'Microservices architecture with AWS infrastructure'
    },
    {
        id: 'miro-3',
        name: 'User Journey Map',
        type: 'flowchart',
        thumbnail: '🔀',
        itemCount: 31,
        lastModified: '2026-02-10T09:15:00Z',
        color: MIRO_COLORS.green,
        imported: false,
        description: 'End-to-end user experience from signup to conversion'
    },
    {
        id: 'miro-4',
        name: 'AI Research Brainstorm',
        type: 'mindmap',
        thumbnail: '🧠',
        itemCount: 56,
        lastModified: '2026-02-11T14:20:00Z',
        color: MIRO_COLORS.violet,
        imported: false,
        description: 'LLM capabilities, RAG patterns, and embedding strategies'
    },
    {
        id: 'miro-5',
        name: 'Sprint Retro Notes',
        type: 'sticky_pack',
        thumbnail: '📝',
        itemCount: 128,
        lastModified: '2026-02-09T16:00:00Z',
        color: MIRO_COLORS.orange,
        imported: false,
        description: 'Team feedback stickies from Sprint 23 retrospective'
    },
    {
        id: 'miro-6',
        name: 'Mobile App Wireframes',
        type: 'wireframe',
        thumbnail: '📱',
        itemCount: 18,
        lastModified: '2026-02-08T11:30:00Z',
        color: MIRO_COLORS.cyan,
        imported: false,
        description: 'iOS and Android wireframes for v2.0 release'
    },
    {
        id: 'miro-7',
        name: 'Competitive Analysis',
        type: 'board',
        thumbnail: '📊',
        itemCount: 34,
        lastModified: '2026-02-07T13:45:00Z',
        color: MIRO_COLORS.red,
        imported: false,
        description: 'Feature comparison matrix with top 5 competitors'
    },
    {
        id: 'miro-8',
        name: 'Database Schema Design',
        type: 'diagram',
        thumbnail: '🗄️',
        itemCount: 42,
        lastModified: '2026-02-06T10:00:00Z',
        color: MIRO_COLORS.lightBlue,
        imported: false,
        description: 'Entity relationships and table structures for v3'
    },
];

interface MiroState {
    availableItems: MiroItem[];
    importedItems: MiroItem[];
    isConnected: boolean;
    isImporting: boolean;
    importProgress: number;
    
    // Actions
    connectMiro: () => void;
    disconnectMiro: () => void;
    importItem: (itemId: string) => Promise<void>;
    removeImportedItem: (itemId: string) => void;
    getItemsByType: (type: MiroItemType) => MiroItem[];
}

export const useMiroStore = create<MiroState>()(
    persist(
        (set, get) => ({
            availableItems: MOCK_MIRO_ITEMS,
            importedItems: [],
            isConnected: false,
            isImporting: false,
            importProgress: 0,

            connectMiro: () => {
                set({ isConnected: true });
            },

            disconnectMiro: () => {
                set({ isConnected: false });
            },

            importItem: async (itemId: string) => {
                const item = get().availableItems.find(i => i.id === itemId);
                if (!item || item.imported) return;

                set({ isImporting: true, importProgress: 0 });

                // Simulate import progress
                for (let i = 0; i <= 100; i += 10) {
                    await new Promise(resolve => setTimeout(resolve, 150));
                    set({ importProgress: i });
                }

                const importedItem: MiroItem = {
                    ...item,
                    imported: true,
                    importedAt: new Date().toISOString(),
                };

                set(state => ({
                    availableItems: state.availableItems.map(i => 
                        i.id === itemId ? { ...i, imported: true } : i
                    ),
                    importedItems: [importedItem, ...state.importedItems],
                    isImporting: false,
                    importProgress: 0,
                }));
            },

            removeImportedItem: (itemId: string) => {
                set(state => ({
                    availableItems: state.availableItems.map(i => 
                        i.id === itemId ? { ...i, imported: false } : i
                    ),
                    importedItems: state.importedItems.filter(i => i.id !== itemId),
                }));
            },

            getItemsByType: (type: MiroItemType) => {
                return get().importedItems.filter(i => i.type === type);
            },
        }),
        { name: 'mirocortex-miro' }
    )
);

// Mock RAG responses for each Miro item - simulates what the AI would extract and analyze
export const MIRO_RAG_RESPONSES: Record<string, { analysis: string; keyInsights: string[]; relatedTopics: string[] }> = {
    'miro-1': {
        analysis: `## 📋 Product Roadmap 2026 — RAG Analysis

I've analyzed your **Product Roadmap 2026** board from Miro containing 47 items.

### Key Milestones Identified

**Q1 2026 (Jan-Mar)**
- 🚀 **v2.5 Release**: Core platform stability improvements
- 📊 Analytics dashboard overhaul
- 🔐 SOC 2 compliance certification

**Q2 2026 (Apr-Jun)**
- 🤖 **AI Integration Phase 1**: GPT-powered features
- 📱 Mobile app redesign launch
- 🌍 EU expansion preparation

**Q3 2026 (Jul-Sep)**
- ⚡ **Performance optimization sprint**
- 🔗 Third-party integrations (Slack, Notion, Linear)
- 👥 Team collaboration features

**Q4 2026 (Oct-Dec)**
- 🎯 **v3.0 Major Release**
- 🌐 Multi-language support
- 📈 Enterprise tier launch

### Dependencies & Risks
- AI integration blocked by data pipeline completion
- Mobile redesign depends on design system v2
- EU expansion requires GDPR audit completion`,
        keyInsights: ['4 major releases planned', 'AI integration is highest priority', 'Q4 v3.0 is the flagship release', 'Team growth needed for Q3'],
        relatedTopics: ['Product Strategy', 'Release Planning', 'AI Roadmap', 'Mobile Development']
    },
    'miro-2': {
        analysis: `## 🔷 System Architecture — RAG Analysis

I've analyzed your **System Architecture** diagram from Miro containing 23 components.

### Architecture Overview

**Frontend Layer**
- Next.js 14 application with React 18
- CDN distribution via CloudFront
- Real-time updates via WebSocket

**API Gateway**
- AWS API Gateway with rate limiting
- JWT authentication via Cognito
- GraphQL and REST endpoints

**Microservices**
| Service | Technology | Purpose |
|---------|------------|---------|
| User Service | Node.js | Auth & profiles |
| Content Service | Python | Document processing |
| AI Service | Python | ML inference |
| Notification | Go | Real-time alerts |

**Data Layer**
- PostgreSQL (primary database)
- Redis (caching & sessions)
- S3 (file storage)
- Pinecone (vector embeddings)

### Scaling Considerations
- Horizontal scaling via Kubernetes
- Auto-scaling groups for AI inference
- Read replicas for database`,
        keyInsights: ['Microservices architecture with 4 core services', 'Vector database for AI features', 'Kubernetes orchestration', 'Multi-region deployment ready'],
        relatedTopics: ['AWS Infrastructure', 'Microservices', 'Database Design', 'DevOps']
    },
    'miro-3': {
        analysis: `## 🔀 User Journey Map — RAG Analysis

I've analyzed your **User Journey Map** flowchart from Miro containing 31 touchpoints.

### Journey Stages

**1. Awareness (Top of Funnel)**
- Social media discovery (40%)
- Search engine (35%)
- Referral (25%)
- Average time: 2-3 interactions

**2. Consideration**
- Landing page visit → Feature exploration
- Pricing page (67% visit rate)
- Blog/case studies (45% engagement)
- Pain point: Unclear pricing tiers

**3. Conversion**
- Sign-up flow (3 steps)
- Email verification
- Onboarding wizard
- **Drop-off rate: 23% at payment**

**4. Retention**
- First value moment: < 5 minutes
- Weekly active triggers
- NPS survey at Day 30

### Key Friction Points
⚠️ Payment step has highest abandonment
⚠️ Onboarding too lengthy (8 steps)
⚠️ Feature discovery is passive

### Recommendations
1. Simplify payment to 2 steps
2. Add skip option in onboarding
3. Implement contextual feature tips`,
        keyInsights: ['23% drop-off at payment', '8-step onboarding is too long', 'First value moment under 5 min', 'Referrals are high-quality leads'],
        relatedTopics: ['User Experience', 'Conversion Optimization', 'Onboarding', 'Customer Journey']
    },
    'miro-4': {
        analysis: `## 🧠 AI Research Brainstorm — RAG Analysis

I've analyzed your **AI Research Brainstorm** mind map from Miro containing 56 concepts.

### Core Research Areas

**1. Large Language Models**
- GPT-4 vs Claude comparison
- Fine-tuning strategies
- Context window optimization
- Token cost reduction techniques

**2. RAG (Retrieval-Augmented Generation)**
- Chunking strategies (semantic vs fixed)
- Embedding models comparison:
  - OpenAI text-embedding-3
  - Cohere embed-v3
  - BGE-large
- Vector database selection
- Hybrid search (dense + sparse)

**3. Embedding Strategies**
- Document preprocessing pipelines
- Metadata enrichment
- Cross-lingual embeddings
- Dimension reduction (PCA, UMAP)

**4. Production Considerations**
- Latency optimization
- Caching strategies
- A/B testing frameworks
- Evaluation metrics (RAGAS)

### Key Decisions Noted
✅ Chose Pinecone for vector DB
✅ Semantic chunking with 512 tokens
⏳ Pending: Fine-tuning vs prompting
⏳ Pending: Multi-modal support`,
        keyInsights: ['RAG is primary focus', 'Pinecone selected as vector DB', 'Semantic chunking at 512 tokens', 'Need to decide on fine-tuning approach'],
        relatedTopics: ['Machine Learning', 'NLP', 'Vector Databases', 'LLM Engineering']
    },
    'miro-5': {
        analysis: `## 📝 Sprint Retro Notes — RAG Analysis

I've analyzed your **Sprint Retro Notes** from Miro containing 128 sticky notes.

### Sprint 23 Summary

**What Went Well** (42 stickies)
- 🎉 Shipped AI chat feature on time
- 🤝 Cross-team collaboration improved
- 📚 Documentation quality increased
- ⚡ CI/CD pipeline 40% faster

**What Could Be Improved** (51 stickies)
- 📋 Sprint scope too ambitious
- 🐛 Bug backlog growing
- 💬 Async communication gaps
- 📊 Metrics dashboard incomplete

**Action Items** (35 stickies)
| Action | Owner | Priority |
|--------|-------|----------|
| Reduce sprint scope by 20% | PM | High |
| Bug bash day every Friday | Eng Lead | High |
| Implement async standups | Scrum Master | Medium |
| Complete metrics dashboard | Analytics | Medium |

### Sentiment Analysis
- Positive: 33%
- Neutral: 45%
- Needs attention: 22%

### Recurring Themes
🔄 Scope creep mentioned 8 times
🔄 Testing coverage mentioned 6 times
🔄 Documentation mentioned 5 times`,
        keyInsights: ['Sprint scope too ambitious', '40% CI/CD improvement', 'Bug backlog is growing concern', 'Team collaboration improved'],
        relatedTopics: ['Agile', 'Sprint Planning', 'Team Health', 'Process Improvement']
    },
    'miro-6': {
        analysis: `## 📱 Mobile App Wireframes — RAG Analysis

I've analyzed your **Mobile App Wireframes** from Miro containing 18 screens.

### Screen Inventory

**Authentication Flow (3 screens)**
- Splash screen with logo animation
- Login (email + social auth)
- Sign-up (progressive disclosure)

**Core Features (10 screens)**
- Home dashboard (cards layout)
- Document list (grid/list toggle)
- Document viewer (pinch-to-zoom)
- Chat interface (bottom sheet input)
- Search (voice + text)
- Profile settings
- Notifications center
- Offline mode indicator

**Secondary Features (5 screens)**
- Flashcard study mode
- Notes editor
- Task manager
- Study timer
- Share sheet

### Design Patterns Used
- Bottom navigation (5 tabs)
- Pull-to-refresh
- Swipe gestures
- Haptic feedback markers
- Dark mode variants included

### Platform Considerations
📱 **iOS**: SF Symbols, standard nav
📱 **Android**: Material 3, FAB patterns
🔄 **Shared**: 90% component reuse target`,
        keyInsights: ['18 screens total', 'Both iOS and Android variants', '90% component reuse target', 'Dark mode included'],
        relatedTopics: ['Mobile UX', 'Wireframing', 'iOS Design', 'Android Design']
    },
    'miro-7': {
        analysis: `## 📊 Competitive Analysis — RAG Analysis

I've analyzed your **Competitive Analysis** board from Miro containing 34 comparison points.

### Competitor Landscape

| Feature | Us | Notion | Obsidian | Roam |
|---------|-----|--------|----------|------|
| AI Chat | ✅ | ✅ | ❌ | ❌ |
| RAG | ✅ | ⚠️ | ❌ | ❌ |
| Flashcards | ✅ | ❌ | ⚠️ | ❌ |
| Offline | ⚠️ | ✅ | ✅ | ❌ |
| Mobile | ✅ | ✅ | ✅ | ⚠️ |
| Pricing | $$ | $$$ | $ | $$ |

### Competitive Advantages
1. **AI-first approach** — Native RAG integration
2. **Study features** — Flashcards + spaced repetition
3. **Miro integration** — Unique differentiator
4. **Privacy** — Local-first option

### Gaps to Address
⚠️ Offline mode needs improvement
⚠️ Collaboration features behind Notion
⚠️ Plugin ecosystem non-existent

### Market Positioning
- Target: Knowledge workers + students
- Price point: Mid-market ($12-20/mo)
- Key differentiator: AI + visual thinking`,
        keyInsights: ['AI-first is key differentiator', 'Offline mode needs work', 'Miro integration is unique', 'Target mid-market pricing'],
        relatedTopics: ['Market Research', 'Product Strategy', 'Competitive Intelligence', 'Positioning']
    },
    'miro-8': {
        analysis: `## 🗄️ Database Schema Design — RAG Analysis

I've analyzed your **Database Schema Design** diagram from Miro containing 42 entities.

### Core Tables

**Users & Auth**
\`\`\`sql
users (id, email, password_hash, created_at)
profiles (user_id, first_name, last_name, avatar_url)
sessions (id, user_id, token, expires_at)
\`\`\`

**Documents & Content**
\`\`\`sql
documents (id, user_id, title, type, created_at)
document_chunks (id, document_id, content, embedding, chunk_index)
\`\`\`

**AI & Memory**
\`\`\`sql
conversations (id, user_id, title, created_at)
messages (id, conversation_id, role, content, created_at)
memory (id, user_id, content, embedding, metadata)
\`\`\`

**Study Features**
\`\`\`sql
flashcard_decks (id, user_id, name, created_at)
flashcards (id, deck_id, question, answer, difficulty)
study_sessions (id, user_id, subject, duration, completed_at)
\`\`\`

### Key Relationships
- User → Documents (1:many)
- Document → Chunks (1:many)
- Conversation → Messages (1:many)
- Deck → Flashcards (1:many)

### Indexes Required
- \`document_chunks.embedding\` (vector index)
- \`memory.embedding\` (vector index)
- \`messages.conversation_id\` (btree)
- \`documents.user_id\` (btree)`,
        keyInsights: ['42 entities total', 'Vector indexes for RAG', 'Proper normalization', 'Study features integrated'],
        relatedTopics: ['Database Design', 'PostgreSQL', 'Data Modeling', 'Vector Databases']
    },
};