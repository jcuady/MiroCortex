#!/usr/bin/env node
/**
 * MiroCortex Comprehensive System Test
 * 
 * Tests all components:
 * 1. Environment variables
 * 2. Supabase connection & tables
 * 3. Vector search functions (RAG)
 * 4. Seed API (Miro sample boards)
 * 5. Chat API (with RAG fallback)
 * 6. Upload API (file processing)
 * 7. Gemini API integration
 * 
 * Run: node scripts/test-full-system.mjs
 */

import { createClient } from '@supabase/supabase-js';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

// Colors for terminal output
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
    dim: '\x1b[2m',
};

const log = {
    pass: (msg) => console.log(`${colors.green}✓${colors.reset} ${msg}`),
    fail: (msg) => console.log(`${colors.red}✗${colors.reset} ${msg}`),
    warn: (msg) => console.log(`${colors.yellow}⚠${colors.reset} ${msg}`),
    info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
    section: (msg) => console.log(`\n${colors.cyan}━━━ ${msg} ━━━${colors.reset}`),
    detail: (msg) => console.log(`  ${colors.dim}${msg}${colors.reset}`),
};

let passCount = 0;
let failCount = 0;
let warnCount = 0;

function test(name, condition, detail = '') {
    if (condition) {
        log.pass(name);
        if (detail) log.detail(detail);
        passCount++;
        return true;
    } else {
        log.fail(name);
        if (detail) log.detail(detail);
        failCount++;
        return false;
    }
}

function warn(name, detail = '') {
    log.warn(name);
    if (detail) log.detail(detail);
    warnCount++;
}

// =============================================================================
// TEST 1: Environment Variables
// =============================================================================
async function testEnvironment() {
    log.section('1. Environment Variables');
    
    const envVars = {
        NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        GOOGLE_GENERATIVE_AI_API_KEY: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    };

    // Load from .env.local if not in process.env
    if (!envVars.NEXT_PUBLIC_SUPABASE_URL) {
        try {
            const fs = await import('fs');
            const path = await import('path');
            const envPath = path.join(process.cwd(), '.env.local');
            const envContent = fs.readFileSync(envPath, 'utf-8');
            
            envContent.split('\n').forEach(line => {
                const [key, ...valueParts] = line.split('=');
                if (key && valueParts.length) {
                    const value = valueParts.join('=').trim();
                    if (!process.env[key.trim()]) {
                        process.env[key.trim()] = value;
                        envVars[key.trim()] = value;
                    }
                }
            });
        } catch (e) {
            log.fail('Could not read .env.local');
        }
    }

    test('NEXT_PUBLIC_SUPABASE_URL is set', 
        !!process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_URL?.substring(0, 40) + '...');

    test('NEXT_PUBLIC_SUPABASE_ANON_KEY is set', 
        !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        'Key length: ' + (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length || 0));

    test('GOOGLE_GENERATIVE_AI_API_KEY is set', 
        !!process.env.GOOGLE_GENERATIVE_AI_API_KEY,
        'Key starts with: ' + (process.env.GOOGLE_GENERATIVE_AI_API_KEY?.substring(0, 10) || 'N/A'));

    // Validate Supabase URL format
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    test('Supabase URL format is valid',
        supabaseUrl?.includes('supabase.co'),
        supabaseUrl);

    return !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
}

// =============================================================================
// TEST 2: Supabase Connection & Tables
// =============================================================================
async function testSupabaseConnection() {
    log.section('2. Supabase Connection & Tables');

    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    // Test connection
    const { data: healthCheck, error: healthError } = await supabase
        .from('documents')
        .select('count', { count: 'exact', head: true });

    if (healthError && healthError.code === '42P01') {
        log.fail('Tables not created - Run mvp_setup.sql in Supabase SQL Editor');
        log.detail(`Go to: https://supabase.com/dashboard/project/${process.env.NEXT_PUBLIC_SUPABASE_URL?.split('//')[1]?.split('.')[0]}/sql`);
        return false;
    }

    test('Supabase connection successful', !healthError || healthError.code !== 'PGRST301', 
        healthError ? healthError.message : 'Connected');

    // Test each table
    const tables = ['documents', 'document_chunks', 'messages', 'memory', 'flashcards'];
    let allTablesExist = true;

    for (const table of tables) {
        const { error } = await supabase.from(table).select('count', { count: 'exact', head: true });
        const exists = !error || error.code !== '42P01';
        if (!test(`Table '${table}' exists`, exists, error?.message || 'OK')) {
            allTablesExist = false;
        }
    }

    return allTablesExist;
}

// =============================================================================
// TEST 3: Vector Search Functions (RPC)
// =============================================================================
async function testVectorFunctions() {
    log.section('3. Vector Search Functions (RAG)');

    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    // Create a test embedding (768 dimensions of zeros)
    const testEmbedding = new Array(768).fill(0);

    // Test match_document_chunks function
    const { data: chunkData, error: chunkError } = await supabase.rpc('match_document_chunks', {
        query_embedding: testEmbedding,
        match_threshold: 0.0,
        match_count: 5
    });

    test('match_document_chunks function exists', 
        !chunkError || !chunkError.message.includes('function'),
        chunkError ? chunkError.message : `Returns ${chunkData?.length || 0} results`);

    // Test match_memory function
    const { data: memData, error: memError } = await supabase.rpc('match_memory', {
        query_embedding: testEmbedding,
        match_threshold: 0.0,
        match_count: 5
    });

    test('match_memory function exists', 
        !memError || !memError.message.includes('function'),
        memError ? memError.message : `Returns ${memData?.length || 0} results`);

    // Test pgvector extension
    const { data: extData, error: extError } = await supabase
        .from('document_chunks')
        .select('embedding')
        .limit(1);

    test('pgvector extension working', 
        !extError || !extError.message.includes('vector'),
        extError ? extError.message : 'Vector columns accessible');

    return !chunkError?.message?.includes('function') && !memError?.message?.includes('function');
}

// =============================================================================
// TEST 4: Seed API (Miro Sample Boards)
// =============================================================================
async function testSeedAPI() {
    log.section('4. Seed API (Miro Sample Boards)');

    try {
        // GET - Check current state
        const getRes = await fetch(`${BASE_URL}/api/seed`);
        
        if (!getRes.ok) {
            if (getRes.status === 404) {
                log.fail('Seed API endpoint not found - server may not be running');
                log.detail(`Tried: ${BASE_URL}/api/seed`);
                return false;
            }
            throw new Error(`HTTP ${getRes.status}`);
        }

        const getData = await getRes.json();
        test('GET /api/seed responds', true, 
            `${getData.totalDocuments || 0} documents, ${getData.totalChunks || 0} chunks`);

        // POST - Seed data
        const postRes = await fetch(`${BASE_URL}/api/seed`, { method: 'POST' });
        const postData = await postRes.json();

        if (postData.skipped) {
            test('Miro sample boards already seeded', true, postData.message);
        } else if (postData.boards) {
            test('Miro sample boards seeded successfully', true, 
                `${postData.boards.length} boards, ${postData.totalChunks} chunks`);
        } else {
            log.fail('Seed API error: ' + (postData.error || 'Unknown error'));
            return false;
        }

        // Verify data in database
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        );

        const { data: docs } = await supabase
            .from('documents')
            .select('title, type')
            .eq('type', 'miro-board');

        test('Miro boards exist in database', docs && docs.length > 0,
            docs?.map(d => d.title).join(', ') || 'None');

        return true;
    } catch (error) {
        if (error.cause?.code === 'ECONNREFUSED') {
            log.fail('Server not running');
            log.detail('Start server with: npm run dev');
            return false;
        }
        log.fail('Seed API test failed: ' + error.message);
        return false;
    }
}

// =============================================================================
// TEST 5: Chat API (RAG)
// =============================================================================
async function testChatAPI() {
    log.section('5. Chat API (RAG)');

    try {
        // Test chat with question about Miro boards
        const chatRes = await fetch(`${BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: [
                    { role: 'user', content: 'What is the MiroCortex product roadmap?' }
                ]
            })
        });

        if (!chatRes.ok) {
            if (chatRes.status === 500) {
                const errorData = await chatRes.json().catch(() => ({}));
                log.fail('Chat API error: ' + (errorData.error || 'Server error'));
                return false;
            }
            throw new Error(`HTTP ${chatRes.status}`);
        }

        test('POST /api/chat responds', chatRes.ok, `Status: ${chatRes.status}`);

        // Read streaming response
        const reader = chatRes.body.getReader();
        const decoder = new TextDecoder();
        let fullResponse = '';
        let chunks = 0;

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            fullResponse += decoder.decode(value);
            chunks++;
            if (chunks > 100) break; // Safety limit
        }

        test('Chat returns streaming response', fullResponse.length > 50,
            `Response length: ${fullResponse.length} chars, ${chunks} chunks`);

        // Check if response mentions Miro/roadmap content
        const mentionsMiro = fullResponse.toLowerCase().includes('miro') || 
                            fullResponse.toLowerCase().includes('roadmap') ||
                            fullResponse.toLowerCase().includes('integration');
        
        test('Chat uses RAG context (mentions relevant content)', mentionsMiro,
            mentionsMiro ? 'Response references document content' : 'Response may not use context');

        // Test GET messages
        const msgRes = await fetch(`${BASE_URL}/api/chat`);
        const messages = await msgRes.json();
        
        test('GET /api/chat returns messages', Array.isArray(messages),
            `${messages.length} messages in history`);

        return true;
    } catch (error) {
        if (error.cause?.code === 'ECONNREFUSED') {
            log.fail('Server not running');
            return false;
        }
        log.fail('Chat API test failed: ' + error.message);
        return false;
    }
}

// =============================================================================
// TEST 6: Upload API
// =============================================================================
async function testUploadAPI() {
    log.section('6. Upload API (File Processing)');

    try {
        // Create a test text file
        const testContent = `# Test Document for MiroCortex

This is a test document to verify the upload API works correctly.

## Key Points
- File upload should work
- Content extraction should work
- Chunking should work
- Embeddings should be generated

## Technical Details
The upload API processes files, extracts content, chunks the text,
generates embeddings using Gemini, and stores everything in Supabase.

Supported formats: PDF, DOCX, TXT, images, CSV.
`;

        const formData = new FormData();
        const blob = new Blob([testContent], { type: 'text/plain' });
        formData.append('file', blob, 'test-document.txt');

        const uploadRes = await fetch(`${BASE_URL}/api/upload`, {
            method: 'POST',
            body: formData
        });

        if (!uploadRes.ok) {
            const errorData = await uploadRes.json().catch(() => ({}));
            log.fail('Upload API error: ' + (errorData.error || `HTTP ${uploadRes.status}`));
            log.detail('This may be due to database not being set up');
            return false;
        }

        const uploadData = await uploadRes.json();

        test('Upload API processes file', !!uploadData.id,
            `Document ID: ${uploadData.id}`);

        test('Content extracted', !!uploadData.content,
            `Content length: ${uploadData.content?.length || 0} chars`);

        test('Chunks created', uploadData.chunks > 0,
            `${uploadData.chunks} chunks generated`);

        // Verify in database
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        );

        const { data: doc } = await supabase
            .from('documents')
            .select('*')
            .eq('id', uploadData.id)
            .single();

        test('Document stored in database', !!doc, doc?.title || 'Not found');

        const { data: chunks } = await supabase
            .from('document_chunks')
            .select('id, embedding')
            .eq('document_id', uploadData.id);

        test('Chunks with embeddings stored', chunks && chunks.length > 0,
            `${chunks?.length || 0} chunks with embeddings`);

        // Check embeddings exist
        const hasEmbeddings = chunks?.some(c => c.embedding && c.embedding.length > 0);
        test('Embeddings generated correctly', hasEmbeddings,
            hasEmbeddings ? 'Vector embeddings present' : 'No embeddings found');

        return true;
    } catch (error) {
        if (error.cause?.code === 'ECONNREFUSED') {
            log.fail('Server not running');
            return false;
        }
        log.fail('Upload API test failed: ' + error.message);
        return false;
    }
}

// =============================================================================
// TEST 7: RAG End-to-End
// =============================================================================
async function testRAGEndToEnd() {
    log.section('7. RAG End-to-End Test');

    try {
        // Ask about the test document we just uploaded
        const chatRes = await fetch(`${BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: [
                    { role: 'user', content: 'What file formats does MiroCortex support for upload?' }
                ]
            })
        });

        if (!chatRes.ok) {
            const error = await chatRes.json().catch(() => ({}));
            log.fail('RAG test failed: ' + (error.error || 'Unknown'));
            return false;
        }

        const reader = chatRes.body.getReader();
        const decoder = new TextDecoder();
        let response = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            response += decoder.decode(value);
        }

        // Check if response mentions file formats
        const mentionsFormats = response.toLowerCase().includes('pdf') || 
                               response.toLowerCase().includes('docx') ||
                               response.toLowerCase().includes('image') ||
                               response.toLowerCase().includes('csv');

        test('RAG retrieves relevant document context', mentionsFormats,
            mentionsFormats ? 'Response includes file format info' : 'May be using fallback data');

        // Test about competitive analysis
        const compRes = await fetch(`${BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: [
                    { role: 'user', content: 'What competitors does MiroCortex have?' }
                ]
            })
        });

        const reader2 = compRes.body.getReader();
        let response2 = '';
        while (true) {
            const { done, value } = await reader2.read();
            if (done) break;
            response2 += decoder.decode(value);
        }

        const mentionsCompetitors = response2.toLowerCase().includes('notion') || 
                                   response2.toLowerCase().includes('obsidian') ||
                                   response2.toLowerCase().includes('mem');

        test('RAG retrieves competitive analysis data', mentionsCompetitors,
            mentionsCompetitors ? 'Found competitor info from Miro board' : 'Using fallback or no match');

        return true;
    } catch (error) {
        log.fail('RAG E2E test failed: ' + error.message);
        return false;
    }
}

// =============================================================================
// TEST 8: Database Data Verification
// =============================================================================
async function testDatabaseContent() {
    log.section('8. Database Content Verification');

    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    // Count documents
    const { count: docCount } = await supabase
        .from('documents')
        .select('*', { count: 'exact', head: true });

    test('Documents in database', docCount > 0, `${docCount} documents`);

    // Count chunks
    const { count: chunkCount } = await supabase
        .from('document_chunks')
        .select('*', { count: 'exact', head: true });

    test('Document chunks in database', chunkCount > 0, `${chunkCount} chunks`);

    // Count messages
    const { count: msgCount } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true });

    test('Messages in database', msgCount >= 0, `${msgCount} messages`);

    // Check for Miro board types
    const { data: miroBoards } = await supabase
        .from('documents')
        .select('title')
        .eq('type', 'miro-board');

    test('Miro sample boards loaded', miroBoards && miroBoards.length >= 5,
        `${miroBoards?.length || 0} Miro boards: ${miroBoards?.slice(0, 3).map(b => b.title).join(', ')}...`);

    // Check embeddings are 768 dimensions
    const { data: sampleChunk } = await supabase
        .from('document_chunks')
        .select('embedding')
        .not('embedding', 'is', null)
        .limit(1)
        .single();

    if (sampleChunk?.embedding) {
        const embeddingLength = Array.isArray(sampleChunk.embedding) 
            ? sampleChunk.embedding.length 
            : JSON.parse(sampleChunk.embedding).length;
        test('Embeddings are 768 dimensions', embeddingLength === 768,
            `Embedding dimension: ${embeddingLength}`);
    } else {
        warn('No embeddings found to verify dimensions');
    }

    return true;
}

// =============================================================================
// MAIN TEST RUNNER
// =============================================================================
async function runAllTests() {
    console.log('\n');
    console.log(`${colors.cyan}╔══════════════════════════════════════════════════════════════╗${colors.reset}`);
    console.log(`${colors.cyan}║          MiroCortex Comprehensive System Test                ║${colors.reset}`);
    console.log(`${colors.cyan}╚══════════════════════════════════════════════════════════════╝${colors.reset}`);
    console.log(`\nTesting against: ${BASE_URL}`);
    console.log(`Timestamp: ${new Date().toISOString()}\n`);

    const results = {};

    // Run tests in sequence
    results.env = await testEnvironment();
    
    if (!results.env) {
        log.section('STOPPED: Environment not configured');
        log.info('Please set up .env.local with Supabase and Gemini credentials');
        return;
    }

    results.supabase = await testSupabaseConnection();
    
    if (!results.supabase) {
        log.section('STOPPED: Database not set up');
        log.info('Run mvp_setup.sql in Supabase SQL Editor');
        const projectId = process.env.NEXT_PUBLIC_SUPABASE_URL?.split('//')[1]?.split('.')[0];
        log.info(`URL: https://supabase.com/dashboard/project/${projectId}/sql/new`);
        return;
    }

    results.vectors = await testVectorFunctions();
    results.seed = await testSeedAPI();
    results.chat = await testChatAPI();
    results.upload = await testUploadAPI();
    results.rag = await testRAGEndToEnd();
    results.database = await testDatabaseContent();

    // Summary
    log.section('TEST SUMMARY');
    
    console.log(`\n${colors.green}Passed: ${passCount}${colors.reset}`);
    console.log(`${colors.red}Failed: ${failCount}${colors.reset}`);
    console.log(`${colors.yellow}Warnings: ${warnCount}${colors.reset}`);
    
    const total = passCount + failCount;
    const percentage = total > 0 ? Math.round((passCount / total) * 100) : 0;
    
    console.log(`\nScore: ${percentage}% (${passCount}/${total})`);

    if (failCount === 0) {
        console.log(`\n${colors.green}🎉 All tests passed! MiroCortex is fully functional.${colors.reset}`);
    } else if (failCount <= 3) {
        console.log(`\n${colors.yellow}⚠️  Some tests failed. Check the issues above.${colors.reset}`);
    } else {
        console.log(`\n${colors.red}❌ Multiple failures detected. Setup may be incomplete.${colors.reset}`);
    }

    console.log('\n');
    
    // Return exit code
    process.exit(failCount > 0 ? 1 : 0);
}

// Run tests
runAllTests().catch(error => {
    console.error('Test runner error:', error);
    process.exit(1);
});
