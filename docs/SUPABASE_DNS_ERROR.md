# Supabase DNS Resolution Error - Troubleshooting Guide

## Error: net::ERR_NAME_NOT_RESOLVED

This error means your browser cannot reach the Supabase server.

## Quick Checks:

### 1. **Check Internet Connection**
```bash
ping google.com
```
If this fails, you have no internet connection.

### 2. **Check Supabase Project Status**
Visit: https://supabase.com/dashboard/projects

**Possible Issues:**
- ⚠️ Project is **PAUSED** (free tier inactive)
- ⚠️ Project was **DELETED**
- ⚠️ Billing issue
- ⚠️ Rate limit exceeded

### 3. **Test Supabase URL**
```bash
ping umgfmfsfuqzdonliupqu.supabase.co
curl -I https://umgfmfsfuqzdonliupqu.supabase.co
```

### 4. **Check DNS**
```bash
nslookup umgfmfsfuqzdonliupqu.supabase.co
```

## Common Causes:

### A. **Paused Project (Most Common)**
Free tier Supabase projects pause after inactivity.

**Solution:**
1. Go to https://supabase.com/dashboard
2. Find your project
3. Click **"Restore"** or **"Resume"** button
4. Wait 2-3 minutes for project to activate
5. Clear browser cache and refresh

### B. **VPN/Firewall Blocking**
Some VPNs/firewalls block Supabase domains.

**Solution:**
- Disable VPN temporarily
- Try different network
- Check firewall settings

### C. **Wrong Supabase URL**
Your `.env.local` might have wrong URL.

**Verify:**
```
NEXT_PUBLIC_SUPABASE_URL=https://umgfmfsfuqzdonliupqu.supabase.co
```

### D. **Outdated Browser Cache**
**Solution:**
```javascript
// In browser console
localStorage.clear();
sessionStorage.clear();
location.reload();
```

## Fixed: Multiple GoTrueClient Instances
✅ Updated `lib/supabase.ts` to use singleton pattern
✅ This prevents the "Multiple GoTrueClient instances" warning

## Next Steps:

1. **Check Supabase Dashboard** - Most likely your project is paused
2. **Resume Project** if paused
3. **Wait 2-3 minutes** for DNS to propagate
4 **Clear browser storage**
5. **Refresh the page**

## If Problem Persists:

Create a new `.env.local` with fresh Supabase credentials:
1. Create new project at https://supabase.com
2. Copy new URL and ANON_KEY
3. Update `.env.local`
4. Restart dev server
