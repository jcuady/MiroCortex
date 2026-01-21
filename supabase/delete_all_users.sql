-- Script to delete all users and their data for testing
-- WARNING: This will delete ALL user data. Use with caution!

-- Step 1: Delete all user-related data (in correct order due to foreign keys)
DELETE FROM public.messages;
DELETE FROM public.memory;
DELETE FROM public.document_chunks;
DELETE FROM public.documents;
DELETE FROM public.profiles;

-- Step 2: Delete all auth users (this will cascade to related tables)
-- Note: You need to run this in the Supabase SQL Editor with proper permissions
DELETE FROM auth.users;

-- Step 3: Reset sequences (optional, to start IDs from 1 again)
-- ALTER SEQUENCE IF EXISTS public.messages_id_seq RESTART WITH 1;
-- ALTER SEQUENCE IF EXISTS public.memory_id_seq RESTART WITH 1;
-- ALTER SEQUENCE IF EXISTS public.document_chunks_id_seq RESTART WITH 1;
-- ALTER SEQUENCE IF EXISTS public.documents_id_seq RESTART WITH 1;

-- Verify deletion
SELECT 'Users deleted' as status, COUNT(*) as remaining_users FROM auth.users;
SELECT 'Profiles deleted' as status, COUNT(*) as remaining_profiles FROM public.profiles;
SELECT 'Documents deleted' as status, COUNT(*) as remaining_documents FROM public.documents;
SELECT 'Messages deleted' as status, COUNT(*) as remaining_messages FROM public.messages;
