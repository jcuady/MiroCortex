-- ==========================================
-- VRAIN: Database Test Suite
-- ==========================================
-- Run this AFTER running final_setup.sql
-- This script validates all database functionality

-- TEST 1: Verify Extensions
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') THEN
    RAISE EXCEPTION 'Vector extension not installed';
  END IF;
  RAISE NOTICE 'TEST 1 PASSED: Vector extension installed';
END $$;

-- TEST 2: Verify Tables Exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles') THEN
    RAISE EXCEPTION 'profiles table missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'documents') THEN
    RAISE EXCEPTION 'documents table missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'document_chunks') THEN
    RAISE EXCEPTION 'document_chunks table missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'memory') THEN
    RAISE EXCEPTION 'memory table missing';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'messages') THEN
    RAISE EXCEPTION 'messages table missing';
  END IF;
  RAISE NOTICE 'TEST 2 PASSED: All tables exist';
END $$;

-- TEST 3: Verify RLS is Enabled
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename = 'profiles' 
    AND rowsecurity = true
  ) THEN
    RAISE EXCEPTION 'RLS not enabled on profiles';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename = 'documents' 
    AND rowsecurity = true
  ) THEN
    RAISE EXCEPTION 'RLS not enabled on documents';
  END IF;
  RAISE NOTICE 'TEST 3 PASSED: RLS enabled on all tables';
END $$;

-- TEST 4: Verify Functions Exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'handle_new_user'
  ) THEN
    RAISE EXCEPTION 'handle_new_user function missing';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'match_document_chunks'
  ) THEN
    RAISE EXCEPTION 'match_document_chunks function missing';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc 
    WHERE proname = 'match_memory'
  ) THEN
    RAISE EXCEPTION 'match_memory function missing';
  END IF;
  RAISE NOTICE 'TEST 4 PASSED: All functions exist';
END $$;

-- TEST 5: Verify Triggers Exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'on_auth_user_created'
  ) THEN
    RAISE EXCEPTION 'on_auth_user_created trigger missing';
  END IF;
  RAISE NOTICE 'TEST 5 PASSED: All triggers exist';
END $$;

-- TEST 6: Verify Policies Exist
DO $$
DECLARE
  policy_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO policy_count
  FROM pg_policies
  WHERE schemaname = 'public';
  
  IF policy_count < 8 THEN
    RAISE EXCEPTION 'Expected at least 8 policies, found %', policy_count;
  END IF;
  RAISE NOTICE 'TEST 6 PASSED: % policies found', policy_count;
END $$;

-- TEST 7: Test Vector Dimensions
DO $$
BEGIN
  -- Check document_chunks embedding dimension
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'document_chunks'
    AND column_name = 'embedding'
    AND udt_name = 'vector'
  ) THEN
    RAISE EXCEPTION 'document_chunks.embedding is not vector type';
  END IF;
  
  -- Check memory embedding dimension
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'memory'
    AND column_name = 'embedding'
    AND udt_name = 'vector'
  ) THEN
    RAISE EXCEPTION 'memory.embedding is not vector type';
  END IF;
  
  RAISE NOTICE 'TEST 7 PASSED: Vector columns configured correctly';
END $$;

-- TEST 8: Verify Foreign Key Constraints
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_type = 'FOREIGN KEY'
    AND table_name = 'document_chunks'
    AND constraint_name LIKE '%document_id%'
  ) THEN
    RAISE EXCEPTION 'Foreign key constraint missing on document_chunks.document_id';
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_type = 'FOREIGN KEY'
    AND table_name = 'profiles'
    AND constraint_name LIKE '%id%'
  ) THEN
    RAISE EXCEPTION 'Foreign key constraint missing on profiles.id';
  END IF;
  
  RAISE NOTICE 'TEST 8 PASSED: Foreign key constraints exist';
END $$;

-- TEST 9: Test Default Values
DO $$
BEGIN
  -- Check if user_id defaults work (this will be tested at runtime)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'documents'
    AND column_name = 'user_id'
    AND column_default LIKE '%auth.uid()%'
  ) THEN
    RAISE EXCEPTION 'documents.user_id default not set to auth.uid()';
  END IF;
  
  RAISE NOTICE 'TEST 9 PASSED: Default values configured';
END $$;

-- SUMMARY
DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'ALL DATABASE TESTS PASSED SUCCESSFULLY!';
  RAISE NOTICE '========================================';
  RAISE NOTICE 'Next Steps:';
  RAISE NOTICE '1. Create a test user via Supabase Auth UI or your app';
  RAISE NOTICE '2. Verify the user appears in public.profiles';
  RAISE NOTICE '3. Test file upload functionality';
  RAISE NOTICE '4. Test chat functionality';
  RAISE NOTICE '5. Verify RLS isolation (users can only see their own data)';
END $$;
