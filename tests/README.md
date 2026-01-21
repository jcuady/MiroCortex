# VRAIN Testing Guide

## Quick Start

You now have **3 test scripts** to validate your application:

### 1. Quick System Check
```bash
./tests/quick-test.sh
```
**Tests:** Node.js, dependencies, TypeScript, file structure  
**Duration:** ~10 seconds  
**Use when:** Before starting development

### 2. Functional Test Suite ⭐ **RECOMMENDED**
```bash
./tests/functional-test.sh
```
**Tests:** All pages, APIs, content, security, environment  
**Duration:** ~30 seconds  
**Use when:** After code changes, before deployment

### 3. Database Validation
```sql
-- Run in Supabase SQL Editor
-- File: supabase/test_database.sql
```
**Tests:** Tables, RLS, triggers, functions, policies  
**Duration:** ~5 seconds  
**Use when:** After running final_setup.sql

---

## Complete Testing Workflow

### Step 1: Initial Setup
```bash
# 1. Install dependencies
npm install

# 2. Run quick system check
./tests/quick-test.sh

# 3. Start server with memory limit
export NODE_OPTIONS="--max-old-space-size=4096"
npm run dev
```

### Step 2: Database Setup
1. Open Supabase SQL Editor
2. Run `supabase/final_setup.sql`
3. Run `supabase/test_database.sql`
4. Verify all tests pass (should see "ALL DATABASE TESTS PASSED")

### Step 3: Automated Functional Tests
```bash
# Run while server is running
./tests/functional-test.sh
```

**Expected Results:**
- ✅ All pages load (8 tests)
- ✅ API endpoints exist (2 tests)
- ✅ Content validation (6 tests)
- ✅ Environment configured (4 tests)
- ✅ TypeScript compiles (1 test)
- **Total: ~30 automated tests**

### Step 4: Manual Integration Tests
Follow the detailed test plan in `tests/integration.test.md`:

**Critical Tests:**
1. **User Signup** → Should create profile in database
2. **Email Verification** → Should redirect to /chat
3. **File Upload** → PDF, DOCX, CSV should process
4. **Chat with RAG** → Should reference uploaded documents
5. **Guest Limits** → Should enforce 3 message/upload limit
6. **RLS Isolation** → Users can't see each other's data

---

## Test Reports

After running `functional-test.sh`, check:
```bash
cat tests/test-report-*.txt
```

Reports include:
- Total tests run
- Pass/fail count
- Pass rate percentage
- Detailed results for each test

---

## Common Issues & Fixes

### ❌ "Server is not running"
**Fix:**
```bash
export NODE_OPTIONS="--max-old-space-size=4096"
npm run dev
```

### ❌ "Upload API exists... FAILED"
**Cause:** API requires authentication  
**Status:** Fixed - now accepts 400/401 as valid

### ❌ TypeScript compilation errors
**Fix:**
```bash
npx tsc --noEmit
# Review errors and fix
```

### ❌ Database tests fail
**Fix:**
1. Ensure vector extension is enabled
2. Re-run `final_setup.sql`
3. Check Supabase project is active

---

## Production Checklist

Before deploying to production:

- [ ] All automated tests pass (`./tests/functional-test.sh`)
- [ ] Database tests pass in Supabase
- [ ] Manual signup/login works
- [ ] File upload works (PDF, DOCX, CSV)
- [ ] Chat with RAG returns relevant answers
- [ ] Guest limits enforce correctly
- [ ] RLS prevents data leakage
- [ ] No console errors in browser
- [ ] Production build succeeds: `npm run build`
- [ ] Environment variables set in production
- [ ] Supabase RLS policies enabled

---

## Test Coverage Summary

| Category | Automated | Manual | Total |
|----------|-----------|--------|-------|
| Pages | 8 | 0 | 8 |
| APIs | 2 | 5 | 7 |
| Auth | 0 | 4 | 4 |
| File Upload | 0 | 5 | 5 |
| Chat/RAG | 0 | 4 | 4 |
| Security | 2 | 2 | 4 |
| Database | 9 | 0 | 9 |
| Environment | 4 | 0 | 4 |
| Build | 2 | 0 | 2 |
| **Total** | **27** | **20** | **47** |

---

## Need Help?

1. Check test output for specific error messages
2. Review `tests/integration.test.md` for detailed steps
3. Verify `.env.local` has all required keys
4. Ensure Supabase project is configured correctly
5. Check browser console for client-side errors

**Happy Testing! 🧪**
