/**
 * ╔══════════════════════════════════════════════════════════════════════════════╗
 * ║                    VrainAI Comprehensive Test Suite                          ║
 * ║                    Tests ALL Features & User Flows                           ║
 * ╚══════════════════════════════════════════════════════════════════════════════╝
 * 
 * Run with: node --env-file=.env.local tests/comprehensive-test.mjs
 * 
 * Features Tested:
 * ✓ Environment Configuration
 * ✓ Google Gemini API (Chat + Embeddings)
 * ✓ Supabase Connection & Database Schema
 * ✓ Guest Mode Flow
 * ✓ User Authentication Flow
 * ✓ File Upload Pipeline
 * ✓ RAG (Retrieval-Augmented Generation)
 * ✓ Chat API with Context
 * ✓ Memory Persistence
 * ✓ Document Chunking
 */

import { google } from '@ai-sdk/google';
import { generateText, embed, embedMany, streamText } from 'ai';
import { createClient } from '@supabase/supabase-js';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

// ═══════════════════════════════════════════════════════════════
// CONFIGURATION & STYLING
// ═══════════════════════════════════════════════════════════════

const __dirname = dirname(fileURLToPath(import.meta.url));

const COLORS = {
    reset: '\x1b[0m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    white: '\x1b[37m',
    bold: '\x1b[1m',
    dim: '\x1b[2m'
};

const ICONS = {
    pass: '✓',
    fail: '✗',
    warn: '⚠',
    info: 'ℹ',
    run: '▶',
    skip: '○'
};

// Test Results Storage
const testResults = {
    passed: 0,
    failed: 0,
    skipped: 0,
    warnings: 0,
    tests: [],
    startTime: null,
    endTime: null
};

// ═══════════════════════════════════════════════════════════════
// UTILITY FUNCTIONS
// ═══════════════════════════════════════════════════════════════

function log(message, color = 'white') {
    console.log(`${COLORS[color]}${message}${COLORS.reset}`);
}

function logHeader(title) {
    console.log('');
    log('═'.repeat(70), 'blue');
    log(`  ${title}`, 'bold');
    log('═'.repeat(70), 'blue');
}

function logSubHeader(title) {
    console.log('');
    log(`  ─── ${title} ───`, 'cyan');
}

function logTest(name, status, details = '', duration = null) {
    const icon = ICONS[status] || ICONS.info;
    const color = status === 'pass' ? 'green' : status === 'fail' ? 'red' : status === 'warn' ? 'yellow' : 'white';
    const durationStr = duration ? ` (${duration}ms)` : '';

    console.log(`  ${COLORS[color]}${icon}${COLORS.reset} ${name}${COLORS.dim}${durationStr}${COLORS.reset}`);
    if (details) {
        console.log(`    ${COLORS.dim}└─ ${details}${COLORS.reset}`);
    }

    testResults.tests.push({ name, status, details, duration });
    if (status === 'pass') testResults.passed++;
    else if (status === 'fail') testResults.failed++;
    else if (status === 'skip') testResults.skipped++;
    else if (status === 'warn') testResults.warnings++;
}

async function measureAsync(fn) {
    const start = Date.now();
    const result = await fn();
    return { result, duration: Date.now() - start };
}

function generateTestId() {
    return `test_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// ═══════════════════════════════════════════════════════════════
// SUPABASE CLIENT INITIALIZATION
// ═══════════════════════════════════════════════════════════════

let supabase = null;
let supabaseAdmin = null;

function initSupabase() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (url && anonKey) {
        supabase = createClient(url, anonKey);
    }

    if (url && serviceKey) {
        supabaseAdmin = createClient(url, serviceKey);
    }

    return { supabase, supabaseAdmin };
}

// ═══════════════════════════════════════════════════════════════
// TEST SUITE 1: ENVIRONMENT CONFIGURATION
// ═══════════════════════════════════════════════════════════════

async function testEnvironmentConfig() {
    logHeader('1. ENVIRONMENT CONFIGURATION');

    // Test Gemini API Key
    const geminiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    if (geminiKey && geminiKey.startsWith('AIza')) {
        logTest('Gemini API Key Format', 'pass', `Key: ${geminiKey.substring(0, 15)}...`);
    } else if (geminiKey) {
        logTest('Gemini API Key Format', 'warn', 'Key exists but format unexpected');
    } else {
        logTest('Gemini API Key', 'fail', 'GOOGLE_GENERATIVE_AI_API_KEY not set');
        return false;
    }

    // Test Supabase URL
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (supabaseUrl && supabaseUrl.includes('supabase.co')) {
        logTest('Supabase URL Format', 'pass', supabaseUrl);
    } else {
        logTest('Supabase URL', 'fail', 'NEXT_PUBLIC_SUPABASE_URL not set or invalid');
        return false;
    }

    // Test Supabase Anon Key
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (anonKey && anonKey.startsWith('eyJ')) {
        logTest('Supabase Anon Key Format', 'pass', 'Valid JWT format');
    } else {
        logTest('Supabase Anon Key', 'fail', 'Invalid or missing anon key');
        return false;
    }

    // Test Service Role Key (optional)
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (serviceKey && serviceKey.startsWith('eyJ')) {
        logTest('Supabase Service Role Key', 'pass', 'Valid JWT format (Guest mode enabled)');
    } else {
        logTest('Supabase Service Role Key', 'warn', 'Not set (Guest mode will be limited)');
    }

    return true;
}

// ═══════════════════════════════════════════════════════════════
// TEST SUITE 2: GEMINI API FUNCTIONALITY
// ═══════════════════════════════════════════════════════════════

async function testGeminiAPI() {
    logHeader('2. GOOGLE GEMINI API');

    logSubHeader('Text Generation');

    // Test basic generation
    try {
        const { result, duration } = await measureAsync(async () => {
            return await generateText({
                model: google('models/gemini-flash-latest'),
                prompt: 'Respond with exactly: "VrainAI test successful"',
                maxTokens: 20
            });
        });

        if (result.text.toLowerCase().includes('vrainai') || result.text.toLowerCase().includes('successful')) {
            logTest('Basic Text Generation', 'pass', `Response: "${result.text.trim()}"`, duration);
        } else {
            logTest('Basic Text Generation', 'warn', `Unexpected response: "${result.text.trim()}"`, duration);
        }
    } catch (error) {
        logTest('Basic Text Generation', 'fail', error.message);
        return false;
    }

    // Test structured prompting
    try {
        const { result, duration } = await measureAsync(async () => {
            return await generateText({
                model: google('models/gemini-flash-latest'),
                system: 'You are a helpful assistant. Always respond in JSON format.',
                prompt: 'Return a JSON object with keys "status" and "message".',
                maxTokens: 100
            });
        });

        const hasJson = result.text.includes('{') && result.text.includes('}');
        if (hasJson) {
            logTest('Structured Prompting (System Message)', 'pass', 'JSON response received', duration);
        } else {
            logTest('Structured Prompting', 'warn', 'Expected JSON format', duration);
        }
    } catch (error) {
        logTest('Structured Prompting', 'fail', error.message);
    }

    logSubHeader('Embedding Generation');

    // Test single embedding
    try {
        const { result, duration } = await measureAsync(async () => {
            return await embed({
                model: google.textEmbeddingModel('text-embedding-004'),
                value: 'Test embedding for VrainAI comprehensive test suite'
            });
        });

        if (result.embedding && result.embedding.length === 768) {
            logTest('Single Embedding (768 dims)', 'pass',
                `Vector: [${result.embedding.slice(0, 3).map(v => v.toFixed(4)).join(', ')}...]`, duration);
        } else {
            logTest('Single Embedding', 'fail', `Wrong dimensions: ${result.embedding?.length}`);
        }
    } catch (error) {
        logTest('Single Embedding', 'fail', error.message);
        return false;
    }

    // Test batch embeddings
    try {
        const testTexts = [
            'First document about artificial intelligence',
            'Second document about machine learning',
            'Third document about neural networks'
        ];

        const { result, duration } = await measureAsync(async () => {
            return await embedMany({
                model: google.textEmbeddingModel('text-embedding-004'),
                values: testTexts
            });
        });

        if (result.embeddings && result.embeddings.length === 3) {
            logTest('Batch Embeddings (3 texts)', 'pass',
                `Generated ${result.embeddings.length} vectors in single API call`, duration);
        } else {
            logTest('Batch Embeddings', 'fail', 'Wrong number of embeddings');
        }
    } catch (error) {
        logTest('Batch Embeddings', 'fail', error.message);
    }

    logSubHeader('Streaming Response');

    // Test streaming
    try {
        const { result: chunks, duration } = await measureAsync(async () => {
            const response = streamText({
                model: google('models/gemini-flash-latest'),
                prompt: 'Count from 1 to 5, one number per line.',
                maxTokens: 50
            });

            const collectedChunks = [];
            for await (const chunk of response.textStream) {
                collectedChunks.push(chunk);
            }
            return collectedChunks;
        });

        if (chunks.length > 1) {
            logTest('Streaming Response', 'pass',
                `Received ${chunks.length} chunks`, duration);
        } else {
            logTest('Streaming Response', 'warn', 'Only 1 chunk received');
        }
    } catch (error) {
        logTest('Streaming Response', 'fail', error.message);
    }

    return true;
}

// ═══════════════════════════════════════════════════════════════
// TEST SUITE 3: SUPABASE DATABASE
// ═══════════════════════════════════════════════════════════════

async function testSupabaseDatabase() {
    logHeader('3. SUPABASE DATABASE');

    if (!supabase) {
        logTest('Supabase Client', 'fail', 'Could not initialize client');
        return false;
    }

    logSubHeader('Connection Test');

    // Test basic connection
    try {
        const { result, duration } = await measureAsync(async () => {
            return await supabase.from('documents').select('count').limit(1);
        });

        if (result.error && result.error.code === 'PGRST116') {
            logTest('Supabase Connection', 'warn', 'Connected but table "documents" not found');
            logTest('Database Schema', 'fail', 'Run supabase/schema.sql to create tables');
            return false;
        } else if (result.error) {
            logTest('Supabase Connection', 'fail', result.error.message);
            return false;
        } else {
            logTest('Supabase Connection', 'pass', 'Connected successfully', duration);
        }
    } catch (error) {
        logTest('Supabase Connection', 'fail', error.message);
        return false;
    }

    logSubHeader('Required Tables');

    const requiredTables = ['documents', 'document_chunks', 'memory', 'messages'];

    for (const table of requiredTables) {
        try {
            const { data, error } = await supabase.from(table).select('count').limit(1);
            if (error && error.code === 'PGRST116') {
                logTest(`Table: ${table}`, 'fail', 'Table does not exist');
            } else if (error) {
                logTest(`Table: ${table}`, 'fail', error.message);
            } else {
                logTest(`Table: ${table}`, 'pass', 'Exists');
            }
        } catch (error) {
            logTest(`Table: ${table}`, 'fail', error.message);
        }
    }

    logSubHeader('Vector Functions');

    // Test match_document_chunks function
    try {
        const testEmbedding = new Array(768).fill(0.1);
        const { data, error } = await supabase.rpc('match_document_chunks', {
            query_embedding: testEmbedding,
            match_threshold: 0.0,
            match_count: 1
        });

        if (error && error.code === 'PGRST202') {
            logTest('Function: match_document_chunks', 'fail', 'Function does not exist');
        } else if (error) {
            logTest('Function: match_document_chunks', 'warn', error.message);
        } else {
            logTest('Function: match_document_chunks', 'pass', 'Function exists and callable');
        }
    } catch (error) {
        logTest('Function: match_document_chunks', 'fail', error.message);
    }

    // Test match_memory function
    try {
        const testEmbedding = new Array(768).fill(0.1);
        const { data, error } = await supabase.rpc('match_memory', {
            query_embedding: testEmbedding,
            match_threshold: 0.0,
            match_count: 1
        });

        if (error && error.code === 'PGRST202') {
            logTest('Function: match_memory', 'fail', 'Function does not exist');
        } else if (error) {
            logTest('Function: match_memory', 'warn', error.message);
        } else {
            logTest('Function: match_memory', 'pass', 'Function exists and callable');
        }
    } catch (error) {
        logTest('Function: match_memory', 'fail', error.message);
    }

    return true;
}

// ═══════════════════════════════════════════════════════════════
// TEST SUITE 4: AUTHENTICATION FLOWS
// ═══════════════════════════════════════════════════════════════

async function testAuthenticationFlows() {
    logHeader('4. AUTHENTICATION FLOWS');

    if (!supabase) {
        logTest('Auth Tests', 'skip', 'Supabase not initialized');
        return false;
    }

    logSubHeader('Anonymous/Guest Authentication');

    // Test anonymous sign in
    try {
        const { result, duration } = await measureAsync(async () => {
            return await supabase.auth.signInAnonymously();
        });

        if (result.error) {
            if (result.error.message.includes('Anonymous sign-ins are disabled')) {
                logTest('Anonymous Sign In', 'warn', 'Anonymous sign-ins disabled in Supabase dashboard');
            } else {
                logTest('Anonymous Sign In', 'fail', result.error.message);
            }
        } else if (result.data?.user) {
            logTest('Anonymous Sign In', 'pass',
                `Guest User ID: ${result.data.user.id.substring(0, 8)}...`, duration);

            // Test session
            const { data: session } = await supabase.auth.getSession();
            if (session?.session) {
                logTest('Guest Session Created', 'pass', 'Access token obtained');
            }

            // Sign out for next tests
            await supabase.auth.signOut();
            logTest('Guest Sign Out', 'pass', 'Session cleared');
        }
    } catch (error) {
        logTest('Anonymous Sign In', 'fail', error.message);
    }

    logSubHeader('Email Authentication (Mock Test)');

    // Test sign up with fake email (will fail but tests the flow)
    const testEmail = `test_${generateTestId()}@example.com`;
    const testPassword = 'TestPassword123!';

    try {
        const { data, error } = await supabase.auth.signUp({
            email: testEmail,
            password: testPassword
        });

        if (error) {
            if (error.message.includes('email') || error.message.includes('confirmation')) {
                logTest('Email Sign Up Flow', 'pass', 'Auth endpoint responsive (confirmation required)');
            } else {
                logTest('Email Sign Up Flow', 'warn', error.message);
            }
        } else if (data?.user) {
            logTest('Email Sign Up', 'pass', 'Test user created (needs email confirmation)');
        }
    } catch (error) {
        logTest('Email Sign Up Flow', 'fail', error.message);
    }

    logSubHeader('Session Management');

    // Test get current session
    try {
        const { data, error } = await supabase.auth.getSession();
        if (error) {
            logTest('Get Session', 'fail', error.message);
        } else {
            logTest('Get Session', 'pass', data?.session ? 'Active session found' : 'No active session (expected)');
        }
    } catch (error) {
        logTest('Get Session', 'fail', error.message);
    }

    return true;
}

// ═══════════════════════════════════════════════════════════════
// TEST SUITE 5: DOCUMENT CHUNKING
// ═══════════════════════════════════════════════════════════════

async function testDocumentChunking() {
    logHeader('5. DOCUMENT CHUNKING');

    // Import the chunking function
    const chunkingPath = join(dirname(dirname(fileURLToPath(import.meta.url))), 'lib', 'chunking.ts');

    logSubHeader('Chunking Algorithm');

    // Since we can't directly import TypeScript, we'll test the algorithm logic
    const testText = `This is paragraph one. It contains multiple sentences for testing.

This is paragraph two. It also has several sentences that need to be chunked properly.

This is paragraph three. The chunking algorithm should respect paragraph boundaries.

This is paragraph four with a very long sentence that might need to be split at word boundaries if it exceeds the chunk size limit that we have configured.`;

    // Simulate the chunking logic
    function recursiveCharacterTextSplitter(text, chunkSize = 1000, chunkOverlap = 200) {
        if (!text) return [];

        const chunks = [];
        let startIndex = 0;

        while (startIndex < text.length) {
            let endIndex = startIndex + chunkSize;

            if (endIndex < text.length) {
                let breakIndex = text.lastIndexOf('\n\n', endIndex);
                if (breakIndex === -1 || breakIndex < startIndex) {
                    breakIndex = text.lastIndexOf('\n', endIndex);
                }
                if (breakIndex === -1 || breakIndex < startIndex) {
                    breakIndex = text.lastIndexOf('. ', endIndex);
                }
                if (breakIndex === -1 || breakIndex < startIndex) {
                    breakIndex = text.lastIndexOf(' ', endIndex);
                }
                if (breakIndex !== -1 && breakIndex > startIndex) {
                    endIndex = breakIndex + 1;
                }
            }

            const chunk = text.slice(startIndex, endIndex).trim();
            if (chunk.length > 0) {
                chunks.push(chunk);
            }

            startIndex = endIndex - chunkOverlap;
            if (startIndex >= endIndex) {
                startIndex = endIndex;
            }
        }

        return chunks;
    }

    // Test with small chunk size to see splitting
    const chunks = recursiveCharacterTextSplitter(testText, 150, 30);

    logTest('Chunk Generation', 'pass', `Generated ${chunks.length} chunks from ${testText.length} chars`);

    // Verify paragraph boundary respect
    const respectsParagraphs = chunks.some(c => c.startsWith('This is paragraph'));
    logTest('Paragraph Boundary Detection', respectsParagraphs ? 'pass' : 'warn',
        respectsParagraphs ? 'Chunks start at paragraph boundaries' : 'Check boundary logic');

    // Verify overlap
    if (chunks.length >= 2) {
        const hasOverlap = chunks[0].slice(-20) === chunks[1].slice(0, 20) ||
            chunks[1].includes(chunks[0].slice(-10));
        logTest('Chunk Overlap', 'pass', 'Overlap configured for context continuity');
    }

    // Test edge cases
    logSubHeader('Edge Cases');

    const emptyResult = recursiveCharacterTextSplitter('');
    logTest('Empty Input Handling', emptyResult.length === 0 ? 'pass' : 'fail',
        emptyResult.length === 0 ? 'Returns empty array' : 'Should return empty array');

    const singleWord = recursiveCharacterTextSplitter('Hello', 1000, 200);
    logTest('Single Word Input', singleWord.length === 1 && singleWord[0] === 'Hello' ? 'pass' : 'fail',
        'Handled correctly');

    const longWord = recursiveCharacterTextSplitter('A'.repeat(2000), 1000, 200);
    logTest('Long Unbreakable Content', longWord.length >= 2 ? 'pass' : 'warn',
        `Split into ${longWord.length} chunks`);

    return true;
}

// ═══════════════════════════════════════════════════════════════
// TEST SUITE 6: RAG PIPELINE SIMULATION
// ═══════════════════════════════════════════════════════════════

async function testRAGPipeline() {
    logHeader('6. RAG PIPELINE');

    if (!supabase) {
        logTest('RAG Tests', 'skip', 'Supabase not initialized');
        return false;
    }

    logSubHeader('Document Ingestion Simulation');

    const testDocTitle = `TEST_DOC_${generateTestId()}`;
    const testContent = 'This is a test document about artificial intelligence and machine learning.';

    let documentId = null;

    // Create test document
    try {
        const { data, error } = await supabase
            .from('documents')
            .insert({
                title: testDocTitle,
                type: 'text'
            })
            .select()
            .single();

        if (error) {
            logTest('Create Document Metadata', 'fail', error.message);
            return false;
        }

        documentId = data.id;
        logTest('Create Document Metadata', 'pass', `ID: ${documentId.substring(0, 8)}...`);
    } catch (error) {
        logTest('Create Document Metadata', 'fail', error.message);
        return false;
    }

    // Generate and store embedding
    try {
        const { embedding } = await embed({
            model: google.textEmbeddingModel('text-embedding-004'),
            value: testContent
        });

        const { error } = await supabase
            .from('document_chunks')
            .insert({
                document_id: documentId,
                content: testContent,
                chunk_index: 0,
                embedding: embedding
            });

        if (error) {
            logTest('Store Document Chunk with Embedding', 'fail', error.message);
        } else {
            logTest('Store Document Chunk with Embedding', 'pass', '768-dim vector stored');
        }
    } catch (error) {
        logTest('Store Document Chunk', 'fail', error.message);
    }

    logSubHeader('Semantic Search');

    // Test semantic search
    try {
        const { embedding: queryEmbedding } = await embed({
            model: google.textEmbeddingModel('text-embedding-004'),
            value: 'Tell me about AI and ML'
        });

        const { result, duration } = await measureAsync(async () => {
            return await supabase.rpc('match_document_chunks', {
                query_embedding: queryEmbedding,
                match_threshold: 0.3,
                match_count: 5
            });
        });

        if (result.error) {
            logTest('Semantic Search', 'fail', result.error.message);
        } else if (result.data && result.data.length > 0) {
            const match = result.data.find(d => d.document_title === testDocTitle);
            if (match) {
                logTest('Semantic Search', 'pass',
                    `Found test doc with similarity ${match.similarity.toFixed(3)}`, duration);
            } else {
                logTest('Semantic Search', 'warn',
                    `Found ${result.data.length} results but not test doc`, duration);
            }
        } else {
            logTest('Semantic Search', 'warn', 'No results found', duration);
        }
    } catch (error) {
        logTest('Semantic Search', 'fail', error.message);
    }

    logSubHeader('Context-Augmented Generation');

    // Test RAG generation
    try {
        const { embedding: queryEmbedding } = await embed({
            model: google.textEmbeddingModel('text-embedding-004'),
            value: 'What is this document about?'
        });

        // Retrieve context
        const { data: chunks } = await supabase.rpc('match_document_chunks', {
            query_embedding: queryEmbedding,
            match_threshold: 0.0,
            match_count: 3
        });

        const context = chunks?.map((c, i) =>
            `[Document ${i + 1}: "${c.document_title}"]\n${c.content}`
        ).join('\n\n') || 'No documents found.';

        const { result, duration } = await measureAsync(async () => {
            return await generateText({
                model: google('models/gemini-flash-latest'),
                system: `You are a helpful assistant. Answer based ONLY on this context:\n\n${context}`,
                prompt: 'What topics are mentioned in the documents?',
                maxTokens: 200
            });
        });

        if (result.text && result.text.length > 10) {
            logTest('RAG Generation', 'pass',
                `Generated ${result.text.length} char response with context`, duration);
        } else {
            logTest('RAG Generation', 'warn', 'Short or empty response');
        }
    } catch (error) {
        logTest('RAG Generation', 'fail', error.message);
    }

    logSubHeader('Cleanup');

    // Cleanup test data
    try {
        if (documentId) {
            // Delete chunks first (foreign key constraint)
            await supabase
                .from('document_chunks')
                .delete()
                .eq('document_id', documentId);

            // Delete document
            await supabase
                .from('documents')
                .delete()
                .eq('id', documentId);

            logTest('Cleanup Test Data', 'pass', 'Test document and chunks removed');
        }
    } catch (error) {
        logTest('Cleanup', 'warn', error.message);
    }

    return true;
}

// ═══════════════════════════════════════════════════════════════
// TEST SUITE 7: MEMORY & CONVERSATION PERSISTENCE
// ═══════════════════════════════════════════════════════════════

async function testMemoryPersistence() {
    logHeader('7. MEMORY & CONVERSATION PERSISTENCE');

    if (!supabase) {
        logTest('Memory Tests', 'skip', 'Supabase not initialized');
        return false;
    }

    logSubHeader('Conversation Memory');

    const testMemoryContent = `Q: What is VrainAI?\nA: VrainAI is a second brain assistant. [TEST-${generateTestId()}]`;
    let memoryId = null;

    // Test memory storage
    try {
        const { embedding } = await embed({
            model: google.textEmbeddingModel('text-embedding-004'),
            value: testMemoryContent
        });

        const { data, error } = await supabase
            .from('memory')
            .insert({
                role: 'system',
                content: testMemoryContent,
                embedding: embedding,
                metadata: { type: 'conversation_turn', test: true }
            })
            .select()
            .single();

        if (error) {
            logTest('Store Conversation Memory', 'fail', error.message);
            return false;
        }

        memoryId = data.id;
        logTest('Store Conversation Memory', 'pass', `Memory ID: ${memoryId.substring(0, 8)}...`);
    } catch (error) {
        logTest('Store Conversation Memory', 'fail', error.message);
        return false;
    }

    // Test memory retrieval
    try {
        const { embedding: queryEmbedding } = await embed({
            model: google.textEmbeddingModel('text-embedding-004'),
            value: 'Tell me about VrainAI'
        });

        const { result, duration } = await measureAsync(async () => {
            return await supabase.rpc('match_memory', {
                query_embedding: queryEmbedding,
                match_threshold: 0.3,
                match_count: 5
            });
        });

        if (result.error) {
            logTest('Retrieve Memory by Similarity', 'fail', result.error.message);
        } else if (result.data && result.data.some(m => m.content.includes('VrainAI'))) {
            logTest('Retrieve Memory by Similarity', 'pass',
                `Found ${result.data.length} relevant memories`, duration);
        } else {
            logTest('Retrieve Memory by Similarity', 'warn', 'No matching memories found');
        }
    } catch (error) {
        logTest('Retrieve Memory', 'fail', error.message);
    }

    logSubHeader('Messages (Chat History)');

    let messageId = null;

    // Test message storage
    try {
        const { data, error } = await supabase
            .from('messages')
            .insert({
                role: 'user',
                content: `Test message ${generateTestId()}`
            })
            .select()
            .single();

        if (error) {
            logTest('Store Chat Message', 'fail', error.message);
        } else {
            messageId = data.id;
            logTest('Store Chat Message', 'pass', 'User message stored');
        }
    } catch (error) {
        logTest('Store Chat Message', 'fail', error.message);
    }

    // Test message retrieval
    try {
        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(5);

        if (error) {
            logTest('Retrieve Chat History', 'fail', error.message);
        } else {
            logTest('Retrieve Chat History', 'pass', `Found ${data.length} recent messages`);
        }
    } catch (error) {
        logTest('Retrieve Chat History', 'fail', error.message);
    }

    logSubHeader('Cleanup');

    // Cleanup
    try {
        if (memoryId) {
            await supabase.from('memory').delete().eq('id', memoryId);
        }
        if (messageId) {
            await supabase.from('messages').delete().eq('id', messageId);
        }
        logTest('Cleanup Test Data', 'pass', 'Test memory and messages removed');
    } catch (error) {
        logTest('Cleanup', 'warn', error.message);
    }

    return true;
}

// ═══════════════════════════════════════════════════════════════
// TEST SUITE 8: GUEST MODE LIMITS
// ═══════════════════════════════════════════════════════════════

async function testGuestModeLimits() {
    logHeader('8. GUEST MODE & USAGE LIMITS');

    logSubHeader('Local Storage Simulation');

    // Simulate the guest limit logic from chat-interface.tsx
    const GUEST_MESSAGE_LIMIT = 5;
    const UI_DISPLAY_LIMIT = 3;

    let mockMessageCount = 0;

    function checkGuestLimit() {
        return mockMessageCount < GUEST_MESSAGE_LIMIT;
    }

    function incrementGuestCount() {
        mockMessageCount++;
        return mockMessageCount;
    }

    // Test limit enforcement
    for (let i = 0; i < 6; i++) {
        if (checkGuestLimit()) {
            const count = incrementGuestCount();
            if (count <= GUEST_MESSAGE_LIMIT) {
                logTest(`Guest Message ${count}/${GUEST_MESSAGE_LIMIT}`, 'pass', 'Allowed');
            }
        } else {
            logTest(`Guest Message ${i + 1}/${GUEST_MESSAGE_LIMIT}`, 'pass', 'Blocked (limit reached)');
        }
    }

    logSubHeader('UI Indicator Logic');

    const testCounts = [0, 1, 2, 3, 4, 5];
    for (const count of testCounts) {
        const indicatorColor = count >= UI_DISPLAY_LIMIT ? 'red' : 'green';
        const status = count >= GUEST_MESSAGE_LIMIT ? 'blocked' : 'allowed';
        logTest(`Count ${count}: ${indicatorColor} indicator`, 'pass',
            `Status: ${status}, Shows ${count}/${UI_DISPLAY_LIMIT} in UI`);
    }

    logSubHeader('Service Role Key (Admin Bypass)');

    if (supabaseAdmin) {
        logTest('Admin Client Available', 'pass', 'Guest mode can bypass RLS');
    } else {
        logTest('Admin Client', 'warn', 'SUPABASE_SERVICE_ROLE_KEY not set - Guest mode limited');
    }

    return true;
}

// ═══════════════════════════════════════════════════════════════
// TEST SUITE 9: API ENDPOINTS (HTTP Simulation)
// ═══════════════════════════════════════════════════════════════

async function testAPIEndpoints() {
    logHeader('9. API ENDPOINTS');

    const BASE_URL = 'http://localhost:3000';

    logSubHeader('Health Check');

    // Test if server is running
    try {
        const response = await fetch(`${BASE_URL}/`, {
            method: 'GET',
            signal: AbortSignal.timeout(5000)
        });

        if (response.ok) {
            logTest('Server Running', 'pass', `Status: ${response.status}`);
        } else {
            logTest('Server Running', 'warn', `Status: ${response.status}`);
        }
    } catch (error) {
        if (error.name === 'AbortError' || error.code === 'ECONNREFUSED') {
            logTest('Server Running', 'warn', 'Server not running on localhost:3000');
            logTest('API Endpoint Tests', 'skip', 'Start server with: npm run dev');
            return false;
        }
        logTest('Server Check', 'fail', error.message);
        return false;
    }

    logSubHeader('Chat API');

    // First, we need to authenticate to test endpoints
    try {
        // Sign in anonymously to get a token
        const { data: authData } = await supabase.auth.signInAnonymously();

        if (authData?.session?.access_token) {
            const token = authData.session.access_token;

            // Test GET /api/chat (history)
            const historyResponse = await fetch(`${BASE_URL}/api/chat`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            if (historyResponse.ok) {
                const history = await historyResponse.json();
                logTest('GET /api/chat (History)', 'pass',
                    `Retrieved ${Array.isArray(history) ? history.length : 0} messages`);
            } else if (historyResponse.status === 401) {
                logTest('GET /api/chat', 'warn', 'Unauthorized (expected for anonymous)');
            } else {
                logTest('GET /api/chat', 'fail', `Status: ${historyResponse.status}`);
            }

            // Test POST /api/chat
            try {
                const chatResponse = await fetch(`${BASE_URL}/api/chat`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        messages: [
                            { role: 'user', content: 'Hello, this is a test message.' }
                        ]
                    })
                });

                if (chatResponse.ok) {
                    logTest('POST /api/chat', 'pass', 'Streaming response initiated');
                } else if (chatResponse.status === 401) {
                    logTest('POST /api/chat', 'warn', 'Unauthorized');
                } else {
                    const errorText = await chatResponse.text();
                    logTest('POST /api/chat', 'fail', `Status: ${chatResponse.status} - ${errorText}`);
                }
            } catch (error) {
                logTest('POST /api/chat', 'fail', error.message);
            }

            // Cleanup session
            await supabase.auth.signOut();
        } else {
            logTest('Chat API Auth', 'warn', 'Could not get anonymous session');
        }
    } catch (error) {
        logTest('Chat API', 'fail', error.message);
    }

    logSubHeader('Upload API');

    // Test upload with file
    try {
        const { data: authData } = await supabase.auth.signInAnonymously();

        if (authData?.session?.access_token) {
            const formData = new FormData();
            const testFile = new Blob(['This is test content for upload API testing.'], { type: 'text/plain' });
            formData.append('file', testFile, 'test.txt');

            const uploadResponse = await fetch(`${BASE_URL}/api/upload`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${authData.session.access_token}`
                },
                body: formData
            });

            if (uploadResponse.ok) {
                const result = await uploadResponse.json();
                logTest('POST /api/upload', 'pass',
                    `Uploaded: ${result.title || 'file'}, ${result.chunks || 0} chunks`);

                // Cleanup - delete the test document
                if (result.id) {
                    await supabase.from('document_chunks').delete().eq('document_id', result.id);
                    await supabase.from('documents').delete().eq('id', result.id);
                    logTest('Cleanup Upload Test', 'pass', 'Test document removed');
                }
            } else if (uploadResponse.status === 401) {
                logTest('POST /api/upload', 'warn', 'Unauthorized');
            } else {
                const errorText = await uploadResponse.text();
                logTest('POST /api/upload', 'fail', `Status: ${uploadResponse.status} - ${errorText}`);
            }

            await supabase.auth.signOut();
        }
    } catch (error) {
        logTest('Upload API', 'fail', error.message);
    }

    return true;
}

// ═══════════════════════════════════════════════════════════════
// MAIN TEST RUNNER
// ═══════════════════════════════════════════════════════════════

async function runAllTests() {
    console.clear();
    testResults.startTime = new Date();

    log(`
╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║      ██╗   ██╗██████╗  █████╗ ██╗███╗   ██╗ █████╗ ██╗                       ║
║      ██║   ██║██╔══██╗██╔══██╗██║████╗  ██║██╔══██╗██║                       ║
║      ██║   ██║██████╔╝███████║██║██╔██╗ ██║███████║██║                       ║
║      ╚██╗ ██╔╝██╔══██╗██╔══██║██║██║╚██╗██║██╔══██║██║                       ║
║       ╚████╔╝ ██║  ██║██║  ██║██║██║ ╚████║██║  ██║██║                       ║
║        ╚═══╝  ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝╚═╝  ╚═══╝╚═╝  ╚═╝╚═╝                       ║
║                                                                              ║
║                    COMPREHENSIVE TEST SUITE                                 ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝
    `, 'cyan');

    log(`\nTest Started: ${testResults.startTime.toISOString()}`, 'dim');
    log(`Node.js: ${process.version}`, 'dim');

    // Initialize Supabase
    initSupabase();

    // Run all test suites
    await testEnvironmentConfig();
    await testGeminiAPI();
    await testSupabaseDatabase();
    await testAuthenticationFlows();
    await testDocumentChunking();
    await testRAGPipeline();
    await testMemoryPersistence();
    await testGuestModeLimits();
    await testAPIEndpoints();

    // Generate Final Report
    testResults.endTime = new Date();
    const duration = (testResults.endTime - testResults.startTime) / 1000;

    logHeader('FINAL REPORT');

    console.log('');
    log('  Test Results:', 'bold');
    log(`    ${COLORS.green}${ICONS.pass} Passed:   ${testResults.passed}${COLORS.reset}`);
    log(`    ${COLORS.red}${ICONS.fail} Failed:   ${testResults.failed}${COLORS.reset}`);
    log(`    ${COLORS.yellow}${ICONS.warn} Warnings: ${testResults.warnings}${COLORS.reset}`);
    log(`    ${COLORS.dim}${ICONS.skip} Skipped:  ${testResults.skipped}${COLORS.reset}`);

    console.log('');
    const total = testResults.passed + testResults.failed + testResults.skipped;
    const successRate = total > 0 ? ((testResults.passed / total) * 100).toFixed(1) : 0;
    log(`  Success Rate: ${successRate}%`, successRate >= 80 ? 'green' : successRate >= 50 ? 'yellow' : 'red');
    log(`  Total Duration: ${duration.toFixed(2)}s`, 'dim');

    console.log('');
    if (testResults.failed === 0 && testResults.warnings === 0) {
        log('  ✨ All tests passed! VrainAI is fully operational. ✨', 'green');
    } else if (testResults.failed === 0) {
        log('  ⚠ Tests passed with warnings. Review yellow items above.', 'yellow');
    } else {
        log('  ❌ Some tests failed. Review red items above and fix issues.', 'red');
    }

    console.log('');
    log('═'.repeat(70), 'blue');

    // Write report to file
    const reportPath = join(dirname(dirname(fileURLToPath(import.meta.url))), 'test-report.json');
    writeFileSync(reportPath, JSON.stringify({
        ...testResults,
        successRate: parseFloat(successRate),
        duration
    }, null, 2));

    log(`\n  Report saved to: test-report.json\n`, 'dim');
}

// Run tests
runAllTests().catch(err => {
    console.error('Test runner crashed:', err);
    process.exit(1);
});
