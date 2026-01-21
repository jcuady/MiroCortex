# User Management & Testing Guide

## Deleting All Users for Testing

### Option 1: Using Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to **Authentication** → **Users**
3. Select all users and delete them
4. Navigate to **Table Editor**
5. Delete data from these tables in order:
   - `messages`
   - `memory`
   - `document_chunks`
   - `documents`
   - `profiles`

### Option 2: Using SQL Script

1. Go to **SQL Editor** in Supabase Dashboard
2. Copy and paste the contents of `supabase/delete_all_users.sql`
3. Click **Run** to execute
4. Verify the counts show 0 for all tables

### Option 3: Delete Specific User

```sql
-- Replace 'user-uuid-here' with the actual user ID
DELETE FROM public.messages WHERE user_id = 'user-uuid-here';
DELETE FROM public.memory WHERE user_id = 'user-uuid-here';
DELETE FROM public.document_chunks WHERE user_id = 'user-uuid-here';
DELETE FROM public.documents WHERE user_id = 'user-uuid-here';
DELETE FROM public.profiles WHERE id = 'user-uuid-here';
DELETE FROM auth.users WHERE id = 'user-uuid-here';
```

## Guest Limits Removed for Authenticated Users

### What Changed:
- ✅ Authenticated users have **unlimited** messages
- ✅ Authenticated users have **unlimited** file uploads
- ✅ Guest users still limited to 3 messages/uploads
- ✅ `isAuthenticated` check added to bypass limits

### How It Works:
```typescript
const isAuthenticated = session && !session.user?.is_anonymous;

// Guest limits only apply if NOT authenticated
if (!isAuthenticated) {
    // Check and enforce 3-message limit
}
```

### Testing:
1. **As Guest**: Should hit limit after 3 messages
2. **As Signed-In User**: No limits, unlimited usage
3. **After Signup**: Limits removed immediately

## Clear Local Storage (Reset Guest Count)

If you need to reset the guest counter:

```javascript
// In browser console
localStorage.removeItem('vrain_guest_count');
localStorage.removeItem('vrain_guest_uploads');
```

## User Types

| User Type | Messages | Uploads | Memory | Documents |
|-----------|----------|---------|--------|-----------|
| Guest | 3 | 3 | ✓ | ✓ |
| Authenticated | ∞ | ∞ | ✓ | ✓ |
| Anonymous (Supabase) | 3 | 3 | ✓ | ✓ |

## Notes

- Anonymous users created by Supabase are treated as guests
- Real authenticated users (email/password or OAuth) have no limits
- All data is user-isolated via RLS policies
