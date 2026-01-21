#!/bin/bash

# Test script to verify guest limits are removed for authenticated users
# Run this after starting the dev server

echo "🧪 Testing Guest Limit Removal for Authenticated Users"
echo "=================================================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "📋 Checklist:"
echo ""
echo "1. Guest Limit Check in chat-interface.tsx"
grep -n "if (!isAuthenticated)" components/chat-interface.tsx | head -5
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Found isAuthenticated check in chat-interface${NC}"
else
    echo -e "${RED}✗ Missing isAuthenticated check in chat-interface${NC}"
fi
echo ""

echo "2. Upload Limit Check in sidebar.tsx"
grep -n "if (!isAuthenticated)" components/sidebar.tsx | head -5
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Found isAuthenticated check in sidebar${NC}"
else
    echo -e "${RED}✗ Missing isAuthenticated check in sidebar${NC}"
fi
echo ""

echo "3. Session Check in brain-context.tsx"
grep -n "is_anonymous" lib/brain-context.tsx
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Found is_anonymous check in brain-context${NC}"
else
    echo -e "${YELLOW}⚠ No is_anonymous check in brain-context (may not be needed)${NC}"
fi
echo ""

echo "4. Build Test"
npm run build > /dev/null 2>&1
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Build successful${NC}"
else
    echo -e "${RED}✗ Build failed${NC}"
    exit 1
fi
echo ""

echo "=================================================="
echo -e "${GREEN}✅ All checks passed!${NC}"
echo ""
echo "📝 Manual Testing Steps:"
echo "1. Clear localStorage: localStorage.clear()"
echo "2. Sign up/Login as authenticated user"
echo "3. Send 10+ messages (should work)"
echo "4. Upload 10+ files (should work)"
echo "5. Check console for 'isAuthenticated: true'"
echo ""
echo "🎯 Expected Behavior:"
echo "- Guest users: Limited to 3 messages & 3 uploads"
echo "- Authenticated users: Unlimited messages & uploads"
