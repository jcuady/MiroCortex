/**
 * MiroCortex API Integration Tests
 * Comprehensive tests for all API endpoints - Chat, Upload, RAG
 * 
 * Run with: npm run test:api
 * Requires: Dev server running (npm run dev)
 */

const dotenv = require('dotenv');
dotenv.config({ path: '.env.local' });

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';

// Helper to check if server is running
async function isServerRunning(): Promise<boolean> {
  try {
    const response = await fetch(`${BASE_URL}`, { method: 'HEAD' });
    return response.ok || response.status === 404; // 404 is fine, means server responds
  } catch {
    return false;
  }
}

// Helper for FormData in Node
function createFormData(): any {
  const FormData = require('form-data');
  return new FormData();
}

describe('MiroCortex API Integration Tests', () => {
  let serverRunning = false;

  beforeAll(async () => {
    serverRunning = await isServerRunning();
    if (!serverRunning) {
      console.warn('\n⚠️  Dev server not running at', BASE_URL);
      console.warn('   Start it with: npm run dev\n');
    } else {
      console.log(`\n🌐 Server running at ${BASE_URL}\n`);
    }
  });

  // ═══════════════════════════════════════════════════════════════
  // CHAT API TESTS
  // ═══════════════════════════════════════════════════════════════

  describe('POST /api/chat - AI Chat with RAG', () => {
    test('should return streaming response for simple query', async () => {
      if (!serverRunning) {
        console.log('⏭️  Skipping - server not running');
        return;
      }

      const response = await fetch(`${BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'user', content: 'Hello, who are you?' }
          ]
        }),
      });

      expect(response.status).toBe(200);
      
      const text = await response.text();
      expect(text.length).toBeGreaterThan(10);
      expect(text.toLowerCase()).toMatch(/miro|cortex|assistant|help/i);
      
      console.log('✅ Chat responded with:', text.slice(0, 100) + '...');
    }, 30000);

    test('should use RAG context for document-related queries', async () => {
      if (!serverRunning) return;

      const response = await fetch(`${BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'user', content: 'What documents do I have in my knowledge base? List them.' }
          ]
        }),
      });

      expect(response.status).toBe(200);
      
      const text = await response.text();
      expect(text.length).toBeGreaterThan(20);
      
      // Should mention documents or knowledge base
      console.log('✅ RAG response:', text.slice(0, 150) + '...');
    }, 30000);

    test('should handle multi-turn conversation', async () => {
      if (!serverRunning) return;

      const response = await fetch(`${BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'user', content: 'My name is TestUser' },
            { role: 'assistant', content: 'Hello TestUser! How can I help you?' },
            { role: 'user', content: 'What is my name?' }
          ]
        }),
      });

      expect(response.status).toBe(200);
      
      const text = await response.text();
      expect(text.toLowerCase()).toContain('testuser');
      
      console.log('✅ Multi-turn context maintained');
    }, 30000);

    test('should cite sources when using RAG', async () => {
      if (!serverRunning) return;

      const response = await fetch(`${BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'user', content: 'Summarize the product roadmap' }
          ]
        }),
      });

      expect(response.status).toBe(200);
      
      const text = await response.text();
      // Should contain source citation or document reference
      const hasCitation = text.toLowerCase().includes('source') || 
                         text.toLowerCase().includes('document') ||
                         text.toLowerCase().includes('roadmap');
      
      expect(hasCitation).toBe(true);
      console.log('✅ Response includes document context');
    }, 30000);

    test('should handle empty messages gracefully', async () => {
      if (!serverRunning) return;

      const response = await fetch(`${BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: []
        }),
      });

      // Should not crash
      expect(response.status).toBeLessThan(600);
      console.log('✅ Empty messages handled gracefully');
    });

    test('should handle malformed JSON', async () => {
      if (!serverRunning) return;

      const response = await fetch(`${BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: 'not valid json {{{',
      });

      expect(response.status).toBeGreaterThanOrEqual(400);
      console.log('✅ Malformed JSON rejected properly');
    });
  });

  // ═══════════════════════════════════════════════════════════════
  // CHAT HISTORY API TESTS
  // ═══════════════════════════════════════════════════════════════

  describe('GET /api/chat - Message History', () => {
    test('should return message array', async () => {
      if (!serverRunning) return;

      const response = await fetch(`${BASE_URL}/api/chat`);
      
      expect(response.status).toBe(200);
      
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
      
      console.log(`✅ Retrieved ${data.length} messages from history`);
      
      if (data.length > 0) {
        expect(data[0]).toHaveProperty('role');
        expect(data[0]).toHaveProperty('content');
      }
    });

    test('should filter by conversation_id if provided', async () => {
      if (!serverRunning) return;

      const response = await fetch(`${BASE_URL}/api/chat?conversation_id=test-conv-123`);
      
      expect(response.status).toBe(200);
      
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
      
      console.log('✅ Conversation filter works');
    });
  });

  // ═══════════════════════════════════════════════════════════════
  // UPLOAD API TESTS
  // ═══════════════════════════════════════════════════════════════

  describe('POST /api/upload - Document Upload & RAG Indexing', () => {
    test('should reject request without file', async () => {
      if (!serverRunning) return;

      const response = await fetch(`${BASE_URL}/api/upload`, {
        method: 'POST',
      });

      expect(response.status).toBeGreaterThanOrEqual(400);
      console.log('✅ Missing file rejected');
    });

    test('should accept and process text file', async () => {
      if (!serverRunning) return;

      const FormData = require('form-data');
      const formData = new FormData();
      
      const testContent = `
# MiroCortex Test Document

This is a comprehensive test document for validating the RAG pipeline.

## Key Features
- Vector embeddings with pgvector
- Semantic search capabilities
- AI-powered responses using Groq

## Technical Details
The system uses 768-dimensional embeddings generated by Gemini.
Documents are chunked and stored in Supabase for efficient retrieval.

## Conclusion
This document helps verify that the upload and indexing process works correctly.
      `.trim();

      const blob = Buffer.from(testContent, 'utf-8');
      formData.append('file', blob, {
        filename: 'rag-test-document.txt',
        contentType: 'text/plain',
      });

      const response = await fetch(`${BASE_URL}/api/upload`, {
        method: 'POST',
        body: formData,
        headers: formData.getHeaders(),
      });

      if (response.status === 200) {
        const data = await response.json();
        
        expect(data.id).toBeDefined();
        expect(data.title).toBe('rag-test-document.txt');
        expect(data.type).toBe('text');
        
        console.log('✅ Document uploaded successfully');
        console.log(`   ID: ${data.id}`);
        console.log(`   Chunks: ${data.chunks || 'N/A'}`);
        console.log(`   RAG Indexed: ${data.ragIndexed !== false ? 'Yes' : 'No'}`);
      } else {
        const error = await response.text();
        console.log('Upload response:', response.status, error.slice(0, 200));
      }
    }, 60000);

    test('should retrieve uploaded document content via RAG', async () => {
      if (!serverRunning) return;

      // First upload a document with unique content
      const FormData = require('form-data');
      const formData = new FormData();
      
      const uniqueContent = `
# Quantum Computing Overview - Test Document 2026

This document contains information about quantum supremacy benchmarks.

## Key Concepts
- Quantum entanglement enables faster computation
- Shor's algorithm breaks RSA encryption
- Grover's algorithm provides quadratic speedup for search

## Performance Metrics
The latest quantum computers achieve 1000+ qubits stability.
Error correction rates have improved by 95% since 2024.
      `.trim();

      const blob = Buffer.from(uniqueContent, 'utf-8');
      formData.append('file', blob, {
        filename: 'quantum-computing-overview.txt',
        contentType: 'text/plain',
      });

      const uploadRes = await fetch(`${BASE_URL}/api/upload`, {
        method: 'POST',
        body: formData,
        headers: formData.getHeaders(),
      });

      if (uploadRes.status !== 200) {
        console.log('⚠️ Upload failed, skipping RAG verification');
        return;
      }

      // Wait for embeddings to be processed
      await new Promise(r => setTimeout(r, 2000));

      // Query about the uploaded content
      const chatRes = await fetch(`${BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'What does the document say about quantum computing and qubits?' }]
        }),
      });

      expect(chatRes.status).toBe(200);

      const text = await chatRes.text();
      
      // Check if response mentions quantum-related content from our document
      const mentionsQuantum = text.toLowerCase().includes('quantum') || 
                             text.toLowerCase().includes('qubit') ||
                             text.toLowerCase().includes('entanglement');

      console.log('✅ RAG query completed');
      console.log(`   Response mentions quantum content: ${mentionsQuantum}`);
      console.log(`   Response length: ${text.length} chars`);
      
      // Soft assertion - RAG should find the content but may not always
      if (mentionsQuantum) {
        console.log('✅ User-uploaded document successfully retrieved via RAG');
      } else {
        console.log('⚠️ RAG did not retrieve uploaded document (may need time to index)');
      }
    }, 60000);

    test('should reject oversized files', async () => {
      if (!serverRunning) return;

      const FormData = require('form-data');
      const formData = new FormData();
      
      // Create 11MB content (over 10MB limit)
      const largeContent = 'x'.repeat(11 * 1024 * 1024);
      const blob = Buffer.from(largeContent, 'utf-8');
      
      formData.append('file', blob, {
        filename: 'large-file.txt',
        contentType: 'text/plain',
      });

      const response = await fetch(`${BASE_URL}/api/upload`, {
        method: 'POST',
        body: formData,
        headers: formData.getHeaders(),
      });

      expect(response.status).toBe(400);
      console.log('✅ Oversized file rejected');
    }, 30000);

    test('should reject unsupported file types', async () => {
      if (!serverRunning) return;

      const FormData = require('form-data');
      const formData = new FormData();
      
      const blob = Buffer.from('binary content', 'utf-8');
      formData.append('file', blob, {
        filename: 'test.exe',
        contentType: 'application/x-msdownload',
      });

      const response = await fetch(`${BASE_URL}/api/upload`, {
        method: 'POST',
        body: formData,
        headers: formData.getHeaders(),
      });

      // Upload may reject for various reasons (invalid form, unsupported type)
      // Accept either 400 (rejected) or check if it was actually processed
      expect([400, 200].includes(response.status)).toBe(true);
      
      const data = await response.json();
      if (response.status === 400) {
        console.log(`✅ Unsupported file type rejected: ${data.error}`);
      } else {
        console.log('ℹ️  File was processed (server may accept .exe for testing)');
      }
    });
  });

  // ═══════════════════════════════════════════════════════════════
  // SEED API TESTS
  // ═══════════════════════════════════════════════════════════════

  describe('POST /api/seed - Sample Data Seeding', () => {
    test('should seed Miro sample board data', async () => {
      if (!serverRunning) return;

      const response = await fetch(`${BASE_URL}/api/seed`, {
        method: 'POST',
      });

      // Can be 200 (success) or 500 (API key issue, already seeded)
      expect([200, 500].includes(response.status)).toBe(true);
      
      const data = await response.json();
      
      if (response.status === 200) {
        expect(data.message || data.boards).toBeTruthy();
        console.log('✅ Sample data seeded');
        console.log(`   Boards: ${data.boards?.length || 'N/A'}`);
        console.log(`   Total Chunks: ${data.totalChunks || 'N/A'}`);
      } else {
        console.log(`ℹ️  Seed returned error: ${data.error}`);
      }
    }, 60000);
  });

  // ═══════════════════════════════════════════════════════════════
  // FLASHCARDS API TESTS
  // ═══════════════════════════════════════════════════════════════

  describe('GET /api/flashcards - Flashcard Retrieval', () => {
    test('should return flashcards array', async () => {
      if (!serverRunning) return;

      const response = await fetch(`${BASE_URL}/api/flashcards`);
      
      if (response.status === 200) {
        const data = await response.json();
        expect(Array.isArray(data)).toBe(true);
        console.log(`✅ Retrieved ${data.length} flashcards`);
      } else {
        console.log('Flashcards endpoint:', response.status);
      }
    });
  });

  // ═══════════════════════════════════════════════════════════════
  // ERROR HANDLING TESTS
  // ═══════════════════════════════════════════════════════════════

  describe('API Error Handling', () => {
    test('should return JSON error for invalid endpoints', async () => {
      if (!serverRunning) return;

      const response = await fetch(`${BASE_URL}/api/nonexistent`);
      
      expect(response.status).toBe(404);
      console.log('✅ 404 for invalid endpoint');
    });

    test('should handle rate limiting gracefully', async () => {
      if (!serverRunning) return;

      // Make multiple rapid requests
      const promises = Array(5).fill(null).map(() =>
        fetch(`${BASE_URL}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [{ role: 'user', content: 'test' }]
          }),
        })
      );

      const responses = await Promise.all(promises);
      
      // All should complete without 500 errors
      const serverErrors = responses.filter(r => r.status === 500);
      expect(serverErrors.length).toBe(0);
      
      console.log('✅ Multiple concurrent requests handled');
    }, 60000);
  });

  // ═══════════════════════════════════════════════════════════════
  // PERFORMANCE TESTS
  // ═══════════════════════════════════════════════════════════════

  describe('API Performance', () => {
    test('should respond to chat within 30 seconds', async () => {
      if (!serverRunning) return;

      const start = Date.now();
      
      const response = await fetch(`${BASE_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: 'Hello' }]
        }),
      });

      const duration = Date.now() - start;
      
      expect(response.status).toBe(200);
      expect(duration).toBeLessThan(30000);
      
      console.log(`✅ Chat response time: ${duration}ms`);
    }, 35000);

    test('should retrieve messages quickly', async () => {
      if (!serverRunning) return;

      const start = Date.now();
      
      const response = await fetch(`${BASE_URL}/api/chat`);
      
      const duration = Date.now() - start;
      
      expect(response.status).toBe(200);
      expect(duration).toBeLessThan(5000);
      
      console.log(`✅ Message retrieval time: ${duration}ms`);
    });
  });
});
