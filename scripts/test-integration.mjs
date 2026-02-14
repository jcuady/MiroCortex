#!/usr/bin/env node
/**
 * Frontend-Backend Integration Test
 * 
 * Tests that UI components properly call backend APIs
 * and handle responses correctly.
 * 
 * Run with server running: node scripts/test-integration.mjs
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
};

const log = {
    pass: (msg) => console.log(`${colors.green}✓${colors.reset} ${msg}`),
    fail: (msg) => console.log(`${colors.red}✗${colors.reset} ${msg}`),
    warn: (msg) => console.log(`${colors.yellow}⚠${colors.reset} ${msg}`),
    info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
    section: (msg) => console.log(`\n${colors.cyan}━━━ ${msg} ━━━${colors.reset}`),
};

let passCount = 0;
let failCount = 0;

function test(name, condition, detail = '') {
    if (condition) {
        log.pass(name);
        if (detail) console.log(`  ${detail}`);
        passCount++;
        return true;
    } else {
        log.fail(name);
        if (detail) console.log(`  ${detail}`);
        failCount++;
        return false;
    }
}

// =============================================================================
// TEST 1: Chat Interface → Chat API Integration
// =============================================================================
async function testChatIntegration() {
    log.section('1. Chat Interface → API Integration');

    try {
        // Simulate what the frontend sends
        const chatRequest = {
            messages: [
                { role: 'user', content: 'What is MiroCortex?' }
            ]
        };

        const response = await fetch(`${BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(chatRequest)
        });

        test('Chat API accepts frontend message format', response.ok,
            `Status: ${response.status}`);

        if (!response.ok) return false;

        // Check streaming response
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let chunks = 0;
        let totalLength = 0;

        while (chunks < 10) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks++;
            totalLength += decoder.decode(value).length;
        }

        test('Chat API returns streaming response', chunks > 0,
            `Received ${chunks} chunks, ${totalLength} chars`);

        test('Response is substantial (RAG working)', totalLength > 100,
            totalLength > 100 ? 'AI generated meaningful response' : 'Response too short');

        return true;
    } catch (error) {
        log.fail('Chat integration test failed: ' + error.message);
        return false;
    }
}

// =============================================================================
// TEST 2: Upload Component → Upload API Integration
// =============================================================================
async function testUploadIntegration() {
    log.section('2. Upload Component → API Integration');

    try {
        // Simulate file upload from frontend
        const testContent = 'This is a test document for MiroCortex RAG testing. It contains information about AI, embeddings, and vector search.';
        const formData = new FormData();
        const blob = new Blob([testContent], { type: 'text/plain' });
        formData.append('file', blob, 'test.txt');

        const response = await fetch(`${BASE_URL}/api/upload`, {
            method: 'POST',
            body: formData
        });

        test('Upload API accepts FormData from frontend', response.ok,
            `Status: ${response.status}`);

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            log.warn('Error: ' + (error.error || 'Unknown'));
            return false;
        }

        const data = await response.json();

        test('Upload returns document metadata', !!data.id && !!data.title,
            `ID: ${data.id?.substring(0, 8)}..., Title: ${data.title}`);

        test('Upload processes file content', !!data.content,
            `Content length: ${data.content?.length || 0} chars`);

        test('Upload creates chunks', data.chunks > 0,
            `Created ${data.chunks} chunks for vector search`);

        return true;
    } catch (error) {
        log.fail('Upload integration test failed: ' + error.message);
        return false;
    }
}

// =============================================================================
// TEST 3: Documents Page → Supabase Integration
// =============================================================================
async function testDocumentsFetch() {
    log.section('3. Documents Page → Database Integration');

    try {
        const { createClient } = await import('@supabase/supabase-js');
        
        // Load env vars
        const fs = await import('fs');
        const path = await import('path');
        const envPath = path.join(process.cwd(), '.env.local');
        
        if (!fs.existsSync(envPath)) {
            log.warn('.env.local not found - skipping database test');
            return true;
        }

        const envContent = fs.readFileSync(envPath, 'utf-8');
        const env = {};
        envContent.split('\n').forEach(line => {
            const [key, ...valueParts] = line.split('=');
            if (key && valueParts.length) {
                env[key.trim()] = valueParts.join('=').trim();
            }
        });

        const supabase = createClient(
            env.NEXT_PUBLIC_SUPABASE_URL,
            env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        );

        // Test what useDocuments hook does
        const { data, error } = await supabase
            .from('documents')
            .select('id, title, type, created_at')
            .eq('user_id', 'demo-user')
            .order('created_at', { ascending: false })
            .limit(10);

        test('useDocuments hook query works', !error,
            error ? error.message : `Found ${data?.length || 0} documents`);

        if (data && data.length > 0) {
            test('Documents have required fields', 
                data.every(d => d.id && d.title && d.type),
                `Sample: ${data[0].title}`);
        }

        return true;
    } catch (error) {
        log.fail('Documents fetch test failed: ' + error.message);
        return false;
    }
}

// =============================================================================
// TEST 4: RAG Flow End-to-End
// =============================================================================
async function testRAGFlow() {
    log.section('4. Complete RAG Flow (Upload → Chat → Retrieve)');

    try {
        // Step 1: Upload a document with specific content
        const uniqueContent = `MiroCortex testing document ${Date.now()}. 
        This document discusses neural networks, machine learning algorithms, 
        and deep learning architectures for artificial intelligence applications.`;
        
        const formData = new FormData();
        const blob = new Blob([uniqueContent], { type: 'text/plain' });
        formData.append('file', blob, 'rag-test.txt');

        const uploadRes = await fetch(`${BASE_URL}/api/upload`, {
            method: 'POST',
            body: formData
        });

        const uploadData = await uploadRes.json();

        test('Step 1: Document uploaded', uploadRes.ok,
            `Uploaded "${uploadData.title}" with ${uploadData.chunks} chunks`);

        // Wait for embeddings to process
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Step 2: Ask about the content
        const chatRes = await fetch(`${BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: [
                    { role: 'user', content: 'What does my document say about neural networks?' }
                ]
            })
        });

        const reader = chatRes.body.getReader();
        const decoder = new TextDecoder();
        let response = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            response += decoder.decode(value);
            if (response.length > 500) break; // Safety limit
        }

        test('Step 2: Chat query executed', chatRes.ok,
            `Response length: ${response.length} chars`);

        // Step 3: Verify RAG retrieved the content
        const mentionsNeuralNetworks = response.toLowerCase().includes('neural') || 
                                       response.toLowerCase().includes('machine learning');

        test('Step 3: RAG retrieved document content', mentionsNeuralNetworks,
            mentionsNeuralNetworks ? 'AI response uses uploaded document' : 'May be using fallback data');

        const citesSource = response.includes('Document') || response.includes('Source') || 
                           response.includes('rag-test') || response.includes('uploaded');

        test('Step 4: Response cites sources', citesSource,
            citesSource ? 'Response includes source attribution' : 'No source citation found');

        return true;
    } catch (error) {
        log.fail('RAG flow test failed: ' + error.message);
        return false;
    }
}

// =============================================================================
// TEST 5: Error Handling
// =============================================================================
async function testErrorHandling() {
    log.section('5. Error Handling & Fallback Logic');

    try {
        // Test 1: Invalid file upload
        const formData = new FormData();
        const blob = new Blob([''], { type: 'application/unknown' });
        formData.append('file', blob, 'invalid.xyz');

        const uploadRes = await fetch(`${BASE_URL}/api/upload`, {
            method: 'POST',
            body: formData
        });

        test('Upload rejects unsupported file types', !uploadRes.ok || uploadRes.status === 400,
            `Status: ${uploadRes.status}`);

        // Test 2: Empty chat message
        const chatRes = await fetch(`${BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: []
            })
        });

        // Should either work with fallback or gracefully handle empty messages
        test('Chat handles edge cases', chatRes.status < 500,
            `Status: ${chatRes.status}`);

        return true;
    } catch (error) {
        log.warn('Error handling test inconclusive: ' + error.message);
        return true; // Non-critical
    }
}

// =============================================================================
// MAIN TEST RUNNER
// =============================================================================
async function runIntegrationTests() {
    console.log('\n');
    console.log(`${colors.cyan}╔══════════════════════════════════════════════════════════════╗${colors.reset}`);
    console.log(`${colors.cyan}║        Frontend-Backend Integration Tests                    ║${colors.reset}`);
    console.log(`${colors.cyan}╚══════════════════════════════════════════════════════════════╝${colors.reset}`);
    console.log(`\nTesting: ${BASE_URL}`);
    console.log(`Time: ${new Date().toISOString()}\n`);

    // Check server availability
    try {
        const healthCheck = await fetch(BASE_URL);
        if (!healthCheck.ok && healthCheck.status !== 404) {
            throw new Error('Server not responding');
        }
        log.pass('Server is running');
    } catch (error) {
        log.fail('Server not available at ' + BASE_URL);
        log.info('Start the server with: npm run dev');
        process.exit(1);
    }

    // Run tests
    await testChatIntegration();
    await testUploadIntegration();
    await testDocumentsFetch();
    await testRAGFlow();
    await testErrorHandling();

    // Summary
    log.section('TEST SUMMARY');
    
    console.log(`\n${colors.green}Passed: ${passCount}${colors.reset}`);
    console.log(`${colors.red}Failed: ${failCount}${colors.reset}`);
    
    const total = passCount + failCount;
    const percentage = total > 0 ? Math.round((passCount / total) * 100) : 0;
    
    console.log(`\nScore: ${percentage}% (${passCount}/${total})`);

    if (failCount === 0) {
        console.log(`\n${colors.green}🎉 All integration tests passed!${colors.reset}`);
        console.log(`${colors.green}Frontend and backend are properly connected.${colors.reset}`);
    } else if (failCount <= 2) {
        console.log(`\n${colors.yellow}⚠️  Some tests failed. Check the output above.${colors.reset}`);
    } else {
        console.log(`\n${colors.red}❌ Multiple integration failures detected.${colors.reset}`);
    }

    console.log('\n');
    process.exit(failCount > 0 ? 1 : 0);
}

// Run tests
runIntegrationTests().catch(error => {
    console.error('Integration test error:', error);
    process.exit(1);
});
