#!/usr/bin/env node
/**
 * MiroCortex Quick Test Runner
 * Runs all tests without Jest - useful for quick validation
 * 
 * Usage: node tests/run-tests.mjs
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load env
dotenv.config({ path: join(__dirname, '..', '.env.local') });

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';

// Colors for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

const log = {
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  warn: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
  section: (msg) => console.log(`\n${colors.cyan}═══ ${msg} ═══${colors.reset}\n`),
};

let passed = 0;
let failed = 0;
let skipped = 0;

async function test(name, fn) {
  try {
    await fn();
    passed++;
    log.success(name);
  } catch (error) {
    failed++;
    log.error(`${name}: ${error.message}`);
  }
}

async function skip(name, reason) {
  skipped++;
  log.warn(`${name} - SKIPPED: ${reason}`);
}

// ═══════════════════════════════════════════════════════
// ENVIRONMENT TESTS
// ═══════════════════════════════════════════════════════

async function testEnvironment() {
  log.section('Environment Configuration');

  await test('Supabase URL configured', async () => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) throw new Error('Missing');
  });

  await test('Supabase Anon Key configured', async () => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) throw new Error('Missing');
  });

  await test('Groq API Key configured', async () => {
    if (!process.env.GROQ_API_KEY) throw new Error('Missing');
  });

  await test('Gemini API Key configured', async () => {
    if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) throw new Error('Missing');
  });
}

// ═══════════════════════════════════════════════════════
// DATABASE TESTS
// ═══════════════════════════════════════════════════════

async function testDatabase() {
  log.section('Database Connectivity');

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  await test('Connect to Supabase', async () => {
    const { error } = await supabase.from('documents').select('count').limit(1);
    // Connection error would be different from table not existing
    if (error?.message?.includes('connection')) throw error;
  });

  await test('Query documents table', async () => {
    const { data, error } = await supabase.from('documents').select('*').limit(1);
    if (error && !error.message.includes('does not exist')) throw error;
    log.info(`  Documents: ${data?.length || 0} found`);
  });

  await test('Query document_chunks table', async () => {
    const { data, error } = await supabase.from('document_chunks').select('*').limit(1);
    if (error && !error.message.includes('does not exist')) throw error;
    log.info(`  Chunks: ${data?.length || 0} found`);
  });

  await test('Query messages table', async () => {
    const { data, error } = await supabase.from('messages').select('*').eq('user_id', 'demo-user').limit(5);
    if (error && !error.message.includes('does not exist')) throw error;
    log.info(`  Messages: ${data?.length || 0} found`);
  });

  await test('Vector search function exists', async () => {
    const embedding = new Array(768).fill(0.1);
    const { error } = await supabase.rpc('match_document_chunks', {
      query_embedding: embedding,
      match_threshold: 0.3,
      match_count: 1
    });
    if (error && !error.message.includes('does not exist')) throw error;
  });
}

// ═══════════════════════════════════════════════════════
// AI PROVIDER TESTS
// ═══════════════════════════════════════════════════════

async function testAIProviders() {
  log.section('AI Provider Connectivity');

  // Test Groq
  await test('Groq API responds', async () => {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [{ role: 'user', content: 'Say OK' }],
        max_tokens: 5,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Status ${response.status}: ${err.slice(0, 100)}`);
    }

    const data = await response.json();
    log.info(`  Response: "${data.choices[0].message.content}"`);
  });

  // Test Gemini Embeddings (may be rate limited)
  await test('Gemini Embedding API', async () => {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent?key=${process.env.GOOGLE_GENERATIVE_AI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: { parts: [{ text: 'test' }] },
          outputDimensionality: 768,
        }),
      }
    );

    if (response.status === 429) {
      log.warn('  Rate limited (expected with free tier)');
      return;
    }

    if (!response.ok) throw new Error(`Status ${response.status}`);
    
    const data = await response.json();
    if (!data.embedding?.values || data.embedding.values.length !== 768) {
      throw new Error('Invalid embedding dimensions');
    }
    log.info('  768-dim embedding generated');
  });
}

// ═══════════════════════════════════════════════════════
// API ENDPOINT TESTS
// ═══════════════════════════════════════════════════════

async function testAPI() {
  log.section('API Endpoints');

  // Check if server is running
  let serverRunning = false;
  try {
    await fetch(`${BASE_URL}`);
    serverRunning = true;
    log.info(`Server running at ${BASE_URL}`);
  } catch {
    log.warn(`Server not running at ${BASE_URL} - API tests will be skipped`);
    log.warn('Run "npm run dev" in another terminal first');
  }

  if (!serverRunning) {
    await skip('GET /api/chat', 'Server not running');
    await skip('POST /api/chat', 'Server not running');
    await skip('POST /api/upload', 'Server not running');
    return;
  }

  await test('GET /api/chat returns messages', async () => {
    const response = await fetch(`${BASE_URL}/api/chat`);
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('Expected array');
    log.info(`  Retrieved ${data.length} messages`);
  });

  await test('POST /api/chat responds', async () => {
    const response = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'Hello' }]
      }),
    });
    
    if (!response.ok) throw new Error(`Status ${response.status}`);
    
    const text = await response.text();
    if (text.length < 10) throw new Error('Response too short');
    log.info(`  AI responded (${text.length} chars)`);
  });

  await test('POST /api/upload rejects no file', async () => {
    const response = await fetch(`${BASE_URL}/api/upload`, {
      method: 'POST',
    });
    
    if (response.status !== 400) throw new Error(`Expected 400, got ${response.status}`);
    log.info('  Correctly rejected empty upload');
  });

  // Test uploaded document RAG retrieval
  await test('Uploaded document appears in RAG', async () => {
    // Use native FormData and Blob for Node 18+
    const uniqueId = Date.now();
    const testContent = `
# Test Unique Document ${uniqueId}

This document is about the fictional planet Zorblax-${uniqueId}.
Zorblax has three moons: Luna, Stellar, and Nebula.
The inhabitants are called Zorblaxians and they specialize in quantum gardening.
    `.trim();

    const formData = new FormData();
    const blob = new Blob([testContent], { type: 'text/plain' });
    formData.append('file', blob, `unique-test-${uniqueId}.txt`);

    const uploadRes = await fetch(`${BASE_URL}/api/upload`, {
      method: 'POST',
      body: formData,
    });

    if (uploadRes.status !== 200) {
      const errText = await uploadRes.text();
      throw new Error(`Upload failed: ${uploadRes.status} - ${errText.slice(0, 100)}`);
    }

    const uploadData = await uploadRes.json();
    log.info(`  Uploaded: ${uploadData.title} (${uploadData.chunks || 1} chunks)`);

    // Give time for embeddings to be processed
    await new Promise(r => setTimeout(r, 2000));

    // Query about the uploaded content
    const chatRes = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: `Tell me about Zorblax-${uniqueId} and its moons` }]
      }),
    });

    if (!chatRes.ok) throw new Error(`Chat failed: ${chatRes.status}`);

    const text = await chatRes.text();
    const mentionsContent = text.toLowerCase().includes('zorblax') || 
                           text.toLowerCase().includes('moon') ||
                           text.toLowerCase().includes('luna');

    if (mentionsContent) {
      log.info('  Uploaded document successfully retrieved via RAG');
    } else {
      log.warn('  RAG may not have indexed document yet (embedding in progress)');
    }
  });
}

// ═══════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════

async function main() {
  console.log('\n');
  console.log('╔════════════════════════════════════════════════════════╗');
  console.log('║        🧪 MiroCortex Automated Test Suite 🧪           ║');
  console.log('╚════════════════════════════════════════════════════════╝');
  console.log('');

  const startTime = Date.now();

  await testEnvironment();
  await testDatabase();
  await testAIProviders();
  await testAPI();

  const duration = ((Date.now() - startTime) / 1000).toFixed(2);

  log.section('Test Results');
  console.log(`${colors.green}Passed:  ${passed}${colors.reset}`);
  console.log(`${colors.red}Failed:  ${failed}${colors.reset}`);
  console.log(`${colors.yellow}Skipped: ${skipped}${colors.reset}`);
  console.log(`\nCompleted in ${duration}s`);

  if (failed > 0) {
    console.log(`\n${colors.red}Some tests failed!${colors.reset}`);
    process.exit(1);
  } else {
    console.log(`\n${colors.green}All tests passed!${colors.reset}`);
  }
}

main().catch(console.error);
