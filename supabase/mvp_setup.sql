-- MiroCortex MVP Database Setup (No RLS - Demo Mode)
-- Run this in Supabase SQL Editor: https://bxdfyswsdasxomnkpldf.supabase.co/project/sql

-- =============================================================================
-- 1. ENABLE PGVECTOR EXTENSION
-- =============================================================================
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

-- =============================================================================
-- 2. CREATE TABLES
-- =============================================================================

-- Conversations table - groups messages into chat sessions
CREATE TABLE IF NOT EXISTS conversations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'demo-user',
    title TEXT NOT NULL DEFAULT 'New Chat',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Documents table - stores uploaded files and Miro boards
CREATE TABLE IF NOT EXISTS documents (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'demo-user',
    title TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT 'document',
    content TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document chunks - vectorized pieces for RAG
CREATE TABLE IF NOT EXISTS document_chunks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL DEFAULT 'demo-user',
    content TEXT NOT NULL,
    chunk_index INT DEFAULT 0,
    embedding vector(768),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Messages - chat history
CREATE TABLE IF NOT EXISTS messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'demo-user',
    conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    content TEXT NOT NULL,
    attachment TEXT,
    attachment_type TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Memory - long-term conversation memory for RAG
CREATE TABLE IF NOT EXISTS memory (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'demo-user',
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    embedding vector(768),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Flashcards - generated from documents
CREATE TABLE IF NOT EXISTS flashcards (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id TEXT NOT NULL DEFAULT 'demo-user',
    document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    difficulty INT DEFAULT 2,
    last_reviewed TIMESTAMPTZ,
    review_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- 3. CREATE INDEXES FOR VECTOR SEARCH
-- =============================================================================

-- IVFFlat index for fast vector similarity search
CREATE INDEX IF NOT EXISTS document_chunks_embedding_idx 
ON document_chunks 
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

CREATE INDEX IF NOT EXISTS memory_embedding_idx 
ON memory 
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Regular indexes for filtering
CREATE INDEX IF NOT EXISTS document_chunks_user_id_idx ON document_chunks(user_id);
CREATE INDEX IF NOT EXISTS document_chunks_document_id_idx ON document_chunks(document_id);
CREATE INDEX IF NOT EXISTS messages_user_id_idx ON messages(user_id);
CREATE INDEX IF NOT EXISTS memory_user_id_idx ON memory(user_id);
CREATE INDEX IF NOT EXISTS documents_user_id_idx ON documents(user_id);

-- =============================================================================
-- 4. CREATE RPC FUNCTIONS FOR VECTOR SEARCH
-- =============================================================================

-- Match document chunks by embedding similarity
CREATE OR REPLACE FUNCTION match_document_chunks(
    query_embedding vector(768),
    match_threshold FLOAT DEFAULT 0.3,
    match_count INT DEFAULT 20
)
RETURNS TABLE (
    id UUID,
    document_id UUID,
    content TEXT,
    chunk_index INT,
    document_title TEXT,
    document_type TEXT,
    similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        dc.id,
        dc.document_id,
        dc.content,
        dc.chunk_index,
        d.title as document_title,
        d.type as document_type,
        1 - (dc.embedding <=> query_embedding) as similarity
    FROM document_chunks dc
    JOIN documents d ON d.id = dc.document_id
    WHERE 1 - (dc.embedding <=> query_embedding) > match_threshold
    ORDER BY dc.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- Match memory by embedding similarity
CREATE OR REPLACE FUNCTION match_memory(
    query_embedding vector(768),
    match_threshold FLOAT DEFAULT 0.5,
    match_count INT DEFAULT 5
)
RETURNS TABLE (
    id UUID,
    role TEXT,
    content TEXT,
    similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        m.id,
        m.role,
        m.content,
        1 - (m.embedding <=> query_embedding) as similarity
    FROM memory m
    WHERE 1 - (m.embedding <=> query_embedding) > match_threshold
    ORDER BY m.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- =============================================================================
-- 5. GRANT PERMISSIONS (No RLS - Public Access for MVP)
-- =============================================================================

-- Grant all permissions to anon and authenticated roles
GRANT ALL ON documents TO anon, authenticated;
GRANT ALL ON document_chunks TO anon, authenticated;
GRANT ALL ON messages TO anon, authenticated;
GRANT ALL ON memory TO anon, authenticated;
GRANT ALL ON flashcards TO anon, authenticated;

-- Grant execute on functions
GRANT EXECUTE ON FUNCTION match_document_chunks TO anon, authenticated;
GRANT EXECUTE ON FUNCTION match_memory TO anon, authenticated;

-- =============================================================================
-- 6. VERIFY SETUP
-- =============================================================================

-- Test that pgvector is working
SELECT '[OK] pgvector extension enabled' WHERE EXISTS (
    SELECT 1 FROM pg_extension WHERE extname = 'vector'
);

-- Count tables
SELECT 
    'Setup complete! Tables created: ' || 
    (SELECT COUNT(*) FROM information_schema.tables 
     WHERE table_schema = 'public' 
     AND table_name IN ('documents', 'document_chunks', 'messages', 'memory', 'flashcards'))::TEXT
    AS status;
