# Enable Anonymous Sign-ins in Supabase

## Error: "Anonymous sign-ins are disabled"

### Quick Fix:

1. **Go to Supabase Dashboard:**
   https://supabase.com/dashboard/project/umgfmfsfuqzdonliupqu

2. **Navigate to:**
   Authentication → Providers

3. **Find "Anonymous" provider**

4. **Toggle it ON** (enable)

5. **Save**

6. **Refresh your app**
   ```javascript
   localStorage.clear();
   location.reload();
   ```

### Screenshot Guide:
```
Dashboard > Authentication > Providers > Anonymous > [Toggle ON]
```

### Verification:
After enabling, you should see in console:
- "Creating guest session..."
- Session created successfully (no error)

### What This Does:
- Allows users to use the app without signing up
- Creates temporary anonymous users
- Each gets their own isolated data
- Can upgrade to full account later

## Alternative (If you don't want anonymous auth):

If you prefer NOT to use anonymous auth, we can:
1. Remove auto guest session
2. Show auth modal immediately
3. Require signup before using app

Let me know which approach you prefer!
