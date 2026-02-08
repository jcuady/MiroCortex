#!/usr/bin/env node

/**
 * VrainAi Configuration Test Script
 * Tests both Google Gemini API and Supabase connections
 */

require('dotenv').config({ path: '.env.local' });

const RED = '\x1b[31m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const BLUE = '\x1b[34m';
const RESET = '\x1b[0m';

console.log(`${BLUE}╔════════════════════════════════════════╗${RESET}`);
console.log(`${BLUE}║   VrainAi Configuration Test Suite    ║${RESET}`);
console.log(`${BLUE}╚════════════════════════════════════════╝${RESET}\n`);

async function testGeminiAPI() {
    console.log(`${YELLOW}[1/3] Testing Google Gemini API...${RESET}`);

    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    if (!apiKey) {
        console.log(`${RED}❌ GOOGLE_GENERATIVE_AI_API_KEY is not set${RESET}\n`);
        return false;
    }

    console.log(`${GREEN}✓ API Key found: ${apiKey.substring(0, 20)}...${RESET}`);

    try {
        // Test Gemini API with a simple request
        const { google } = await import('@ai-sdk/google');
        const { generateText } = await import('ai');

        const { text } = await generateText({
            model: google('models/gemini-flash-latest'),
            prompt: 'Say "Hello from VrainAI test!" in exactly 5 words.',
            maxTokens: 20
        });

        console.log(`${GREEN}✓ Gemini API Response: "${text}"${RESET}\n`);
        return true;
    } catch (error) {
        console.log(`${RED}❌ Gemini API Error: ${error.message}${RESET}\n`);
        return false;
    }
}

async function testSupabase() {
    console.log(`${YELLOW}[2/3] Testing Supabase Connection...${RESET}`);

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
        console.log(`${RED}❌ Supabase credentials missing${RESET}\n`);
        return false;
    }

    console.log(`${GREEN}✓ Supabase URL: ${url}${RESET}`);
    console.log(`${GREEN}✓ Anon Key: ${key.substring(0, 30)}...${RESET}`);

    try {
        const { createClient } = await import('@supabase/supabase-js');
        const supabase = createClient(url, key);

        // Test connection by checking tables
        const { data, error } = await supabase
            .from('documents')
            .select('count')
            .limit(1);

        if (error && error.code === 'PGRST116') {
            // Table doesn't exist - need to run migrations
            console.log(`${YELLOW}⚠ Database tables not set up yet${RESET}`);
            console.log(`${YELLOW}  Run: psql < supabase/schema.sql${RESET}\n`);
            return 'needs_setup';
        } else if (error) {
            throw error;
        }

        console.log(`${GREEN}✓ Supabase connected successfully!${RESET}\n`);
        return true;
    } catch (error) {
        console.log(`${RED}❌ Supabase Error: ${error.message}${RESET}\n`);
        return false;
    }
}

async function testEmbedding() {
    console.log(`${YELLOW}[3/3] Testing Embedding Generation...${RESET}`);

    try {
        const { google } = await import('@ai-sdk/google');
        const { embed } = await import('ai');

        const { embedding } = await embed({
            model: google.textEmbeddingModel('text-embedding-004'),
            value: 'Test embedding for VrainAI configuration'
        });

        console.log(`${GREEN}✓ Embedding generated (${embedding.length} dimensions)${RESET}`);
        console.log(`${GREEN}✓ First 5 values: [${embedding.slice(0, 5).map(v => v.toFixed(4)).join(', ')}...]${RESET}\n`);
        return true;
    } catch (error) {
        console.log(`${RED}❌ Embedding Error: ${error.message}${RESET}\n`);
        return false;
    }
}

async function runTests() {
    const results = {
        gemini: await testGeminiAPI(),
        supabase: await testSupabase(),
        embedding: await testEmbedding()
    };

    console.log(`${BLUE}═══════════════════════════════════════${RESET}`);
    console.log(`${BLUE}           Test Results Summary         ${RESET}`);
    console.log(`${BLUE}═══════════════════════════════════════${RESET}`);

    console.log(`Gemini API:        ${results.gemini ? GREEN + '✓ PASSED' : RED + '✗ FAILED'}${RESET}`);
    console.log(`Supabase:          ${results.supabase === true ? GREEN + '✓ PASSED' : results.supabase === 'needs_setup' ? YELLOW + '⚠ SETUP NEEDED' : RED + '✗ FAILED'}${RESET}`);
    console.log(`Embeddings:        ${results.embedding ? GREEN + '✓ PASSED' : RED + '✗ FAILED'}${RESET}`);

    const allPassed = results.gemini && (results.supabase === true || results.supabase === 'needs_setup') && results.embedding;

    console.log(`\n${allPassed ? GREEN + '✓ Configuration is ready!' : RED + '✗ Some tests failed - check errors above'}${RESET}`);

    if (results.supabase === 'needs_setup') {
        console.log(`\n${YELLOW}⚠ Next Step: Set up your database tables${RESET}`);
        console.log(`${YELLOW}Run the schema from: supabase/schema.sql${RESET}`);
    }

    console.log('');
}

runTests().catch(console.error);
