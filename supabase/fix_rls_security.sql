-- ╔══════════════════════════════════════════════════════════════════════════════╗
-- ║                    VrainAI Security Migration                                ║
-- ║            Adds user_id columns and proper RLS policies                      ║
-- ╚══════════════════════════════════════════════════════════════════════════════╝
--
-- IMPORTANT: Run this in your Supabase SQL Editor
-- This will ensure each user can only see their own data
--

-- ============================================================================
-- STEP 1: Add user_id columns to tables that are missing them
-- ============================================================================

-- Check if user_id column exists and add it if missing
DO $$
BEGIN
    -- Documents table
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'documents' AND column_name = 'user_id') THEN
        ALTER TABLE documents ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
    
    -- Document chunks table
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'document_chunks' AND column_name = 'user_id') THEN
        ALTER TABLE document_chunks ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
    
    -- Memory table
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'memory' AND column_name = 'user_id') THEN
        ALTER TABLE memory ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
    
    -- Messages table
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'messages' AND column_name = 'user_id') THEN
        ALTER TABLE messages ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
    END IF;
END $$;

-- ============================================================================
-- STEP 2: Create indexes for faster user-based queries
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_documents_user_id ON documents(user_id);
CREATE INDEX IF NOT EXISTS idx_document_chunks_user_id ON document_chunks(user_id);
CREATE INDEX IF NOT EXISTS idx_memory_user_id ON memory(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id);

-- ============================================================================
-- STEP 3: Drop old insecure policies
-- ============================================================================

DROP POLICY IF EXISTS "Public access documents" ON documents;
DROP POLICY IF EXISTS "Public access chunks" ON document_chunks;
DROP POLICY IF EXISTS "Public access memory" ON memory;
DROP POLICY IF EXISTS "Public access messages" ON messages;

-- Also drop any existing user policies to avoid conflicts
DROP POLICY IF EXISTS "Users can view own documents" ON documents;
DROP POLICY IF EXISTS "Users can insert own documents" ON documents;
DROP POLICY IF EXISTS "Users can update own documents" ON documents;
DROP POLICY IF EXISTS "Users can delete own documents" ON documents;

DROP POLICY IF EXISTS "Users can view own chunks" ON document_chunks;
DROP POLICY IF EXISTS "Users can insert own chunks" ON document_chunks;
DROP POLICY IF EXISTS "Users can update own chunks" ON document_chunks;
DROP POLICY IF EXISTS "Users can delete own chunks" ON document_chunks;

DROP POLICY IF EXISTS "Users can view own memory" ON memory;
DROP POLICY IF EXISTS "Users can insert own memory" ON memory;
DROP POLICY IF EXISTS "Users can update own memory" ON memory;
DROP POLICY IF EXISTS "Users can delete own memory" ON memory;

DROP POLICY IF EXISTS "Users can view own messages" ON messages;
DROP POLICY IF EXISTS "Users can insert own messages" ON messages;
DROP POLICY IF EXISTS "Users can update own messages" ON messages;
DROP POLICY IF EXISTS "Users can delete own messages" ON messages;

-- ============================================================================
-- STEP 4: Create secure RLS policies (users can only access their own data)
-- ============================================================================

-- Documents: Users can only see/modify their own documents
CREATE POLICY "Users can view own documents" ON documents
    FOR SELECT USING (auth.uid() = user_id);
    
CREATE POLICY "Users can insert own documents" ON documents
    FOR INSERT WITH CHECK (auth.uid() = user_id);
    
CREATE POLICY "Users can update own documents" ON documents
    FOR UPDATE USING (auth.uid() = user_id);
    
CREATE POLICY "Users can delete own documents" ON documents
    FOR DELETE USING (auth.uid() = user_id);

-- Document Chunks: Users can only see/modify their own chunks
CREATE POLICY "Users can view own chunks" ON document_chunks
    FOR SELECT USING (auth.uid() = user_id);
    
CREATE POLICY "Users can insert own chunks" ON document_chunks
    FOR INSERT WITH CHECK (auth.uid() = user_id);
    
CREATE POLICY "Users can update own chunks" ON document_chunks
    FOR UPDATE USING (auth.uid() = user_id);
    
CREATE POLICY "Users can delete own chunks" ON document_chunks
    FOR DELETE USING (auth.uid() = user_id);

-- Memory: Users can only see/modify their own memory
CREATE POLICY "Users can view own memory" ON memory
    FOR SELECT USING (auth.uid() = user_id);
    
CREATE POLICY "Users can insert own memory" ON memory
    FOR INSERT WITH CHECK (auth.uid() = user_id);
    
CREATE POLICY "Users can update own memory" ON memory
    FOR UPDATE USING (auth.uid() = user_id);
    
CREATE POLICY "Users can delete own memory" ON memory
    FOR DELETE USING (auth.uid() = user_id);

-- Messages: Users can only see/modify their own messages
CREATE POLICY "Users can view own messages" ON messages
    FOR SELECT USING (auth.uid() = user_id);
    
CREATE POLICY "Users can insert own messages" ON messages
    FOR INSERT WITH CHECK (auth.uid() = user_id);
    
CREATE POLICY "Users can update own messages" ON messages
    FOR UPDATE USING (auth.uid() = user_id);
    
CREATE POLICY "Users can delete own messages" ON messages
    FOR DELETE USING (auth.uid() = user_id);

-- ============================================================================
-- STEP 5: Update vector search functions to filter by user
-- ============================================================================

-- Updated match_document_chunks with user filtering
CREATE OR REPLACE FUNCTION match_document_chunks (
  query_embedding vector(768),
  match_threshold float,
  match_count int,
  filter jsonb default '{}'
)
RETURNS TABLE (
  id uuid,
  document_id uuid,
  content text,
  similarity float,
  document_title text
)
LANGUAGE plpgsql
SECURITY DEFINER  -- Runs with definer privileges but still respects RLS
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    dc.id,
    dc.document_id,
    dc.content,
    1 - (dc.embedding <=> query_embedding) AS similarity,
    d.title AS document_title
  FROM document_chunks dc
  JOIN documents d ON d.id = dc.document_id
  WHERE 1 - (dc.embedding <=> query_embedding) > match_threshold
    AND dc.metadata @> filter
    AND dc.user_id = auth.uid()  -- SECURITY: Only return user's own chunks
  ORDER BY dc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Updated match_memory with user filtering
CREATE OR REPLACE FUNCTION match_memory (
  query_embedding vector(768),
  match_threshold float,
  match_count int
)
RETURNS TABLE (
  id uuid,
  role text,
  content text,
  similarity float,
  created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT
    m.id,
    m.role,
    m.content,
    1 - (m.embedding <=> query_embedding) AS similarity,
    m.created_at
  FROM memory m
  WHERE 1 - (m.embedding <=> query_embedding) > match_threshold
    AND m.user_id = auth.uid()  -- SECURITY: Only return user's own memory
  ORDER BY m.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- ============================================================================
-- STEP 6: Grant necessary permissions
-- ============================================================================

-- Ensure authenticated users can execute the functions
GRANT EXECUTE ON FUNCTION match_document_chunks TO authenticated;
GRANT EXECUTE ON FUNCTION match_memory TO authenticated;
GRANT EXECUTE ON FUNCTION match_document_chunks TO anon;
GRANT EXECUTE ON FUNCTION match_memory TO anon;

-- ============================================================================
-- VERIFICATION: Check the policies were created
-- ============================================================================

-- Run this query to verify RLS is properly configured:
-- SELECT tablename, policyname, permissive, roles, cmd, qual 
-- FROM pg_policies 
-- WHERE tablename IN ('documents', 'document_chunks', 'memory', 'messages');

-- ============================================================================
-- DONE! Each user's data is now isolated.
-- ============================================================================
