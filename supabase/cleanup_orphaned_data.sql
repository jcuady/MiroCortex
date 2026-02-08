-- ╔══════════════════════════════════════════════════════════════════════════════╗
-- ║                  VrainAI Data Cleanup Script                                 ║
-- ║         Clean up orphaned data with NULL user_id                             ║
-- ╚══════════════════════════════════════════════════════════════════════════════╝
--
-- IMPORTANT: Run this in your Supabase SQL Editor AFTER running fix_rls_security.sql
-- This will delete all data that doesn't belong to a specific user
--

-- ============================================================================
-- STEP 1: Check for orphaned data (preview before deletion)
-- ============================================================================

-- Preview: Documents without user_id
SELECT 'documents' as table_name, COUNT(*) as orphan_count 
FROM documents WHERE user_id IS NULL;

-- Preview: Document chunks without user_id
SELECT 'document_chunks' as table_name, COUNT(*) as orphan_count 
FROM document_chunks WHERE user_id IS NULL;

-- Preview: Memory without user_id
SELECT 'memory' as table_name, COUNT(*) as orphan_count 
FROM memory WHERE user_id IS NULL;

-- Preview: Messages without user_id
SELECT 'messages' as table_name, COUNT(*) as orphan_count 
FROM messages WHERE user_id IS NULL;

-- ============================================================================
-- STEP 2: Delete orphaned data (records with NULL user_id)
-- ============================================================================

-- Delete orphaned document chunks first (due to FK to documents)
DELETE FROM document_chunks WHERE user_id IS NULL;

-- Delete orphaned documents
DELETE FROM documents WHERE user_id IS NULL;

-- Delete orphaned memory
DELETE FROM memory WHERE user_id IS NULL;

-- Delete orphaned messages
DELETE FROM messages WHERE user_id IS NULL;

-- ============================================================================
-- STEP 3: Verify cleanup
-- ============================================================================

SELECT 'documents' as table_name, COUNT(*) as remaining 
FROM documents WHERE user_id IS NULL
UNION ALL
SELECT 'document_chunks', COUNT(*) FROM document_chunks WHERE user_id IS NULL
UNION ALL
SELECT 'memory', COUNT(*) FROM memory WHERE user_id IS NULL
UNION ALL
SELECT 'messages', COUNT(*) FROM messages WHERE user_id IS NULL;

-- ============================================================================
-- STEP 4: Update RLS policies to explicitly reject NULL user_id records
-- ============================================================================

-- Make sure RLS also blocks NULL user_id records (extra safety)
-- These policies already exist from fix_rls_security.sql, but let's make them stricter

-- Drop and recreate with explicit NULL check
DROP POLICY IF EXISTS "Users can view own documents" ON documents;
DROP POLICY IF EXISTS "Users can insert own documents" ON documents;
DROP POLICY IF EXISTS "Users can view own chunks" ON document_chunks;
DROP POLICY IF EXISTS "Users can insert own chunks" ON document_chunks;
DROP POLICY IF EXISTS "Users can view own memory" ON memory;
DROP POLICY IF EXISTS "Users can insert own memory" ON memory;
DROP POLICY IF EXISTS "Users can view own messages" ON messages;
DROP POLICY IF EXISTS "Users can insert own messages" ON messages;

-- Recreate with explicit user_id IS NOT NULL check
CREATE POLICY "Users can view own documents" ON documents
    FOR SELECT USING (user_id IS NOT NULL AND auth.uid() = user_id);
    
CREATE POLICY "Users can insert own documents" ON documents
    FOR INSERT WITH CHECK (user_id IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "Users can view own chunks" ON document_chunks
    FOR SELECT USING (user_id IS NOT NULL AND auth.uid() = user_id);
    
CREATE POLICY "Users can insert own chunks" ON document_chunks
    FOR INSERT WITH CHECK (user_id IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "Users can view own memory" ON memory
    FOR SELECT USING (user_id IS NOT NULL AND auth.uid() = user_id);
    
CREATE POLICY "Users can insert own memory" ON memory
    FOR INSERT WITH CHECK (user_id IS NOT NULL AND auth.uid() = user_id);

CREATE POLICY "Users can view own messages" ON messages
    FOR SELECT USING (user_id IS NOT NULL AND auth.uid() = user_id);
    
CREATE POLICY "Users can insert own messages" ON messages
    FOR INSERT WITH CHECK (user_id IS NOT NULL AND auth.uid() = user_id);

-- ============================================================================
-- DONE! All orphaned data has been removed.
-- New users will only see their own data.
-- ============================================================================

SELECT '✅ Cleanup complete! Database is now properly isolated.' as status;
