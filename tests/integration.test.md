# VRAIN Integration Test Plan

## Prerequisites
- [ ] Run `supabase/final_setup.sql` in Supabase SQL Editor
- [ ] Run `supabase/test_database.sql` to verify schema
- [ ] Ensure `.env.local` has correct Supabase credentials
- [ ] Server running with `export NODE_OPTIONS="--max-old-space-size=4096" && npm run dev`

## Test Suite 1: Authentication Flow

### Test 1.1: User Signup
**Steps:**
1. Navigate to `http://localhost:3000/signup`
2. Fill in signup form:
   - First Name: Test
   - Last Name: User
   - Email: test@example.com
   - Password: TestPassword123!
   - Role: Designer
3. Click "Create free account"

**Expected Results:**
- ✅ Toast notification: "Account created"
- ✅ Redirect to `/auth/verify` page
- ✅ Page displays "Check your inbox" message
- ✅ In Supabase Table Editor, verify:
  - New user in `auth.users`
  - New row in `public.profiles` with matching ID and metadata

### Test 1.2: Email Verification
**Steps:**
1. Check email inbox for verification link
2. Click verification link

**Expected Results:**
- ✅ Redirect to `/chat` page
- ✅ User is authenticated
- ✅ Navbar shows "Sign Out" button

### Test 1.3: User Login
**Steps:**
1. Sign out if logged in
2. Navigate to `http://localhost:3000/login`
3. Enter credentials from Test 1.1
4. Click "Sign In"

**Expected Results:**
- ✅ Toast notification: "Welcome back"
- ✅ Redirect to `/chat`
- ✅ User is authenticated

### Test 1.4: Google OAuth (Manual)
**Steps:**
1. Click "Continue with Google" on login page
2. Complete Google authentication

**Expected Results:**
- ✅ Redirect to `/chat`
- ✅ New profile created in `public.profiles`

---

## Test Suite 2: File Upload & Processing

### Test 2.1: PDF Upload
**Steps:**
1. Login as test user
2. Navigate to `/chat`
3. Click "Upload Knowledge" in sidebar
4. Select a PDF file (e.g., `test.pdf`)

**Expected Results:**
- ✅ Upload button shows loading state
- ✅ Toast notification: "Document analyzed"
- ✅ Chat shows user message: "Uploaded: test.pdf"
- ✅ Chat shows assistant response with summary
- ✅ File appears in sidebar under "Active Context"
- ✅ In Supabase, verify:
  - New row in `documents` table
  - Multiple rows in `document_chunks` table
  - Embeddings are populated (not null)
  - `user_id` matches authenticated user

### Test 2.2: DOCX Upload
**Steps:**
1. Upload a `.docx` file

**Expected Results:**
- ✅ Same as Test 2.1
- ✅ Text content extracted correctly

### Test 2.3: CSV Upload
**Steps:**
1. Upload a `.csv` file

**Expected Results:**
- ✅ Same as Test 2.1
- ✅ CSV data converted to JSON format

### Test 2.4: Image Upload
**Steps:**
1. Upload an image file (`.jpg`, `.png`)

**Expected Results:**
- ✅ Same as Test 2.1
- ✅ Image appears in chat message
- ✅ AI-generated description stored

### Test 2.5: Guest Upload Limit
**Steps:**
1. Sign out
2. Navigate to `/chat` as guest
3. Upload 3 files

**Expected Results:**
- ✅ First 3 uploads succeed
- ✅ 4th upload shows auth modal
- ✅ Toast: "Guest upload limit reached"

---

## Test Suite 3: Chat & RAG

### Test 3.1: Basic Chat
**Steps:**
1. Login as test user
2. Type: "Hello, can you help me?"
3. Send message

**Expected Results:**
- ✅ Message appears in chat
- ✅ Loading indicator shows
- ✅ AI response streams in
- ✅ In Supabase `messages` table:
  - User message saved
  - Assistant message saved
  - Both have correct `user_id`

### Test 3.2: RAG Query (After Upload)
**Steps:**
1. Upload a document with specific content
2. Ask a question about that content
3. Example: Upload PDF about "Machine Learning", ask "What is supervised learning?"

**Expected Results:**
- ✅ AI response references uploaded document
- ✅ Response is contextually relevant
- ✅ Console shows RAG retrieval (check browser DevTools)

### Test 3.3: Guest Chat Limit
**Steps:**
1. Sign out
2. Send 3 messages as guest

**Expected Results:**
- ✅ First 3 messages succeed
- ✅ 4th message shows auth modal
- ✅ Guest limit indicator shows "3/3" in red

### Test 3.4: Markdown Rendering
**Steps:**
1. Ask AI: "Show me a code example in Python"

**Expected Results:**
- ✅ Code block renders with syntax highlighting
- ✅ Markdown formatting works (bold, lists, etc.)

---

## Test Suite 4: Data Isolation (RLS)

### Test 4.1: User A Cannot See User B's Data
**Steps:**
1. Create User A and upload a document
2. Sign out
3. Create User B
4. Check sidebar and chat history

**Expected Results:**
- ✅ User B sees empty sidebar
- ✅ User B sees no chat history
- ✅ In Supabase, verify:
  - User B's queries return 0 rows for User A's data

### Test 4.2: Vector Search Isolation
**Steps:**
1. As User A, upload document about "Cats"
2. As User B, upload document about "Dogs"
3. As User B, ask "Tell me about cats"

**Expected Results:**
- ✅ AI does not reference User A's "Cats" document
- ✅ Only User B's documents are searched

---

## Test Suite 5: Error Handling

### Test 5.1: Invalid File Type
**Steps:**
1. Try to upload `.exe` or `.zip` file

**Expected Results:**
- ✅ Toast error: "Unsupported file type"
- ✅ No database entry created

### Test 5.2: Network Error Simulation
**Steps:**
1. Disconnect internet
2. Try to send a chat message

**Expected Results:**
- ✅ Toast error: "Communication Error"
- ✅ Retry button appears
- ✅ Console shows detailed error log

### Test 5.3: Large File Upload
**Steps:**
1. Upload a very large PDF (>10MB)

**Expected Results:**
- ✅ Upload completes or shows appropriate error
- ✅ No memory crash

---

## Test Suite 6: UI/UX

### Test 6.1: Responsive Design
**Steps:**
1. Resize browser to mobile width
2. Test all pages

**Expected Results:**
- ✅ Sidebar collapses on mobile
- ✅ Chat interface remains usable
- ✅ Forms are readable

### Test 6.2: Loading States
**Steps:**
1. Observe all loading states during:
   - File upload
   - Chat message sending
   - Page navigation

**Expected Results:**
- ✅ Spinners/loaders appear
- ✅ Buttons are disabled during loading
- ✅ No UI flicker

### Test 6.3: Navigation
**Steps:**
1. Test all navigation links:
   - Chat, Mind, Memory, Network
   - Sign In/Out
   - Logo click

**Expected Results:**
- ✅ All links work
- ✅ Active page is highlighted
- ✅ No console errors

---

## Test Suite 7: Performance

### Test 7.1: Memory Leak Check
**Steps:**
1. Keep app open for 10 minutes
2. Upload 5 files
3. Send 20 messages
4. Check browser DevTools > Performance

**Expected Results:**
- ✅ No memory leaks
- ✅ App remains responsive

### Test 7.2: Build Test
**Steps:**
1. Run `npm run build`

**Expected Results:**
- ✅ Build completes without errors
- ✅ No TypeScript errors
- ✅ All routes compile

---

## Automated Test Checklist

Run these commands to verify:

```bash
# Type checking
npx tsc --noEmit

# Build verification
npm run build

# Database test
# (Run test_database.sql in Supabase SQL Editor)
```

---

## Sign-Off

- [ ] All authentication tests passed
- [ ] All file upload tests passed
- [ ] All chat/RAG tests passed
- [ ] All RLS tests passed
- [ ] All error handling tests passed
- [ ] All UI/UX tests passed
- [ ] All performance tests passed
- [ ] Production build successful

**Tester:** _______________  
**Date:** _______________  
**Notes:** _______________
