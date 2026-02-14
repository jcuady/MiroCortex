/**
 * VrainAI Flashcards Feature Test Script
 * ========================================
 * Tests all flashcard API endpoints against the running dev server.
 *
 * Prerequisites:
 *   1. Run the flashcards.sql migration in Supabase
 *   2. Start the dev server: npm run dev
 *   3. Have a valid user session (sign in via the app first)
 *
 * Usage:
 *   npx tsx scripts/test-flashcards.ts
 *
 * The script uses the Supabase anon key to authenticate as a test user.
 */

import 'dotenv/config';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// ─── Test Configuration ─────────────────────────────────────────────
const TEST_EMAIL = process.env.TEST_EMAIL || '';
const TEST_PASSWORD = process.env.TEST_PASSWORD || '';

// ─── Helpers ─────────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
let skipped = 0;
const results: { name: string; status: 'PASS' | 'FAIL' | 'SKIP'; detail?: string }[] = [];

function log(icon: string, msg: string) {
    console.log(`  ${icon}  ${msg}`);
}

function pass(name: string) {
    passed++;
    results.push({ name, status: 'PASS' });
    log('✅', `${name}`);
}

function fail(name: string, detail: string) {
    failed++;
    results.push({ name, status: 'FAIL', detail });
    log('❌', `${name} — ${detail}`);
}

function skip(name: string, reason: string) {
    skipped++;
    results.push({ name, status: 'SKIP', detail: reason });
    log('⏭️', `${name} — ${reason}`);
}

async function getAuthToken(): Promise<string | null> {
    if (!TEST_EMAIL || !TEST_PASSWORD) {
        return null;
    }

    try {
        const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                apikey: SUPABASE_ANON_KEY,
            },
            body: JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
        });

        if (!res.ok) return null;
        const data = await res.json();
        return data.access_token || null;
    } catch {
        return null;
    }
}

// ─── Tests ───────────────────────────────────────────────────────────

async function testHealthCheck() {
    const name = 'Server is running';
    try {
        const res = await fetch(BASE_URL);
        if (res.ok || res.status === 307 || res.status === 308) {
            pass(name);
        } else {
            fail(name, `Status: ${res.status}`);
        }
    } catch (err: any) {
        fail(name, `Cannot connect to ${BASE_URL} — is the dev server running?`);
    }
}

async function testFlashcardsEndpoint_Unauthorized() {
    const name = 'GET /api/flashcards — Unauthorized (no token)';
    try {
        const res = await fetch(`${BASE_URL}/api/flashcards`);
        if (res.status === 401) {
            pass(name);
        } else {
            fail(name, `Expected 401, got ${res.status}`);
        }
    } catch (err: any) {
        fail(name, err.message);
    }
}

async function testFlashcardsEndpoint_POST_Unauthorized() {
    const name = 'POST /api/flashcards — Unauthorized (no token)';
    try {
        const res = await fetch(`${BASE_URL}/api/flashcards`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: 'test', answer: 'test' }),
        });
        if (res.status === 401) {
            pass(name);
        } else {
            fail(name, `Expected 401, got ${res.status}`);
        }
    } catch (err: any) {
        fail(name, err.message);
    }
}

async function testFlashcardsEndpoint_DELETE_Unauthorized() {
    const name = 'DELETE /api/flashcards — Unauthorized (no token)';
    try {
        const res = await fetch(`${BASE_URL}/api/flashcards?id=test`, {
            method: 'DELETE',
        });
        if (res.status === 401) {
            pass(name);
        } else {
            fail(name, `Expected 401, got ${res.status}`);
        }
    } catch (err: any) {
        fail(name, err.message);
    }
}

async function testGenerateEndpoint_Unauthorized() {
    const name = 'POST /api/flashcards/generate — Unauthorized (no token)';
    try {
        const res = await fetch(`${BASE_URL}/api/flashcards/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ document_id: 'test' }),
        });
        if (res.status === 401) {
            pass(name);
        } else {
            fail(name, `Expected 401, got ${res.status}`);
        }
    } catch (err: any) {
        fail(name, err.message);
    }
}

async function testFlashcardsEndpoint_POST_Validation(token: string) {
    const name = 'POST /api/flashcards — Validation (missing fields)';
    try {
        const res = await fetch(`${BASE_URL}/api/flashcards`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ question: '' }),
        });
        if (res.status === 400) {
            pass(name);
        } else {
            fail(name, `Expected 400, got ${res.status}`);
        }
    } catch (err: any) {
        fail(name, err.message);
    }
}

async function testGenerateEndpoint_Validation(token: string) {
    const name = 'POST /api/flashcards/generate — Validation (missing document_id)';
    try {
        const res = await fetch(`${BASE_URL}/api/flashcards/generate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({}),
        });
        if (res.status === 400) {
            pass(name);
        } else {
            fail(name, `Expected 400, got ${res.status}`);
        }
    } catch (err: any) {
        fail(name, err.message);
    }
}

async function testFlashcardsCRUD(token: string): Promise<string | null> {
    // CREATE
    const createName = 'POST /api/flashcards — Create flashcard';
    let cardId: string | null = null;
    try {
        const res = await fetch(`${BASE_URL}/api/flashcards`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                question: '[TEST] What is VrainAI?',
                answer: '[TEST] An AI-powered knowledge management platform.',
                difficulty: 2,
            }),
        });

        if (res.ok) {
            const data = await res.json();
            if (data.flashcard && data.flashcard.id) {
                cardId = data.flashcard.id;
                pass(createName);
            } else {
                fail(createName, 'Response missing flashcard.id');
            }
        } else {
            const err = await res.text();
            fail(createName, `Status: ${res.status} — ${err}`);
        }
    } catch (err: any) {
        fail(createName, err.message);
    }

    // READ
    const readName = 'GET /api/flashcards — Fetch flashcards';
    try {
        const res = await fetch(`${BASE_URL}/api/flashcards`, {
            headers: { Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.flashcards)) {
                const found = cardId
                    ? data.flashcards.some((c: any) => c.id === cardId)
                    : data.flashcards.length >= 0;
                if (found) {
                    pass(readName);
                } else {
                    fail(readName, 'Created card not found in results');
                }
            } else {
                fail(readName, 'Response is not an array');
            }
        } else {
            fail(readName, `Status: ${res.status}`);
        }
    } catch (err: any) {
        fail(readName, err.message);
    }

    // READ with document_id filter
    const filterName = 'GET /api/flashcards?document_id=... — Filter by document';
    try {
        const res = await fetch(`${BASE_URL}/api/flashcards?document_id=non-existent-id`, {
            headers: { Authorization: `Bearer ${token}` },
        });

        if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.flashcards) && data.flashcards.length === 0) {
                pass(filterName);
            } else {
                fail(filterName, `Expected empty array, got ${data.flashcards?.length || 'non-array'}`);
            }
        } else {
            fail(filterName, `Status: ${res.status}`);
        }
    } catch (err: any) {
        fail(filterName, err.message);
    }

    // DELETE
    if (cardId) {
        const deleteName = 'DELETE /api/flashcards — Delete flashcard';
        try {
            const res = await fetch(`${BASE_URL}/api/flashcards?id=${cardId}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            });

            if (res.ok) {
                // Verify it's gone
                const verifyRes = await fetch(`${BASE_URL}/api/flashcards`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const verifyData = await verifyRes.json();
                const stillExists = verifyData.flashcards?.some((c: any) => c.id === cardId);
                if (!stillExists) {
                    pass(deleteName);
                } else {
                    fail(deleteName, 'Card still exists after delete');
                }
            } else {
                fail(deleteName, `Status: ${res.status}`);
            }
        } catch (err: any) {
            fail(deleteName, err.message);
        }
    }

    return cardId;
}

async function testGenerateEndpoint_NotFound(token: string) {
    const name = 'POST /api/flashcards/generate — Document not found';
    try {
        const res = await fetch(`${BASE_URL}/api/flashcards/generate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ document_id: '00000000-0000-0000-0000-000000000000' }),
        });
        if (res.status === 404) {
            pass(name);
        } else {
            fail(name, `Expected 404, got ${res.status}`);
        }
    } catch (err: any) {
        fail(name, err.message);
    }
}

async function testFlashcardsPage() {
    const name = 'GET /flashcards — Page loads';
    try {
        const res = await fetch(`${BASE_URL}/flashcards`);
        if (res.ok) {
            const html = await res.text();
            if (html.includes('Flashcards') || html.includes('flashcard') || html.length > 500) {
                pass(name);
            } else {
                fail(name, 'Page content looks empty');
            }
        } else {
            fail(name, `Status: ${res.status}`);
        }
    } catch (err: any) {
        fail(name, err.message);
    }
}

async function testDeleteEndpoint_Validation(token: string) {
    const name = 'DELETE /api/flashcards — Validation (missing id)';
    try {
        const res = await fetch(`${BASE_URL}/api/flashcards`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 400) {
            pass(name);
        } else {
            fail(name, `Expected 400, got ${res.status}`);
        }
    } catch (err: any) {
        fail(name, err.message);
    }
}

// ─── Runner ──────────────────────────────────────────────────────────

async function main() {
    console.log('');
    console.log('╔═══════════════════════════════════════════════════╗');
    console.log('║        VrainAI Flashcards Test Suite              ║');
    console.log('╚═══════════════════════════════════════════════════╝');
    console.log('');
    console.log(`  Target:  ${BASE_URL}`);
    console.log(`  Supabase: ${SUPABASE_URL}`);
    console.log('');

    // ─── Phase 1: Server Health ──────────────────────────────────
    console.log('─── Phase 1: Server Health ─────────────────────────');
    await testHealthCheck();
    console.log('');

    // ─── Phase 2: Page Rendering ─────────────────────────────────
    console.log('─── Phase 2: Page Rendering ────────────────────────');
    await testFlashcardsPage();
    console.log('');

    // ─── Phase 3: Auth Guards ────────────────────────────────────
    console.log('─── Phase 3: Auth Guards (no token) ────────────────');
    await testFlashcardsEndpoint_Unauthorized();
    await testFlashcardsEndpoint_POST_Unauthorized();
    await testFlashcardsEndpoint_DELETE_Unauthorized();
    await testGenerateEndpoint_Unauthorized();
    console.log('');

    // ─── Phase 4: Authenticated Tests ────────────────────────────
    console.log('─── Phase 4: Authenticated Tests ───────────────────');
    const token = await getAuthToken();

    if (!token) {
        skip('Authenticated tests', 'Set TEST_EMAIL and TEST_PASSWORD in .env.local to run authenticated tests');
        console.log('');
        console.log('  To enable authenticated tests, add to .env.local:');
        console.log('    TEST_EMAIL=your-test-user@example.com');
        console.log('    TEST_PASSWORD=your-test-password');
        console.log('');
    } else {
        log('🔑', 'Authenticated successfully');
        console.log('');

        // Validation tests
        console.log('  ── Validation ──');
        await testFlashcardsEndpoint_POST_Validation(token);
        await testGenerateEndpoint_Validation(token);
        await testDeleteEndpoint_Validation(token);
        console.log('');

        // CRUD tests
        console.log('  ── CRUD Operations ──');
        await testFlashcardsCRUD(token);
        console.log('');

        // Generate endpoint tests
        console.log('  ── Generation ──');
        await testGenerateEndpoint_NotFound(token);
        console.log('');
    }

    // ─── Summary ─────────────────────────────────────────────────
    console.log('═══════════════════════════════════════════════════');
    console.log(`  Results:  ✅ ${passed} passed  ❌ ${failed} failed  ⏭️ ${skipped} skipped`);
    console.log('═══════════════════════════════════════════════════');
    console.log('');

    if (failed > 0) {
        console.log('  Failed tests:');
        results
            .filter((r) => r.status === 'FAIL')
            .forEach((r) => console.log(`    ❌ ${r.name}: ${r.detail}`));
        console.log('');
    }

    process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
    console.error('Test runner crashed:', err);
    process.exit(1);
});
