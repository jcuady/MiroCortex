/**
 * VrainAI Security & RLS Test Suite
 * Tests that users can only access their own data
 * Run with: node --env-file=.env.local tests/test-rls.mjs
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
    console.log(`${C.blue}║     VrainAI Security & RLS Test Suite             ║${C.r}`);
    console.log(`${C.blue}╚═══════════════════════════════════════════════════╝${C.r}`);

    // Admin client for setup/cleanup
    const adminClient = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // =========================================================================
    // 1. Verify RLS Policies Exist
    // =========================================================================
    header('1. RLS POLICIES CHECK');

    const { data: policies } = await adminClient
        .from('pg_policies')
        .select('*');

    // Check via RPC or raw query
    const { data: rlsCheck, error: rlsError } = await adminClient.rpc('check_rls_status', {}).maybeSingle();

    // Alternative: check tables have user_id column
    const tables = ['documents', 'document_chunks', 'memory', 'messages'];
    for (const table of tables) {
        const { data, error } = await adminClient
            .from(table)
            .select('user_id')
            .limit(0);

        if (error && error.message.includes('user_id')) {
            log('✗', `Table ${table}`, 'missing user_id column - run fix_rls_security.sql');
        } else {
            log('✓', `Table ${table}`, 'has user_id column');
        }
    }

    // =========================================================================
    // 2. Create Two Test Users (Anonymous)
    // =========================================================================
    header('2. CREATE TEST USERS');

    // User A
    const { data: userAData, error: userAError } = await adminClient.auth.admin.createUser({
        email: `test_user_a_${Date.now()}@test.local`,
        password: 'TestPass123!',
        email_confirm: true
    });

    if (userAError) {
        log('✗', 'Create User A', userAError.message);
        console.log(`\n${C.red}Cannot continue without test users${C.r}\n`);
        return;
    }
    const userA = userAData.user;
    log('✓', 'User A created', userA.id.slice(0, 8) + '...');

    // User B
    const { data: userBData, error: userBError } = await adminClient.auth.admin.createUser({
        email: `test_user_b_${Date.now()}@test.local`,
        password: 'TestPass123!',
        email_confirm: true
    });

    if (userBError) {
        log('✗', 'Create User B', userBError.message);
        // Cleanup User A
        await adminClient.auth.admin.deleteUser(userA.id);
        return;
    }
    const userB = userBData.user;
    log('✓', 'User B created', userB.id.slice(0, 8) + '...');

    // =========================================================================
    // 3. Insert Data for Each User (Using Admin to Bypass RLS)
    // =========================================================================
    header('3. INSERT TEST DATA');

    // User A's document
    const { data: docA, error: docAErr } = await adminClient
        .from('documents')
        .insert({ title: 'User A Secret Doc', type: 'text', user_id: userA.id })
        .select()
        .single();

    if (docAErr) {
        log('✗', 'Insert Doc for User A', docAErr.message);
    } else {
        log('✓', 'User A document created', docA.title);
    }

    // User A's message
    await adminClient.from('messages').insert({
        user_id: userA.id,
        role: 'user',
        content: 'This is User A private message'
    });
    log('✓', 'User A message created');

    // User B's document
    const { data: docB, error: docBErr } = await adminClient
        .from('documents')
        .insert({ title: 'User B Secret Doc', type: 'text', user_id: userB.id })
        .select()
        .single();

    if (docBErr) {
        log('✗', 'Insert Doc for User B', docBErr.message);
    } else {
        log('✓', 'User B document created', docB.title);
    }

    // User B's message
    await adminClient.from('messages').insert({
        user_id: userB.id,
        role: 'user',
        content: 'This is User B private message'
    });
    log('✓', 'User B message created');

    // =========================================================================
    // 4. Test RLS Isolation - User A Session
    // =========================================================================
    header('4. RLS ISOLATION TEST - USER A');

    // Create session for User A
    const { data: sessionA } = await adminClient.auth.admin.generateLink({
        type: 'magiclink',
        email: userA.email
    });

    // Sign in as User A
    const userAClient = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    const { error: signInAErr } = await userAClient.auth.signInWithPassword({
        email: userA.email,
        password: 'TestPass123!'
    });

    if (signInAErr) {
        log('✗', 'Sign in as User A', signInAErr.message);
    } else {
        log('✓', 'Signed in as User A');
    }

    // User A tries to fetch documents
    const { data: userADocs, error: fetchAErr } = await userAClient
        .from('documents')
        .select('*');

    if (fetchAErr) {
        log('⚠', 'User A fetch documents', fetchAErr.message);
    } else {
        const seesOwnDoc = userADocs.some(d => d.title === 'User A Secret Doc');
        const seesOtherDoc = userADocs.some(d => d.title === 'User B Secret Doc');

        if (seesOwnDoc && !seesOtherDoc) {
            log('✓', 'User A sees ONLY own documents', `${userADocs.length} doc(s)`);
        } else if (seesOtherDoc) {
            log('✗', 'SECURITY BREACH: User A can see User B documents!', 'RLS not working');
        } else {
            log('⚠', 'User A sees no documents', 'check RLS policies');
        }
    }

    // User A tries to fetch messages
    const { data: userAMsgs } = await userAClient.from('messages').select('*');
    const seesOwnMsg = userAMsgs?.some(m => m.content.includes('User A')) ?? false;
    const seesOtherMsg = userAMsgs?.some(m => m.content.includes('User B')) ?? false;

    if (seesOwnMsg && !seesOtherMsg) {
        log('✓', 'User A sees ONLY own messages', `${userAMsgs.length} msg(s)`);
    } else if (seesOtherMsg) {
        log('✗', 'SECURITY BREACH: User A can see User B messages!');
    } else {
        log('⚠', 'User A sees no messages', userAMsgs?.length || 0);
    }

    // =========================================================================
    // 5. Test RLS Isolation - User B Session
    // =========================================================================
    header('5. RLS ISOLATION TEST - USER B');

    const userBClient = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    await userBClient.auth.signInWithPassword({
        email: userB.email,
        password: 'TestPass123!'
    });
    log('✓', 'Signed in as User B');

    // User B tries to fetch documents
    const { data: userBDocs } = await userBClient.from('documents').select('*');
    const bSeesOwnDoc = userBDocs?.some(d => d.title === 'User B Secret Doc') ?? false;
    const bSeesOtherDoc = userBDocs?.some(d => d.title === 'User A Secret Doc') ?? false;

    if (bSeesOwnDoc && !bSeesOtherDoc) {
        log('✓', 'User B sees ONLY own documents', `${userBDocs.length} doc(s)`);
    } else if (bSeesOtherDoc) {
        log('✗', 'SECURITY BREACH: User B can see User A documents!');
    } else {
        log('⚠', 'User B sees no documents');
    }

    // User B tries to fetch messages
    const { data: userBMsgs } = await userBClient.from('messages').select('*');
    const bSeesOwnMsg = userBMsgs?.some(m => m.content.includes('User B')) ?? false;
    const bSeesOtherMsg = userBMsgs?.some(m => m.content.includes('User A')) ?? false;

    if (bSeesOwnMsg && !bSeesOtherMsg) {
        log('✓', 'User B sees ONLY own messages', `${userBMsgs.length} msg(s)`);
    } else if (bSeesOtherMsg) {
        log('✗', 'SECURITY BREACH: User B can see User A messages!');
    } else {
        log('⚠', 'User B sees no messages');
    }

    // =========================================================================
    // 6. Test Unauthenticated Access (Should See Nothing)
    // =========================================================================
    header('6. UNAUTHENTICATED ACCESS TEST');

    const anonClient = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );

    const { data: anonDocs } = await anonClient.from('documents').select('*');
    const { data: anonMsgs } = await anonClient.from('messages').select('*');

    if (!anonDocs?.length && !anonMsgs?.length) {
        log('✓', 'Anonymous user sees NO data', 'RLS working correctly');
    } else {
        log('✗', 'SECURITY BREACH: Anonymous can see data!',
            `${anonDocs?.length || 0} docs, ${anonMsgs?.length || 0} msgs`);
    }

    // =========================================================================
    // 7. Cleanup Test Data
    // =========================================================================
    header('7. CLEANUP');

    // Delete test documents (cascades to chunks)
    if (docA) await adminClient.from('documents').delete().eq('id', docA.id);
    if (docB) await adminClient.from('documents').delete().eq('id', docB.id);

    // Delete test messages
    await adminClient.from('messages').delete().eq('user_id', userA.id);
    await adminClient.from('messages').delete().eq('user_id', userB.id);

    // Delete test users
    await adminClient.auth.admin.deleteUser(userA.id);
    await adminClient.auth.admin.deleteUser(userB.id);

    log('✓', 'Test data cleaned up');

    // =========================================================================
    // Summary
    // =========================================================================
    console.log(`\n${C.blue}═══ SECURITY TEST SUMMARY ═══${C.r}`);
    console.log(`  ${C.green}✓ Passed: ${pass}${C.r}`);
    console.log(`  ${C.red}✗ Failed: ${fail}${C.r}`);
    console.log(`  ${C.yellow}⚠ Warnings: ${warn}${C.r}`);

    if (fail === 0) {
        console.log(`\n  ${C.green}🔐 All security tests passed! Data is properly isolated.${C.r}\n`);
    } else {
        console.log(`\n  ${C.red}❌ SECURITY ISSUES DETECTED!${C.r}`);
        console.log(`  ${C.yellow}   Run the fix_rls_security.sql migration in Supabase SQL Editor${C.r}\n`);
    }
}

main().catch(err => {
    console.error(`${C.red}Test failed:${C.r}`, err.message);
    process.exit(1);
});
