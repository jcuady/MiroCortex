# Quick Fix: Clear Guest Limit

If you're stuck at the guest limit while testing, run this in your browser console:

```javascript
// Clear guest count
localStorage.removeItem('vrain_guest_count');
localStorage.removeItem('vrain_guest_uploads');

// Reload page
location.reload();
```

Or simply:
```javascript
localStorage.clear();
location.reload();
```

## Why This Happens

The guest limit is stored in `localStorage` and persists across page reloads. Even after signing in, if the counter was already at 3, it needs to be cleared.

## Permanent Fix (Already Implemented)

The code now checks `isAuthenticated` before applying limits:
- ✅ Authenticated users bypass all checks
- ✅ Guest count only increments for non-authenticated users
- ✅ Limits only enforced for guests

## Test After Clearing

1. Clear localStorage (use script above)
2. Sign in with your account
3. Send unlimited messages ✅
4. Upload unlimited files ✅
