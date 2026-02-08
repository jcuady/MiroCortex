/**
 * VrainAI Complete Test Suite
 * Tests: Environment, Gemini, Database, RLS, Vector Functions
 * Run with: node --env-file=.env.local tests/test-all.mjs
 */

import { google } from '@ai-sdk/google';
import { generateText, embed } from 'ai';
import { createClient } from '@supabase/supabase-js';

const C = {
    r: '\x1b[0m', red: '\x1b[31m', green: '\x1b[32m',
    yellow: '\x1b[33m', blue: '\x1b[34m', cyan: '\x1b[36m', dim: '\x1b[2m'
};

let pass = 0, fail = 0, warn = 0;

function log(icon, msg, detail = '') {
    const color = icon === '✓' ? C.green : icon === '✗' ? C.red : C.yellow;
    console.log(`  ${color}${icon}${C.r} ${msg}${detail ? C.dim + ' - ' + detail + C.r : ''}`);
    if (icon === '✓') pass++; else if (icon === '✗') fail++; else warn++;
}

function header(title) {
    console.log(`\n${C.cyan}═══ ${title} ═══${C.r}`);
}

async function main() {
    console.log(`\n${C.blue}╔═══════════════════════════════════════════════════╗${C.r}`);
    console.log(`${C.blue}║       VrainAI Complete Test Suite                 ║${C.r}`);
    console.log(`${C.blue}╚═══════════════════════════════════════════════════╝${C.r}`);

    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    // =========================================================================
    // 1. Environment
    // =========================================================================
    header('1. ENVIRONMENT');
    process.env.GOOGLE_GENERATIVE_AI_API_KEY
        ? log('✓', 'Gemini API Key', 'configured')
        : log('✗', 'Gemini API Key', 'missing!');
    process.env.NEXT_PUBLIC_SUPABASE_URL
        ? log('✓', 'Supabase URL', process.env.NEXT_PUBLIC_SUPABASE_URL)
        : log('✗', 'Supabase URL', 'missing!');
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        ? log('✓', 'Supabase Key', 'configured')
        : log('✗', 'Supabase Key', 'missing!');

    // =========================================================================
    // 2. Gemini API
    // =========================================================================
    header('2. GEMINI API');
    try {
        const { text } = await generateText({
            model: google('models/gemini-flash-latest'),
            prompt: 'Say "OK"',
            maxTokens: 5
        });
        log('✓', 'Text Generation', `"${text.trim()}"`);
    } catch (e) { log('✗', 'Text Generation', e.message); }

    try {
        const { embedding } = await embed({
            model: google.textEmbeddingModel('text-embedding-004'),
            value: 'test'
        });
        log('✓', 'Embedding (768-dim)', `${embedding.length} dimensions`);
    } catch (e) { log('✗', 'Embedding', e.message); }

    // =========================================================================
    // 3. Database Tables
    // =========================================================================
    header('3. DATABASE');
    const tables = ['documents', 'document_chunks', 'memory', 'messages'];
    for (const t of tables) {
        const { error } = await supabase.from(t).select('count').limit(0);
        error ? log('✗', `Table: ${t}`, error.message) : log('✓', `Table: ${t}`);
    }

    // =========================================================================
    // 4. User ID Columns (RLS Requirement)
    // =========================================================================
    header('4. USER_ID COLUMNS (RLS)');
    for (const t of tables) {
        const { error } = await supabase.from(t).select('user_id').limit(0);
        if (error && error.message.includes('user_id')) {
            log('✗', `${t}.user_id`, 'MISSING - run fix_rls_security.sql!');
        } else if (error) {
            log('⚠', `${t}.user_id`, error.message);
        } else {
            log('✓', `${t}.user_id`, 'exists');
        }
    }

    // =========================================================================
    // 5. Vector Functions
    // =========================================================================
    header('5. VECTOR FUNCTIONS');
    const testVec = new Array(768).fill(0.01);

    const { error: e1 } = await supabase.rpc('match_document_chunks', {
        query_embedding: testVec, match_threshold: 0, match_count: 1
    });
    e1 ? log('✗', 'match_document_chunks', e1.message) : log('✓', 'match_document_chunks');

    const { error: e2 } = await supabase.rpc('match_memory', {
        query_embedding: testVec, match_threshold: 0, match_count: 1
    });
    e2 ? log('✗', 'match_memory', e2.message) : log('✓', 'match_memory');

    // =========================================================================
    // 6. Authentication
    // =========================================================================
    header('6. AUTHENTICATION');
    const { data: anonData, error: anonErr } = await supabase.auth.signInAnonymously();
    if (anonErr) {
        anonErr.message.includes('disabled')
            ? log('⚠', 'Anonymous Auth', 'disabled in dashboard')
            : log('✗', 'Anonymous Auth', anonErr.message);
    } else {
        log('✓', 'Anonymous Auth', `user: ${anonData.user.id.slice(0, 8)}...`);
    }

    // =========================================================================
    // 7. RLS Protection Test (Unauthenticated)
    // =========================================================================
    header('7. RLS PROTECTION TEST');

    // Sign out to test unauthenticated access
    await supabase.auth.signOut();

    const freshClient = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    const { data: anonDocs } = await freshClient.from('documents').select('*');
    const { data: anonMsgs } = await freshClient.from('messages').select('*');

    if (!anonDocs?.length && !anonMsgs?.length) {
        log('✓', 'Unauthenticated access blocked', 'RLS working');
    } else if (anonDocs?.length > 0 || anonMsgs?.length > 0) {
        log('✗', 'SECURITY ISSUE', `can see ${anonDocs?.length || 0} docs, ${anonMsgs?.length || 0} msgs without auth!`);
    } else {
        log('✓', 'No data accessible without auth');
    }

    // =========================================================================
    // 8. Server Check
    // =========================================================================
    header('8. SERVER');
    try {
        const res = await fetch('http://localhost:3000/', { signal: AbortSignal.timeout(3000) });
        res.ok ? log('✓', 'Dev Server', 'running on port 3000') : log('⚠', 'Dev Server', `status ${res.status}`);
    } catch {
        log('⚠', 'Dev Server', 'not running (start with npm run dev)');
    }

    // =========================================================================
    // Summary
    // =========================================================================
    console.log(`\n${C.blue}═══ SUMMARY ═══${C.r}`);
    console.log(`  ${C.green}✓ Passed: ${pass}${C.r}`);
    console.log(`  ${C.red}✗ Failed: ${fail}${C.r}`);
    console.log(`  ${C.yellow}⚠ Warnings: ${warn}${C.r}`);

    const total = pass + fail;
    const rate = total > 0 ? ((pass / total) * 100).toFixed(0) : 0;
    console.log(`\n  Success Rate: ${rate}%`);

    if (fail === 0) {
        console.log(`\n  ${C.green}✨ All tests passed!${C.r}\n`);
    } else {
        console.log(`\n  ${C.red}❌ Fix failed tests above${C.r}\n`);
    }
}

main().catch(e => console.error(e.message));
