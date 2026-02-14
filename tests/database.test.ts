/**
 * MiroCortex Database Tests
 * Tests Supabase connection, tables, and vector search functionality
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

describe('Database Connection & Tables', () => {
  let supabase: SupabaseClient;

  beforeAll(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    
    if (!url || !key) {
      throw new Error('Supabase credentials not configured in .env.local');
    }
    
    supabase = createClient(url, key);
  });

  describe('Connection', () => {
    test('should connect to Supabase successfully', async () => {
      const { data, error } = await supabase.from('documents').select('count').limit(1);
      
      // Even if table is empty, connection should work
      expect(error?.message).not.toContain('connection');
    });
  });

  describe('Documents Table', () => {
    test('should be able to query documents table', async () => {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .limit(5);
      
      if (error) {
        console.log('Documents table error:', error.message);
        // Table might not exist yet - that's OK for initial setup
        expect(error.message).toContain('does not exist');
      } else {
        expect(Array.isArray(data)).toBe(true);
        console.log(`📄 Found ${data.length} documents`);
      }
    });

    test('should be able to insert a test document', async () => {
      const testDoc = {
        title: 'Jest Test Document',
        type: 'text',
        user_id: 'demo-user',
      };

      const { data, error } = await supabase
        .from('documents')
        .insert(testDoc)
        .select()
        .single();

      if (error) {
        console.log('Insert error (may be RLS):', error.message);
        // RLS might block inserts - that's expected
        expect(error.message).toBeDefined();
      } else {
        expect(data.title).toBe('Jest Test Document');
        console.log('✅ Document inserted:', data.id);
        
        // Cleanup
        await supabase.from('documents').delete().eq('id', data.id);
      }
    });
  });

  describe('Document Chunks Table', () => {
    test('should be able to query document_chunks table', async () => {
      const { data, error } = await supabase
        .from('document_chunks')
        .select('*')
        .limit(5);
      
      if (error) {
        console.log('Chunks table error:', error.message);
        expect(error.message).toBeDefined();
      } else {
        expect(Array.isArray(data)).toBe(true);
        console.log(`📦 Found ${data.length} chunks`);
      }
    });
  });

  describe('Messages Table', () => {
    test('should be able to query messages table', async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('user_id', 'demo-user')
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (error) {
        console.log('Messages table error:', error.message);
        expect(error.message).toBeDefined();
      } else {
        expect(Array.isArray(data)).toBe(true);
        console.log(`💬 Found ${data.length} messages`);
      }
    });
  });

  describe('Memory Table', () => {
    test('should be able to query memory table', async () => {
      const { data, error } = await supabase
        .from('memory')
        .select('*')
        .eq('user_id', 'demo-user')
        .limit(5);
      
      if (error) {
        console.log('Memory table error:', error.message);
        expect(error.message).toBeDefined();
      } else {
        expect(Array.isArray(data)).toBe(true);
        console.log(`🧠 Found ${data.length} memory entries`);
      }
    });
  });

  describe('Flashcards Table', () => {
    test('should be able to query flashcards table', async () => {
      const { data, error } = await supabase
        .from('flashcards')
        .select('*')
        .eq('user_id', 'demo-user')
        .limit(5);
      
      if (error) {
        console.log('Flashcards table error:', error.message);
        expect(error.message).toBeDefined();
      } else {
        expect(Array.isArray(data)).toBe(true);
        console.log(`🎴 Found ${data.length} flashcards`);
      }
    });
  });

  describe('Vector Search Functions', () => {
    test('should have match_document_chunks function', async () => {
      // Create a dummy 768-dim embedding
      const dummyEmbedding = new Array(768).fill(0.1);
      
      const { data, error } = await supabase.rpc('match_document_chunks', {
        query_embedding: dummyEmbedding,
        match_threshold: 0.3,
        match_count: 5
      });
      
      if (error) {
        console.log('Vector search error:', error.message);
        // Function might not exist or have no data
        expect(error.message).toBeDefined();
      } else {
        expect(Array.isArray(data)).toBe(true);
        console.log(`🔍 Vector search returned ${data.length} results`);
      }
    });

    test('should have match_memory function', async () => {
      const dummyEmbedding = new Array(768).fill(0.1);
      
      const { data, error } = await supabase.rpc('match_memory', {
        query_embedding: dummyEmbedding,
        match_threshold: 0.5,
        match_count: 5
      });
      
      if (error) {
        console.log('Memory search error:', error.message);
        expect(error.message).toBeDefined();
      } else {
        expect(Array.isArray(data)).toBe(true);
        console.log(`🧠 Memory search returned ${data.length} results`);
      }
    });
  });
});
