#!/bin/bash

# VRAIN Quick Test Script
# Run this to verify basic functionality

echo "🧪 VRAIN Quick Test Suite"
echo "=========================="
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
PASSED=0
FAILED=0

# Function to run test
run_test() {
    local test_name=$1
    local command=$2
    
    echo -n "Testing: $test_name... "
    
    if eval "$command" > /dev/null 2>&1; then
        echo -e "${GREEN}✓ PASSED${NC}"
        ((PASSED++))
    else
        echo -e "${RED}✗ FAILED${NC}"
        ((FAILED++))
    fi
}

# Test 1: Check if Node.js is installed
run_test "Node.js installation" "node --version"

# Test 2: Check if dependencies are installed
run_test "Dependencies installed" "test -d node_modules"

# Test 3: Check if .env.local exists
run_test ".env.local exists" "test -f .env.local"

# Test 4: TypeScript compilation
echo -n "Testing: TypeScript compilation... "
if npx tsc --noEmit 2>&1 | grep -q "error"; then
    echo -e "${RED}✗ FAILED${NC}"
    echo "  Run 'npx tsc --noEmit' to see errors"
    ((FAILED++))
else
    echo -e "${GREEN}✓ PASSED${NC}"
    ((PASSED++))
fi

# Test 5: Check required files exist
run_test "API routes exist" "test -f app/api/chat/route.ts && test -f app/api/upload/route.ts"

# Test 6: Check Supabase files
run_test "Database schema exists" "test -f supabase/final_setup.sql"

# Test 7: Check if server can start (quick check)
echo -n "Testing: Server startup... "
timeout 10s npm run dev > /dev/null 2>&1 &
SERVER_PID=$!
sleep 5

if kill -0 $SERVER_PID 2>/dev/null; then
    echo -e "${GREEN}✓ PASSED${NC}"
    ((PASSED++))
    kill $SERVER_PID 2>/dev/null
else
    echo -e "${RED}✗ FAILED${NC}"
    ((FAILED++))
fi

# Summary
echo ""
echo "=========================="
echo "Test Summary:"
echo -e "${GREEN}Passed: $PASSED${NC}"
echo -e "${RED}Failed: $FAILED${NC}"
echo "=========================="
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}✓ All tests passed!${NC}"
    echo ""
    echo "Next steps:"
    echo "1. Run 'supabase/final_setup.sql' in Supabase SQL Editor"
    echo "2. Run 'supabase/test_database.sql' to verify database"
    echo "3. Start dev server: export NODE_OPTIONS=\"--max-old-space-size=4096\" && npm run dev"
    echo "4. Follow tests/integration.test.md for manual testing"
    exit 0
else
    echo -e "${RED}✗ Some tests failed. Please fix the issues above.${NC}"
    exit 1
fi
