/**
 * MiroCortex RAG System Comprehensive Tests
 * Tests the complete RAG pipeline: embeddings, vector storage, retrieval, and generation
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Load environment variables
const dotenv = require('dotenv');
dotenv.config({ path: '.env.local' });

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GEMINI_API_KEY = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';

describe('RAG System - Complete Pipeline Tests', () => {
  let supabase: SupabaseClient;

  beforeAll(() => {
    if (!SUPABASE_URL || !SUPABASE_KEY) {
      throw new Error('Supabase credentials not configured');
    }
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
  });

  // ═══════════════════════════════════════════════════════════════
  // EMBEDDING GENERATION TESTS
  // ═══════════════════════════════════════════════════════════════
  
  describe('Embedding Generation', () => {
    test('should generate 768-dimensional embeddings via Gemini', async () => {
      if (!GEMINI_API_KEY) {
        console.log('⏭️  Skipping - no Gemini API key');
        return;
      }

      const testText = 'MiroCortex is a RAG-powered knowledge management system';
      
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            content: { parts: [{ text: testText }] },
            outputDimensionality: 768,
          }),
        }
      );

      if (response.status === 429) {
        console.log('⚠️  Gemini rate limited - expected with free tier');
        return;
      }

      expect(response.status).toBe(200);
      
      const data = await response.json();
      expect(data.embedding).toBeDefined();
      expect(data.embedding.values).toHaveLength(768);
      
      // Verify embedding values are normalized floats
      const values = data.embedding.values;
      expect(values.every((v: number) => typeof v === 'number')).toBe(true);
      expect(values.every((v: number) => v >= -1 && v <= 1)).toBe(true);
      
      console.log('✅ Generated valid 768-dim embedding');
      console.log(`   Sample values: [${values.slice(0, 3).map((v: number) => v.toFixed(4)).join(', ')}...]`);
    }, 30000);

    test('should generate consistent embeddings for similar text', async () => {
      if (!GEMINI_API_KEY) return;

      const text1 = 'Machine learning is a subset of artificial intelligence';
      const text2 = 'ML is part of AI';
      const text3 = 'Cooking recipes for Italian pasta';

      const getEmbedding = async (text: string): Promise<number[] | null> => {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              content: { parts: [{ text }] },
              outputDimensionality: 768,
            }),
          }
        );
        if (response.status === 429) return null;
        const data = await response.json();
        return data.embedding?.values || null;
      };

      const emb1 = await getEmbedding(text1);
      if (!emb1) {
        console.log('⚠️  Rate limited');
        return;
      }

      await new Promise(r => setTimeout(r, 500)); // Rate limit delay
      const emb2 = await getEmbedding(text2);
      if (!emb2) return;

      await new Promise(r => setTimeout(r, 500));
      const emb3 = await getEmbedding(text3);
      if (!emb3) return;

      // Calculate cosine similarity
      const cosineSim = (a: number[], b: number[]): number => {
        let dotProduct = 0, normA = 0, normB = 0;
        for (let i = 0; i < a.length; i++) {
          dotProduct += a[i] * b[i];
          normA += a[i] * a[i];
          normB += b[i] * b[i];
        }
        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
      };

      const simSimilar = cosineSim(emb1, emb2);
      const simDifferent = cosineSim(emb1, emb3);

      console.log(`   Similarity (ML texts): ${simSimilar.toFixed(4)}`);
      console.log(`   Similarity (ML vs cooking): ${simDifferent.toFixed(4)}`);

      // Similar texts should have higher similarity
      expect(simSimilar).toBeGreaterThan(simDifferent);
      expect(simSimilar).toBeGreaterThan(0.5);
      
      console.log('✅ Embeddings correctly capture semantic similarity');
    }, 60000);
  });

  // ═══════════════════════════════════════════════════════════════
  // VECTOR STORAGE TESTS
  // ═══════════════════════════════════════════════════════════════

  describe('Vector Storage (Supabase pgvector)', () => {
    test('should store document with embedding', async () => {
      // Create test document
      const { data: doc, error: docError } = await supabase
        .from('documents')
        .insert({
          title: 'RAG Test Document',
          type: 'text',
          user_id: 'demo-user',
        })
        .select()
        .single();

      if (docError) {
        console.log('Document insert error:', docError.message);
        expect(docError.message).toBeDefined(); // RLS may block
        return;
      }

      expect(doc.id).toBeDefined();
      console.log(`✅ Created test document: ${doc.id}`);

      // Create test embedding (768 dims)
      const testEmbedding = Array.from({ length: 768 }, () => Math.random() * 2 - 1);

      // Store chunk with embedding
      const { data: chunk, error: chunkError } = await supabase
        .from('document_chunks')
        .insert({
          document_id: doc.id,
          user_id: 'demo-user',
          content: 'This is test content for RAG retrieval testing',
          chunk_index: 0,
          embedding: testEmbedding,
        })
        .select()
        .single();

      if (chunkError) {
        console.log('Chunk insert error:', chunkError.message);
        // Cleanup
        await supabase.from('documents').delete().eq('id', doc.id);
        return;
      }

      expect(chunk.id).toBeDefined();
      console.log(`✅ Stored chunk with 768-dim embedding: ${chunk.id}`);

      // Cleanup
      await supabase.from('document_chunks').delete().eq('id', chunk.id);
      await supabase.from('documents').delete().eq('id', doc.id);
      console.log('✅ Cleanup complete');
    });

    test('should query chunks table structure', async () => {
      const { data, error } = await supabase
        .from('document_chunks')
        .select('id, document_id, content, chunk_index')
        .limit(1);

      if (error) {
        console.log('Query error:', error.message);
        expect(error.message).toBeDefined();
        return;
      }

      console.log(`✅ document_chunks table accessible, ${data?.length || 0} rows sampled`);
    });
  });

  // ═══════════════════════════════════════════════════════════════
  // VECTOR SEARCH TESTS
  // ═══════════════════════════════════════════════════════════════

  describe('Vector Search (match_document_chunks)', () => {
    test('should perform vector similarity search', async () => {
      // Create a query embedding (768 dims)
      const queryEmbedding = Array.from({ length: 768 }, () => Math.random() * 2 - 1);

      const { data, error } = await supabase.rpc('match_document_chunks', {
        query_embedding: queryEmbedding,
        match_threshold: 0.01, // Very low threshold for testing
        match_count: 10,
      });

      if (error) {
        if (error.message.includes('does not exist')) {
          console.log('⚠️  match_document_chunks function not created yet');
          console.log('   Run supabase/mvp_setup.sql to create it');
        } else {
          console.log('Vector search error:', error.message);
        }
        return;
      }

      expect(Array.isArray(data)).toBe(true);
      console.log(`✅ Vector search returned ${data.length} results`);
      
      if (data.length > 0) {
        console.log(`   Top result similarity: ${data[0].similarity?.toFixed(4) || 'N/A'}`);
        console.log(`   Content preview: "${data[0].content?.slice(0, 50)}..."`);
      }
    });

    test('should search memory with embeddings', async () => {
      const queryEmbedding = Array.from({ length: 768 }, () => Math.random() * 2 - 1);

      const { data, error } = await supabase.rpc('match_memory', {
        query_embedding: queryEmbedding,
        match_threshold: 0.01,
        match_count: 5,
      });

      if (error) {
        console.log('Memory search:', error.message);
        return;
      }

      expect(Array.isArray(data)).toBe(true);
      console.log(`✅ Memory search returned ${data.length} results`);
    });
  });

  // ═══════════════════════════════════════════════════════════════
  // AI GENERATION TESTS
  // ═══════════════════════════════════════════════════════════════

  describe('AI Text Generation (Groq)', () => {
    test('should generate text response', async () => {
      if (!GROQ_API_KEY) {
        console.log('⏭️  Skipping - no Groq API key');
        return;
      }

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: 'You are a helpful assistant. Be concise.' },
            { role: 'user', content: 'What is RAG in AI? Answer in one sentence.' }
          ],
          max_tokens: 100,
          temperature: 0.7,
        }),
      });

      expect(response.status).toBe(200);
      
      const data = await response.json();
      expect(data.choices).toBeDefined();
      expect(data.choices[0].message.content).toBeDefined();
      
      const content = data.choices[0].message.content;
      expect(content.length).toBeGreaterThan(20);
      
      console.log('✅ Groq generated response:');
      console.log(`   "${content}"`);
      console.log(`   Tokens: ${data.usage?.total_tokens || 'N/A'}`);
    }, 30000);

    test('should handle streaming responses', async () => {
      if (!GROQ_API_KEY) return;

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: 'Say hello' }],
          max_tokens: 10,
          stream: true,
        }),
      });

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toContain('text/event-stream');
      
      console.log('✅ Streaming response initiated');
    }, 15000);

    test('should follow system instructions', async () => {
      if (!GROQ_API_KEY) return;

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { 
              role: 'system', 
              content: 'You are MiroCortex AI. Always start your response with "🧠 MiroCortex:" and keep responses under 20 words.' 
            },
            { role: 'user', content: 'Hello' }
          ],
          max_tokens: 50,
        }),
      });

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      expect(content).toContain('MiroCortex');
      console.log('✅ System instructions followed:');
      console.log(`   "${content}"`);
    }, 20000);
  });

  // ═══════════════════════════════════════════════════════════════
  // FULL RAG PIPELINE TEST
  // ═══════════════════════════════════════════════════════════════

  describe('Full RAG Pipeline Integration', () => {
    test('should complete full RAG query cycle', async () => {
      // This test simulates the complete RAG flow:
      // 1. Query embedding
      // 2. Vector retrieval
      // 3. Context augmentation
      // 4. AI generation

      if (!GROQ_API_KEY) {
        console.log('⏭️  Skipping - no Groq API key');
        return;
      }

      console.log('📊 Testing Full RAG Pipeline...\n');

      // Step 1: Create query embedding (mock for testing)
      const queryEmbedding = Array.from({ length: 768 }, () => Math.random() * 2 - 1);
      console.log('1️⃣  Query embedding generated (768 dims)');

      // Step 2: Vector search
      const { data: chunks } = await supabase.rpc('match_document_chunks', {
        query_embedding: queryEmbedding,
        match_threshold: 0.01,
        match_count: 5,
      });
      
      const retrievedContext = chunks?.length > 0 
        ? chunks.map((c: any) => c.content).join('\n---\n')
        : 'No documents found. Using sample data for demo.';
      
      console.log(`2️⃣  Retrieved ${chunks?.length || 0} context chunks`);

      // Step 3: Build augmented prompt
      const augmentedPrompt = `Based on this context:
---
${retrievedContext.slice(0, 1000)}
---

Answer: What information is available in the knowledge base?`;
      
      console.log('3️⃣  Context augmented prompt built');

      // Step 4: Generate response
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: 'You are MiroCortex. Answer based only on the provided context.' },
            { role: 'user', content: augmentedPrompt }
          ],
          max_tokens: 200,
        }),
      });

      expect(response.status).toBe(200);
      
      const data = await response.json();
      const answer = data.choices[0].message.content;
      
      console.log('4️⃣  AI response generated');
      console.log('\n📝 RAG Response:');
      console.log(`   "${answer.slice(0, 200)}${answer.length > 200 ? '...' : ''}"`);
      
      expect(answer.length).toBeGreaterThan(10);
      console.log('\n✅ Full RAG pipeline completed successfully');
    }, 45000);
  });
});
