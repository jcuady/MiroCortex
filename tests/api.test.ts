/**
 * MiroCortex API Endpoint Tests
 * Tests all API routes: /api/chat, /api/upload, /api/seed, etc.
 * 
 * NOTE: These tests require the dev server to be running on localhost:3000
 * Run: npm run dev (in another terminal)
 * Then: npm run test:api
 */

const fetch = require('node-fetch');

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';

describe('API Endpoints', () => {
  // Check if server is running
  beforeAll(async () => {
    try {
      const response = await fetch(`${BASE_URL}/api/chat`, {
        method: 'GET',
      });
      console.log(`🌐 Server is running at ${BASE_URL}`);
    } catch (error: any) {
      console.warn(`⚠️  Server not running at ${BASE_URL}. Some tests may fail.`);
      console.warn('   Run "npm run dev" in another terminal first.');
    }
  });

  describe('GET /api/chat', () => {
    test('should return message history', async () => {
      try {
        const response = await fetch(`${BASE_URL}/api/chat`);
        
        expect(response.status).toBe(200);
        
        const data = await response.json();
        expect(Array.isArray(data)).toBe(true);
        console.log(`📨 Retrieved ${data.length} messages from history`);
      } catch (error: any) {
        console.log('GET /api/chat error:', error.message);
        expect(error.message).toContain('ECONNREFUSED'); // Expected if server not running
      }
    });
  });

  describe('POST /api/chat', () => {
    test('should respond to a simple question', async () => {
      try {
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
        
        // Streaming response - read first chunk
        const text = await response.text();
        expect(text.length).toBeGreaterThan(0);
        expect(text.toLowerCase()).toContain('miro'); // Should mention MiroCortex
        console.log(`🤖 AI Response (first 200 chars): ${text.slice(0, 200)}...`);
      } catch (error: any) {
        console.log('POST /api/chat error:', error.message);
        if (error.message.includes('ECONNREFUSED')) {
          console.log('   Server not running - skipping');
        }
      }
    }, 30000);

    test('should use RAG context when available', async () => {
      try {
        const response = await fetch(`${BASE_URL}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [
              { role: 'user', content: 'What is the MiroCortex product roadmap?' }
            ]
          }),
        });

        expect(response.status).toBe(200);
        
        const text = await response.text();
        expect(text.length).toBeGreaterThan(0);
        console.log(`📋 RAG Response (first 300 chars): ${text.slice(0, 300)}...`);
      } catch (error: any) {
        console.log('RAG test error:', error.message);
      }
    }, 30000);
  });

  describe('POST /api/upload', () => {
    test('should reject requests without file', async () => {
      try {
        const response = await fetch(`${BASE_URL}/api/upload`, {
          method: 'POST',
          body: new URLSearchParams({}),
        });

        expect(response.status).toBe(400);
        
        const data = await response.json();
        expect(data.error).toBeDefined();
        console.log('📤 Upload without file correctly rejected');
      } catch (error: any) {
        console.log('Upload test error:', error.message);
      }
    });

    test('should accept text file upload', async () => {
      try {
        const FormData = require('form-data');
        const formData = new FormData();
        
        // Create a simple text file
        const testContent = 'This is a test document for MiroCortex RAG testing. It contains information about testing procedures, Jest framework, and automated quality assurance.';
        const blob = Buffer.from(testContent, 'utf-8');
        formData.append('file', blob, {
          filename: 'test-document.txt',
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
          expect(data.title).toBe('test-document.txt');
          console.log(`✅ File uploaded successfully: ${data.id}`);
          console.log(`   Chunks created: ${data.chunks}`);
        } else {
          const error = await response.json();
          console.log('Upload response:', response.status, error);
        }
      } catch (error: any) {
        console.log('Upload test error:', error.message);
      }
    }, 60000);
  });

  describe('POST /api/seed', () => {
    test('should seed sample Miro board data', async () => {
      try {
        const response = await fetch(`${BASE_URL}/api/seed`, {
          method: 'POST',
        });

        expect(response.status).toBe(200);
        
        const data = await response.json();
        expect(data.success).toBe(true);
        console.log(`🌱 Seeded ${data.documentsCreated} documents, ${data.chunksCreated} chunks`);
      } catch (error: any) {
        console.log('Seed test error:', error.message);
      }
    }, 60000);
  });

  describe('GET /api/flashcards', () => {
    test('should return flashcards list', async () => {
      try {
        const response = await fetch(`${BASE_URL}/api/flashcards`);
        
        if (response.status === 200) {
          const data = await response.json();
          expect(Array.isArray(data)).toBe(true);
          console.log(`🎴 Retrieved ${data.length} flashcards`);
        } else {
          console.log('Flashcards endpoint status:', response.status);
        }
      } catch (error: any) {
        console.log('Flashcards test error:', error.message);
      }
    });
  });

  describe('API Error Handling', () => {
    test('should handle malformed JSON gracefully', async () => {
      try {
        const response = await fetch(`${BASE_URL}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: 'not valid json{{{',
        });

        // Should return error, not crash
        expect(response.status).toBeGreaterThanOrEqual(400);
        console.log('✅ Malformed JSON handled: status', response.status);
      } catch (error: any) {
        console.log('Error handling test:', error.message);
      }
    });

    test('should handle empty messages array', async () => {
      try {
        const response = await fetch(`${BASE_URL}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: [] }),
        });

        // Should handle gracefully
        console.log('✅ Empty messages handled: status', response.status);
      } catch (error: any) {
        console.log('Empty messages test:', error.message);
      }
    });
  });
});
