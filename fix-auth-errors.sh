#!/bin/bash

echo "🔧 Fixing Supabase Auth Errors After Project Unpause"
echo "=================================================="
echo ""

# 1. Clear Next.js cache
echo "1️⃣  Clearing Next.js cache..."
rm -rf .next
echo "✅ Cache cleared"
echo ""

# 2. Clear node_modules cache (optional, uncomment if needed)
# echo "2️⃣  Clearing node_modules..."
# rm -rf node_modules package-lock.json
# npm install
# echo "✅ Dependencies reinstalled"
# echo ""

# 3. Clear browser storage instructions
echo "2️⃣  Clear browser storage:"
echo "   - Open DevTools (F12)"
echo "   - Application tab → Storage"
echo "   - Click 'Clear site data'"
echo "   OR run in console:"
echo "   localStorage.clear(); sessionStorage.clear(); location.reload();"
echo ""

# 4. Restart dev server
echo "3️⃣  Restart dev server:"
echo "   npm run dev"
echo ""

echo "=================================================="
echo "✅ Steps to fix Supabase auth errors:"
echo ""
echo "1. ✅ Cleared Next.js cache (.next folder)"
echo "2. 🔄 Clear browser storage (see above)"
echo "3. 🔄 Restart dev server: npm run dev"
echo "4. 🔄 Check Supabase dashboard is active"
echo "5. 🔄 Verify .env.local has correct credentials"
echo ""
echo "If issues persist:"
echo "- Check Supabase project status at supabase.com"
echo "- Verify NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY"
echo "- Try signing out and back in"
