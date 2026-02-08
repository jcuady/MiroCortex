/**
 * VrainAI Comprehensive Test Suite
 * ================================
 * Tests all backend and frontend functions including Supabase operations
 * 
 * Run with: npx tsx tests/comprehensive-test.ts
 * 
 * Prerequisites:
 * - .env.local with NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
 * - Supabase tables created (documents, document_chunks, messages, conversations, shares)
 * - A test user created in Supabase Auth
 */

import * as dotenv from 'dotenv';
import * as path from 'path';

// Load .env.local specifically
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

import { createClient, SupabaseClient, User } from '@supabase/supabase-js';

// ============================================================================
// Configuration
// ============================================================================

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const TEST_EMAIL = process.env.TEST_USER_EMAIL || 'test@example.com';
const TEST_PASSWORD = process.env.TEST_USER_PASSWORD || 'testpassword123';

// Terminal colors
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m',
    dim: '\x1b[2m',
};

// Test results tracking
let passed = 0;
let failed = 0;
let skipped = 0;

// ============================================================================
// Helper Functions
// ============================================================================

function log(message: string) {
    console.log(message);
}

function success(testName: string) {
    passed++;
    console.log(`  ${colors.green}✓${colors.reset} ${testName}`);
}

function fail(testName: string, error: any) {
    failed++;
    console.log(`  ${colors.red}✗${colors.reset} ${testName}`);
    console.log(`    ${colors.dim}Error: ${error?.message || error}${colors.reset}`);
}

function skip(testName: string, reason: string) {
    skipped++;
    console.log(`  ${colors.yellow}○${colors.reset} ${testName} - ${colors.dim}${reason}${colors.reset}`);
}

function section(name: string) {
    console.log(`\n${colors.cyan}━━━ ${name} ━━━${colors.reset}`);
}

// ============================================================================
// Test Supabase Connection
// ============================================================================

async function testSupabaseConnection(supabase: SupabaseClient) {
    section('Supabase Connection Tests');

    try {
        // Test 1: Basic connection
        const { data, error } = await supabase.from('documents').select('count').limit(0);
        if (error && !error.message.includes('does not exist')) throw error;
        success('Supabase connection established');
    } catch (error) {
        fail('Supabase connection', error);
    }

    try {
        // Test 2: Auth service
        const { data: session } = await supabase.auth.getSession();
        success('Auth service accessible');
    } catch (error) {
        fail('Auth service', error);
    }
}

// ============================================================================
// Test Authentication
// ============================================================================

async function testAuthentication(supabase: SupabaseClient): Promise<User | null> {
    section('Authentication Tests');
    let user: User | null = null;

    try {
        // Test: Sign in with test user
        const { data, error } = await supabase.auth.signInWithPassword({
            email: TEST_EMAIL,
            password: TEST_PASSWORD,
        });

        if (error) {
            if (error.message.includes('Invalid login credentials')) {
                skip('User sign-in', `Test user not found. Create with email: ${TEST_EMAIL}`);

                // Try to create the user
                const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
                    email: TEST_EMAIL,
                    password: TEST_PASSWORD,
                });

                if (signUpError) {
                    skip('User creation', signUpError.message);
                } else if (signUpData.user) {
                    success('Test user created (check email for confirmation)');
                    user = signUpData.user;
                }
            } else {
                throw error;
            }
        } else {
            success('User sign-in successful');
            user = data.user;
        }
    } catch (error) {
        fail('Authentication', error);
    }

    if (user) {
        try {
            // Test: Get user info
            const { data, error } = await supabase.auth.getUser();
            if (error) throw error;
            success(`User info retrieved: ${data.user?.email}`);
        } catch (error) {
            fail('Get user info', error);
        }
    }

    return user;
}

// ============================================================================
// Test Documents Table
// ============================================================================

async function testDocuments(supabase: SupabaseClient, userId: string): Promise<string | null> {
    section('Documents Table Tests');
    let documentId: string | null = null;

    try {
        // Test: Create document
        const { data, error } = await supabase
            .from('documents')
            .insert({
                user_id: userId,
                title: 'Test Document',
                content: 'This is a test document created by the test suite.',
                type: 'text',
                metadata: { test: true, timestamp: new Date().toISOString() }
            })
            .select()
            .single();

        if (error) throw error;
        documentId = data.id;
        success(`Document created: ${documentId}`);
    } catch (error) {
        fail('Create document', error);
    }

    if (documentId) {
        try {
            // Test: Read document
            const { data, error } = await supabase
                .from('documents')
                .select('*')
                .eq('id', documentId)
                .single();

            if (error) throw error;
            if (data.title !== 'Test Document') throw new Error('Title mismatch');
            success('Document read successfully');
        } catch (error) {
            fail('Read document', error);
        }

        try {
            // Test: Update document
            const { error } = await supabase
                .from('documents')
                .update({ title: 'Updated Test Document' })
                .eq('id', documentId);

            if (error) throw error;
            success('Document updated');
        } catch (error) {
            fail('Update document', error);
        }

        try {
            // Test: List user documents
            const { data, error } = await supabase
                .from('documents')
                .select('id, title, created_at')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            success(`Listed ${data.length} document(s)`);
        } catch (error) {
            fail('List documents', error);
        }
    }

    return documentId;
}

// ============================================================================
// Test Document Chunks Table
// ============================================================================

async function testDocumentChunks(supabase: SupabaseClient, userId: string, documentId: string) {
    section('Document Chunks Table Tests');

    let chunkId: string | null = null;

    try {
        // Test: Create chunk (without embedding for simplicity)
        const { data, error } = await supabase
            .from('document_chunks')
            .insert({
                document_id: documentId,
                user_id: userId,
                chunk_index: 0,
                content: 'This is a test chunk.',
                token_count: 5
            })
            .select()
            .single();

        if (error) throw error;
        chunkId = data.id;
        success(`Chunk created: ${chunkId}`);
    } catch (error) {
        fail('Create chunk', error);
    }

    if (chunkId) {
        try {
            // Test: Read chunks for document
            const { data, error } = await supabase
                .from('document_chunks')
                .select('*')
                .eq('document_id', documentId)
                .order('chunk_index');

            if (error) throw error;
            success(`Found ${data.length} chunk(s) for document`);
        } catch (error) {
            fail('Read chunks', error);
        }
    }

    return chunkId;
}

// ============================================================================
// Test Conversations Table
// ============================================================================

async function testConversations(supabase: SupabaseClient, userId: string): Promise<string | null> {
    section('Conversations Table Tests');
    let conversationId: string | null = null;

    try {
        // Test: Create conversation
        const { data, error } = await supabase
            .from('conversations')
            .insert({
                user_id: userId,
                title: 'Test Conversation',
                metadata: { test: true }
            })
            .select()
            .single();

        if (error) throw error;
        conversationId = data.id;
        success(`Conversation created: ${conversationId}`);
    } catch (error) {
        if ((error as any)?.message?.includes('does not exist')) {
            skip('Create conversation', 'Table not found - run conversations.sql first');
        } else {
            fail('Create conversation', error);
        }
    }

    if (conversationId) {
        try {
            // Test: Read conversation
            const { data, error } = await supabase
                .from('conversations')
                .select('*')
                .eq('id', conversationId)
                .single();

            if (error) throw error;
            success('Conversation read successfully');
        } catch (error) {
            fail('Read conversation', error);
        }

        try {
            // Test: Update conversation title
            const { error } = await supabase
                .from('conversations')
                .update({ title: 'Updated Test Conversation' })
                .eq('id', conversationId);

            if (error) throw error;
            success('Conversation title updated');
        } catch (error) {
            fail('Update conversation', error);
        }

        try {
            // Test: List conversations
            const { data, error } = await supabase
                .from('conversations')
                .select('id, title, created_at, updated_at')
                .eq('user_id', userId)
                .order('updated_at', { ascending: false });

            if (error) throw error;
            success(`Listed ${data.length} conversation(s)`);
        } catch (error) {
            fail('List conversations', error);
        }
    }

    return conversationId;
}

// ============================================================================
// Test Messages Table
// ============================================================================

async function testMessages(supabase: SupabaseClient, userId: string, conversationId: string | null) {
    section('Messages Table Tests');
    let messageId: string | null = null;

    try {
        // Test: Create user message
        const { data, error } = await supabase
            .from('messages')
            .insert({
                user_id: userId,
                conversation_id: conversationId,
                role: 'user',
                content: 'Hello, this is a test message!'
            })
            .select()
            .single();

        if (error) throw error;
        messageId = data.id;
        success(`User message created: ${messageId}`);
    } catch (error) {
        fail('Create user message', error);
    }

    try {
        // Test: Create assistant message
        const { data, error } = await supabase
            .from('messages')
            .insert({
                user_id: userId,
                conversation_id: conversationId,
                role: 'assistant',
                content: 'Hello! This is a test response.',
                metadata: { model: 'test' }
            })
            .select()
            .single();

        if (error) throw error;
        success('Assistant message created');
    } catch (error) {
        fail('Create assistant message', error);
    }

    if (conversationId) {
        try {
            // Test: List messages in conversation
            const { data, error } = await supabase
                .from('messages')
                .select('id, role, content, created_at')
                .eq('conversation_id', conversationId)
                .order('created_at');

            if (error) throw error;
            success(`Listed ${data.length} message(s) in conversation`);
        } catch (error) {
            fail('List conversation messages', error);
        }
    }

    return messageId;
}

// ============================================================================
// Test Shares Table
// ============================================================================

async function testShares(supabase: SupabaseClient, userId: string, documentId: string | null): Promise<string | null> {
    section('Shares Table Tests');
    let shareId: string | null = null;
    let shareToken: string | null = null;

    if (!documentId) {
        skip('Share tests', 'No document ID available');
        return null;
    }

    try {
        // Generate random token
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        shareToken = Array.from({ length: 10 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');

        // Test: Create share
        const { data, error } = await supabase
            .from('shares')
            .insert({
                owner_id: userId,
                resource_type: 'document',
                resource_id: documentId,
                share_token: shareToken,
                title: 'Test Shared Document',
                permission: 'view'
            })
            .select()
            .single();

        if (error) throw error;
        shareId = data.id;
        success(`Share created: ${shareId} (token: ${shareToken})`);
    } catch (error) {
        if ((error as any)?.message?.includes('does not exist')) {
            skip('Create share', 'Table not found - run shares.sql first');
        } else {
            fail('Create share', error);
        }
    }

    if (shareId && shareToken) {
        try {
            // Test: Read share by token
            const { data, error } = await supabase
                .from('shares')
                .select('*')
                .eq('share_token', shareToken)
                .single();

            if (error) throw error;
            success('Share retrieved by token');
        } catch (error) {
            fail('Read share', error);
        }

        try {
            // Test: Update share
            const { error } = await supabase
                .from('shares')
                .update({ view_count: 1 })
                .eq('id', shareId);

            if (error) throw error;
            success('Share view count updated');
        } catch (error) {
            fail('Update share', error);
        }

        try {
            // Test: List user shares
            const { data, error } = await supabase
                .from('shares')
                .select('id, resource_type, share_token, view_count, created_at')
                .eq('owner_id', userId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            success(`Listed ${data.length} share(s)`);
        } catch (error) {
            fail('List shares', error);
        }
    }

    return shareId;
}

// ============================================================================
// Test RLS (Row Level Security)
// ============================================================================

async function testRLS(supabase: SupabaseClient, userId: string) {
    section('Row Level Security Tests');

    try {
        // Test: Can only see own documents
        const { data, error } = await supabase
            .from('documents')
            .select('id, user_id')
            .limit(10);

        if (error) throw error;

        const allOwned = data.every(doc => doc.user_id === userId);
        if (allOwned) {
            success('RLS: Documents filtered to owner only');
        } else {
            fail('RLS: Documents', 'Seeing documents from other users');
        }
    } catch (error) {
        fail('RLS documents check', error);
    }

    try {
        // Test: Can only see own messages
        const { data, error } = await supabase
            .from('messages')
            .select('id, user_id')
            .limit(10);

        if (error) throw error;

        const allOwned = data.every(msg => msg.user_id === userId);
        if (allOwned) {
            success('RLS: Messages filtered to owner only');
        } else {
            fail('RLS: Messages', 'Seeing messages from other users');
        }
    } catch (error) {
        fail('RLS messages check', error);
    }
}

// ============================================================================
// Cleanup Test Data
// ============================================================================

async function cleanup(
    supabase: SupabaseClient,
    documentId: string | null,
    conversationId: string | null,
    shareId: string | null
) {
    section('Cleanup');

    if (shareId) {
        try {
            await supabase.from('shares').delete().eq('id', shareId);
            success('Share deleted');
        } catch (error) {
            fail('Delete share', error);
        }
    }

    if (documentId) {
        try {
            // Delete chunks first (cascade should handle this, but just in case)
            await supabase.from('document_chunks').delete().eq('document_id', documentId);
            await supabase.from('documents').delete().eq('id', documentId);
            success('Document and chunks deleted');
        } catch (error) {
            fail('Delete document', error);
        }
    }

    if (conversationId) {
        try {
            // Delete messages first
            await supabase.from('messages').delete().eq('conversation_id', conversationId);
            await supabase.from('conversations').delete().eq('id', conversationId);
            success('Conversation and messages deleted');
        } catch (error) {
            fail('Delete conversation', error);
        }
    }
}

// ============================================================================
// Test API Endpoints (Frontend-Backend Integration)
// ============================================================================

async function testAPIEndpoints() {
    section('API Endpoint Tests');

    const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    try {
        // Test: Health check via chat endpoint
        const res = await fetch(`${BASE_URL}/api/chat`, {
            method: 'GET',
        });

        if (res.ok || res.status === 401) {
            success(`Chat API accessible (status: ${res.status})`);
        } else {
            fail('Chat API', `Unexpected status: ${res.status}`);
        }
    } catch (error) {
        skip('Chat API', 'Server not running or unreachable');
    }

    try {
        // Test: Upload endpoint
        const res = await fetch(`${BASE_URL}/api/upload`, {
            method: 'POST',
            body: new FormData(), // Empty form data
        });

        if (res.status === 400 || res.status === 401 || res.status === 200) {
            success(`Upload API accessible (status: ${res.status})`);
        } else {
            fail('Upload API', `Unexpected status: ${res.status}`);
        }
    } catch (error) {
        skip('Upload API', 'Server not running or unreachable');
    }

    try {
        // Test: Share endpoint
        const res = await fetch(`${BASE_URL}/api/share?token=test`, {
            method: 'GET',
        });

        if (res.status === 404 || res.status === 200) {
            success(`Share API accessible (status: ${res.status})`);
        } else {
            fail('Share API', `Unexpected status: ${res.status}`);
        }
    } catch (error) {
        skip('Share API', 'Server not running or unreachable');
    }
}

// ============================================================================
// Main Test Runner
// ============================================================================

async function runTests() {
    console.log('\n' + '='.repeat(60));
    console.log(`${colors.cyan}  VrainAI Comprehensive Test Suite${colors.reset}`);
    console.log('='.repeat(60));

    // Validate environment
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        console.log(`\n${colors.red}Error: Missing environment variables${colors.reset}`);
        console.log('Required: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY');
        process.exit(1);
    }

    console.log(`\n${colors.dim}Supabase URL: ${SUPABASE_URL}${colors.reset}`);
    console.log(`${colors.dim}Test User: ${TEST_EMAIL}${colors.reset}`);

    // Create Supabase client
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    // Run tests
    await testSupabaseConnection(supabase);

    const user = await testAuthentication(supabase);

    if (user) {
        const documentId = await testDocuments(supabase, user.id);

        if (documentId) {
            await testDocumentChunks(supabase, user.id, documentId);
        }

        const conversationId = await testConversations(supabase, user.id);
        await testMessages(supabase, user.id, conversationId);

        const shareId = await testShares(supabase, user.id, documentId);

        await testRLS(supabase, user.id);

        // Cleanup test data
        await cleanup(supabase, documentId, conversationId, shareId);
    } else {
        skip('Database tests', 'No authenticated user');
    }

    // Test API endpoints
    await testAPIEndpoints();

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log(`  ${colors.cyan}Test Summary${colors.reset}`);
    console.log('='.repeat(60));
    console.log(`  ${colors.green}✓ Passed:${colors.reset}  ${passed}`);
    console.log(`  ${colors.red}✗ Failed:${colors.reset}  ${failed}`);
    console.log(`  ${colors.yellow}○ Skipped:${colors.reset} ${skipped}`);
    console.log('='.repeat(60) + '\n');

    // Exit with appropriate code
    process.exit(failed > 0 ? 1 : 0);
}

// Run
runTests().catch(console.error);
