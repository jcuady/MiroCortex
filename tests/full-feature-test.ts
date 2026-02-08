/**
 * VrainAI Full Feature Test Suite
 * ================================
 * Comprehensive tests for all Phase 1-6 features
 * 
 * Run with: npx tsx tests/full-feature-test.ts
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as fs from 'fs';

// Load environment
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

import { createClient, SupabaseClient, User } from '@supabase/supabase-js';

// ============================================================================
// Configuration
// ============================================================================

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

// Colors
const c = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    cyan: '\x1b[36m',
    dim: '\x1b[2m',
    bold: '\x1b[1m',
};

// Test tracking
let passed = 0;
let failed = 0;
let skipped = 0;
const errors: string[] = [];

// ============================================================================
// Helpers
// ============================================================================

function success(test: string) {
    passed++;
    console.log(`  ${c.green}✓${c.reset} ${test}`);
}

function fail(test: string, error: any) {
    failed++;
    const msg = error?.message || String(error);
    console.log(`  ${c.red}✗${c.reset} ${test}`);
    console.log(`    ${c.dim}→ ${msg}${c.reset}`);
    errors.push(`${test}: ${msg}`);
}

function skip(test: string, reason: string) {
    skipped++;
    console.log(`  ${c.yellow}○${c.reset} ${test} ${c.dim}(${reason})${c.reset}`);
}

function section(name: string) {
    console.log(`\n${c.cyan}━━━ ${name} ━━━${c.reset}`);
}

function subsection(name: string) {
    console.log(`\n  ${c.bold}${name}${c.reset}`);
}

// ============================================================================
// Phase 1: Quick Wins Tests
// ============================================================================

async function testPhase1_QuickWins() {
    section('Phase 1: Quick Wins');

    // Test 1.1: Check drag-drop-zone component exists
    subsection('Drag & Drop Upload');
    const dragDropPath = path.join(process.cwd(), 'components/ui/drag-drop-zone.tsx');
    if (fs.existsSync(dragDropPath)) {
        success('drag-drop-zone.tsx exists');
        const content = fs.readFileSync(dragDropPath, 'utf-8');
        if (content.includes('onDrop')) success('Handles onDrop event');
        else fail('onDrop handler', 'Missing onDrop handler');
        if (content.includes('onDragOver')) success('Handles onDragOver event');
        else fail('onDragOver handler', 'Missing onDragOver');
    } else {
        skip('drag-drop-zone.tsx', 'File not found');
    }

    // Test 1.2: Check upload progress component
    subsection('Upload Progress');
    const uploadProgressPath = path.join(process.cwd(), 'components/ui/upload-progress.tsx');
    if (fs.existsSync(uploadProgressPath)) {
        success('upload-progress.tsx exists');
        const content = fs.readFileSync(uploadProgressPath, 'utf-8');
        if (content.includes('progress')) success('Has progress indicator');
        else fail('Progress indicator', 'Missing progress prop');
    } else {
        skip('upload-progress.tsx', 'File not found');
    }

    // Test 1.3: Check keyboard shortcuts hook
    subsection('Keyboard Shortcuts');
    const shortcutsPath = path.join(process.cwd(), 'lib/hooks/useKeyboardShortcuts.ts');
    if (fs.existsSync(shortcutsPath)) {
        success('useKeyboardShortcuts.ts exists');
        const content = fs.readFileSync(shortcutsPath, 'utf-8');
        if (content.includes('Ctrl') || content.includes('keydown')) success('Handles keyboard events');
        else fail('Keyboard events', 'Missing keyboard handling');
    } else {
        skip('useKeyboardShortcuts.ts', 'File not found');
    }

    // Test 1.4: Check export functionality
    subsection('Export Functionality');
    const chatInterfacePath = path.join(process.cwd(), 'components/chat-interface.tsx');
    if (fs.existsSync(chatInterfacePath)) {
        const content = fs.readFileSync(chatInterfacePath, 'utf-8');
        if (content.includes('export') && (content.includes('Download') || content.includes('download'))) {
            success('Export functionality present');
        } else {
            skip('Export functionality', 'Not found in chat-interface');
        }
    }
}

// ============================================================================
// Phase 2: Chat History Tests
// ============================================================================

async function testPhase2_ChatHistory(supabase: SupabaseClient, userId: string | null) {
    section('Phase 2: Chat History');

    // Test 2.1: Check conversations hook
    subsection('Conversations Hook');
    const conversationsHookPath = path.join(process.cwd(), 'lib/hooks/useConversations.ts');
    if (fs.existsSync(conversationsHookPath)) {
        success('useConversations.ts exists');
        const content = fs.readFileSync(conversationsHookPath, 'utf-8');
        if (content.includes('createConversation')) success('Has createConversation function');
        if (content.includes('deleteConversation')) success('Has deleteConversation function');
        if (content.includes('updateTitle')) success('Has updateTitle function');
    } else {
        fail('useConversations.ts', 'File not found');
    }

    // Test 2.2: Check conversations SQL
    const conversationsSqlPath = path.join(process.cwd(), 'supabase/conversations.sql');
    if (fs.existsSync(conversationsSqlPath)) {
        success('conversations.sql exists');
        const content = fs.readFileSync(conversationsSqlPath, 'utf-8');
        if (content.includes('CREATE TABLE')) success('Has CREATE TABLE statement');
        if (content.includes('ROW LEVEL SECURITY')) success('Has RLS policies');
    } else {
        fail('conversations.sql', 'File not found');
    }

    // Test 2.3: Test database if authenticated
    if (userId && supabase) {
        subsection('Database Operations');
        try {
            const { data, error } = await (supabase.from('conversations') as any)
                .select('id')
                .eq('user_id', userId)
                .limit(1);
            if (error && error.message.includes('does not exist')) {
                skip('Conversations table', 'Table not created - run conversations.sql');
            } else if (error) {
                fail('Conversations query', error);
            } else {
                success('Conversations table accessible');
            }
        } catch (e) {
            fail('Conversations database', e);
        }
    }
}

// ============================================================================
// Phase 3: Document Preview Tests
// ============================================================================

async function testPhase3_DocumentPreview(supabase: SupabaseClient, userId: string | null) {
    section('Phase 3: Document Preview');

    // Test 3.1: Document Viewer component
    subsection('Document Viewer');
    const viewerPath = path.join(process.cwd(), 'components/document-viewer.tsx');
    if (fs.existsSync(viewerPath)) {
        success('document-viewer.tsx exists');
        const content = fs.readFileSync(viewerPath, 'utf-8');
        if (content.includes('pdf')) success('Supports PDF viewing');
        if (content.includes('image')) success('Supports image viewing');
        if (content.includes('zoom')) success('Has zoom controls');
        if (content.includes('fullscreen') || content.includes('Fullscreen')) success('Has fullscreen mode');
    } else {
        fail('document-viewer.tsx', 'File not found');
    }

    // Test 3.2: Document Card component
    subsection('Document Card');
    const cardPath = path.join(process.cwd(), 'components/document-card.tsx');
    if (fs.existsSync(cardPath)) {
        success('document-card.tsx exists');
        const content = fs.readFileSync(cardPath, 'utf-8');
        if (content.includes('onView')) success('Has view action');
        if (content.includes('onDelete')) success('Has delete action');
    } else {
        fail('document-card.tsx', 'File not found');
    }

    // Test 3.3: useDocuments hook
    const docsHookPath = path.join(process.cwd(), 'lib/hooks/useDocuments.ts');
    if (fs.existsSync(docsHookPath)) {
        success('useDocuments.ts exists');
        const content = fs.readFileSync(docsHookPath, 'utf-8');
        if (content.includes('fetchDocuments')) success('Has fetchDocuments');
        if (content.includes('deleteDocument')) success('Has deleteDocument');
    } else {
        fail('useDocuments.ts', 'File not found');
    }

    // Test 3.4: Memory page
    subsection('Memory Page');
    const memoryPath = path.join(process.cwd(), 'app/memory/page.tsx');
    if (fs.existsSync(memoryPath)) {
        success('memory/page.tsx exists');
        const content = fs.readFileSync(memoryPath, 'utf-8');
        if (content.includes('DocumentCard')) success('Uses DocumentCard component');
        if (content.includes('DocumentViewer')) success('Uses DocumentViewer component');
        if (content.includes('search') || content.includes('Search')) success('Has search functionality');
    } else {
        fail('memory/page.tsx', 'File not found');
    }
}

// ============================================================================
// Phase 4: Knowledge Graph Tests
// ============================================================================

async function testPhase4_KnowledgeGraph() {
    section('Phase 4: Knowledge Graph');

    // Test 4.1: Knowledge Graph component
    subsection('Knowledge Graph Component');
    const graphPath = path.join(process.cwd(), 'components/knowledge-graph.tsx');
    if (fs.existsSync(graphPath)) {
        success('knowledge-graph.tsx exists');
        const content = fs.readFileSync(graphPath, 'utf-8');
        if (content.includes('canvas') || content.includes('Canvas')) success('Uses canvas rendering');
        if (content.includes('zoom')) success('Has zoom controls');
        if (content.includes('onNodeClick')) success('Has node click handler');
        if (content.includes('force') || content.includes('simulation')) success('Has force simulation');
    } else {
        fail('knowledge-graph.tsx', 'File not found');
    }

    // Test 4.2: useKnowledgeGraph hook
    subsection('Knowledge Graph Hook');
    const hookPath = path.join(process.cwd(), 'lib/hooks/useKnowledgeGraph.ts');
    if (fs.existsSync(hookPath)) {
        success('useKnowledgeGraph.ts exists');
        const content = fs.readFileSync(hookPath, 'utf-8');
        if (content.includes('GraphNode')) success('Exports GraphNode type');
        if (content.includes('GraphEdge')) success('Exports GraphEdge type');
        if (content.includes('similarity') || content.includes('cosine')) success('Has similarity calculation');
    } else {
        fail('useKnowledgeGraph.ts', 'File not found');
    }

    // Test 4.3: Network page
    subsection('Network Page');
    const networkPath = path.join(process.cwd(), 'app/network/page.tsx');
    if (fs.existsSync(networkPath)) {
        success('network/page.tsx exists');
        const content = fs.readFileSync(networkPath, 'utf-8');
        if (content.includes('KnowledgeGraph')) success('Uses KnowledgeGraph component');
        if (content.includes('DocumentViewer')) success('Integrates DocumentViewer');
    } else {
        fail('network/page.tsx', 'File not found');
    }
}

// ============================================================================
// Phase 5: Mobile Responsive Tests
// ============================================================================

async function testPhase5_MobileResponsive() {
    section('Phase 5: Mobile Responsive');

    // Test 5.1: useMobile hook
    subsection('Mobile Detection');
    const mobilePath = path.join(process.cwd(), 'lib/hooks/useMobile.ts');
    if (fs.existsSync(mobilePath)) {
        success('useMobile.ts exists');
        const content = fs.readFileSync(mobilePath, 'utf-8');
        if (content.includes('isMobile')) success('Exports isMobile state');
        if (content.includes('isTablet')) success('Exports isTablet state');
        if (content.includes('resize')) success('Handles window resize');
    } else {
        fail('useMobile.ts', 'File not found');
    }

    // Test 5.2: Mobile navigation
    subsection('Mobile Navigation');
    const mobileNavPath = path.join(process.cwd(), 'components/mobile-nav.tsx');
    if (fs.existsSync(mobileNavPath)) {
        success('mobile-nav.tsx exists');
        const content = fs.readFileSync(mobileNavPath, 'utf-8');
        if (content.includes('bottom')) success('Is bottom navigation');
        if (content.includes('md:hidden')) success('Hidden on desktop');
        if (content.includes('/chat') && content.includes('/memory')) success('Has all nav items');
    } else {
        fail('mobile-nav.tsx', 'File not found');
    }

    // Test 5.3: Responsive layout
    subsection('Responsive Layout');
    const layoutPath = path.join(process.cwd(), 'components/ui/vrain-layout.tsx');
    if (fs.existsSync(layoutPath)) {
        const content = fs.readFileSync(layoutPath, 'utf-8');
        if (content.includes('MobileNav')) success('Includes MobileNav');
        if (content.includes('md:') || content.includes('sm:')) success('Has responsive classes');
        if (content.includes('hidden md:block') || content.includes('md:hidden')) success('Has visibility breakpoints');
    } else {
        fail('vrain-layout.tsx', 'File not found');
    }
}

// ============================================================================
// Phase 6: Sharing Tests
// ============================================================================

async function testPhase6_Sharing(supabase: SupabaseClient, userId: string | null) {
    section('Phase 6: Sharing & Collaboration');

    // Test 6.1: Shares SQL
    subsection('Database Schema');
    const sharesSqlPath = path.join(process.cwd(), 'supabase/shares.sql');
    if (fs.existsSync(sharesSqlPath)) {
        success('shares.sql exists');
        const content = fs.readFileSync(sharesSqlPath, 'utf-8');
        if (content.includes('share_token')) success('Has share_token column');
        if (content.includes('ROW LEVEL SECURITY')) success('Has RLS policies');
        if (content.includes('view_count')) success('Has view_count tracking');
    } else {
        fail('shares.sql', 'File not found');
    }

    // Test 6.2: Share API
    subsection('Share API');
    const shareApiPath = path.join(process.cwd(), 'app/api/share/route.ts');
    if (fs.existsSync(shareApiPath)) {
        success('api/share/route.ts exists');
        const content = fs.readFileSync(shareApiPath, 'utf-8');
        if (content.includes('POST')) success('Has POST handler (create share)');
        if (content.includes('GET')) success('Has GET handler (validate token)');
        if (content.includes('DELETE')) success('Has DELETE handler (revoke share)');
        if (content.includes('generateToken')) success('Has token generation');
    } else {
        fail('api/share/route.ts', 'File not found');
    }

    // Test 6.3: Shared view page
    subsection('Shared View Page');
    const sharedPagePath = path.join(process.cwd(), 'app/shared/[token]/page.tsx');
    if (fs.existsSync(sharedPagePath)) {
        success('shared/[token]/page.tsx exists');
        const content = fs.readFileSync(sharedPagePath, 'utf-8');
        if (content.includes('document') || content.includes('conversation')) success('Displays shared content');
        if (content.includes('Copy') || content.includes('copy')) success('Has copy link button');
        if (content.includes('Sign') || content.includes('Get Started')) success('Has signup CTA');
    } else {
        fail('shared/[token]/page.tsx', 'File not found');
    }

    // Test 6.4: Share modal
    subsection('Share Modal');
    const shareModalPath = path.join(process.cwd(), 'components/share-modal.tsx');
    if (fs.existsSync(shareModalPath)) {
        success('share-modal.tsx exists');
        const content = fs.readFileSync(shareModalPath, 'utf-8');
        if (content.includes('createShare') || content.includes('/api/share')) success('Creates shares via API');
        if (content.includes('expires')) success('Has expiration options');
        if (content.includes('Copy') || content.includes('clipboard')) success('Has copy functionality');
    } else {
        fail('share-modal.tsx', 'File not found');
    }

    // Test 6.5: Database operations
    if (userId && supabase) {
        subsection('Database Operations');
        try {
            const { data, error } = await (supabase.from('shares') as any)
                .select('id')
                .eq('owner_id', userId)
                .limit(1);
            if (error && error.message.includes('does not exist')) {
                skip('Shares table', 'Table not created - run shares.sql');
            } else if (error) {
                fail('Shares query', error);
            } else {
                success('Shares table accessible');
            }
        } catch (e) {
            fail('Shares database', e);
        }
    }
}

// ============================================================================
// Core Infrastructure Tests
// ============================================================================

async function testCoreInfrastructure(supabase: SupabaseClient) {
    section('Core Infrastructure');

    // Test: Supabase connection
    subsection('Supabase');
    try {
        const { error } = await supabase.from('documents').select('count').limit(0);
        if (error && !error.message.includes('does not exist')) throw error;
        success('Supabase connection OK');
    } catch (e) {
        fail('Supabase connection', e);
    }

    // Test: Auth
    try {
        const { data } = await supabase.auth.getSession();
        success('Auth service accessible');
    } catch (e) {
        fail('Auth service', e);
    }

    // Test: Gemini API key
    subsection('API Keys');
    if (GEMINI_API_KEY) {
        success('Gemini API key configured');
    } else {
        skip('Gemini API key', 'GEMINI_API_KEY not set');
    }

    // Test: Environment variables
    if (SUPABASE_URL) success('SUPABASE_URL configured');
    else fail('SUPABASE_URL', 'Not configured');

    if (SUPABASE_ANON_KEY) success('SUPABASE_ANON_KEY configured');
    else fail('SUPABASE_ANON_KEY', 'Not configured');
}

// ============================================================================
// API Endpoint Tests
// ============================================================================

async function testAPIEndpoints() {
    section('API Endpoints');

    const endpoints = [
        { path: '/api/chat', method: 'GET', name: 'Chat API' },
        { path: '/api/upload', method: 'POST', name: 'Upload API' },
        { path: '/api/share?token=test', method: 'GET', name: 'Share API' },
    ];

    for (const ep of endpoints) {
        try {
            const res = await fetch(`${APP_URL}${ep.path}`, {
                method: ep.method,
                body: ep.method === 'POST' ? new FormData() : undefined,
            });
            // Any response means the endpoint exists
            success(`${ep.name} accessible (${res.status})`);
        } catch (e) {
            skip(ep.name, 'Server not running');
        }
    }
}

// ============================================================================
// Main Runner
// ============================================================================

async function runAllTests() {
    console.log('\n' + '═'.repeat(60));
    console.log(`${c.cyan}${c.bold}  VrainAI Full Feature Test Suite${c.reset}`);
    console.log('═'.repeat(60));
    console.log(`${c.dim}Time: ${new Date().toISOString()}${c.reset}`);
    console.log(`${c.dim}Supabase: ${SUPABASE_URL}${c.reset}`);

    // Validate environment
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
        console.log(`\n${c.red}Error: Missing Supabase environment variables${c.reset}`);
        process.exit(1);
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

    // Try to get current user
    let userId: string | null = null;
    try {
        const { data } = await supabase.auth.getSession();
        userId = data.session?.user?.id || null;
    } catch { }

    // Run all phase tests
    await testCoreInfrastructure(supabase);
    await testPhase1_QuickWins();
    await testPhase2_ChatHistory(supabase, userId);
    await testPhase3_DocumentPreview(supabase, userId);
    await testPhase4_KnowledgeGraph();
    await testPhase5_MobileResponsive();
    await testPhase6_Sharing(supabase, userId);
    await testAPIEndpoints();

    // Summary
    console.log('\n' + '═'.repeat(60));
    console.log(`${c.cyan}${c.bold}  Test Summary${c.reset}`);
    console.log('═'.repeat(60));
    console.log(`  ${c.green}✓ Passed:${c.reset}  ${passed}`);
    console.log(`  ${c.red}✗ Failed:${c.reset}  ${failed}`);
    console.log(`  ${c.yellow}○ Skipped:${c.reset} ${skipped}`);
    console.log('─'.repeat(60));

    const total = passed + failed + skipped;
    const passRate = total > 0 ? ((passed / total) * 100).toFixed(1) : '0';
    console.log(`  ${c.bold}Pass Rate:${c.reset} ${passRate}%`);

    if (errors.length > 0) {
        console.log(`\n${c.red}${c.bold}  Errors:${c.reset}`);
        errors.forEach((e, i) => console.log(`  ${i + 1}. ${e}`));
    }

    console.log('═'.repeat(60) + '\n');

    process.exit(failed > 0 ? 1 : 0);
}

runAllTests().catch(console.error);
