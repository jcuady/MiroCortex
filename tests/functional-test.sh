#!/bin/bash

# ==========================================
# VRAIN End-to-End Functional Test Script
# ==========================================
# This script tests actual application functionality
# Requires: Server running on localhost:3000

set -e

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
BASE_URL="http://localhost:3000"
TEST_EMAIL="test-$(date +%s)@vrain.test"
TEST_PASSWORD="TestPassword123!"
TEST_FIRST_NAME="Test"
TEST_LAST_NAME="User"

# Counters
PASSED=0
FAILED=0
TOTAL=0

# Test results array
declare -a RESULTS

# Helper function to print section headers
print_header() {
    echo ""
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}"
    echo ""
}

# Helper function to run a test
run_test() {
    local test_name="$1"
    local test_command="$2"
    local expected_status="${3:-200}"
    
    ((TOTAL++))
    echo -n "[$TOTAL] Testing: $test_name... "
    
    # Run the test and capture output
    if eval "$test_command" > /tmp/vrain_test_output.txt 2>&1; then
        echo -e "${GREEN}✓ PASSED${NC}"
        RESULTS+=("✓ $test_name")
        ((PASSED++))
        return 0
    else
        echo -e "${RED}✗ FAILED${NC}"
        RESULTS+=("✗ $test_name")
        ((FAILED++))
        if [ -f /tmp/vrain_test_output.txt ]; then
            echo -e "${YELLOW}  Error details:${NC}"
            cat /tmp/vrain_test_output.txt | head -5 | sed 's/^/  /'
        fi
        return 1
    fi
}

# Check if server is running
check_server() {
    print_header "Pre-flight Checks"
    
    run_test "Server is running" "curl -s -o /dev/null -w '%{http_code}' $BASE_URL | grep -q '200\|301\|302'"
    
    if [ $FAILED -gt 0 ]; then
        echo ""
        echo -e "${RED}ERROR: Server is not running!${NC}"
        echo "Please start the server with:"
        echo "  export NODE_OPTIONS=\"--max-old-space-size=4096\" && npm run dev"
        exit 1
    fi
}

# Test Suite 1: Page Accessibility
test_pages() {
    print_header "Test Suite 1: Page Accessibility"
    
    run_test "Landing page loads" "curl -s -o /dev/null -w '%{http_code}' $BASE_URL | grep -q '200'"
    run_test "Login page loads" "curl -s -o /dev/null -w '%{http_code}' $BASE_URL/login | grep -q '200'"
    run_test "Signup page loads" "curl -s -o /dev/null -w '%{http_code}' $BASE_URL/signup | grep -q '200'"
    run_test "Chat page loads" "curl -s -o /dev/null -w '%{http_code}' $BASE_URL/chat | grep -q '200'"
    run_test "Verify page loads" "curl -s -o /dev/null -w '%{http_code}' $BASE_URL/auth/verify | grep -q '200'"
    run_test "Mind page loads" "curl -s -o /dev/null -w '%{http_code}' $BASE_URL/mind | grep -q '200'"
    run_test "Memory page loads" "curl -s -o /dev/null -w '%{http_code}' $BASE_URL/memory | grep -q '200'"
    run_test "Network page loads" "curl -s -o /dev/null -w '%{http_code}' $BASE_URL/network | grep -q '200'"
}

# Test Suite 2: API Endpoints
test_api_endpoints() {
    print_header "Test Suite 2: API Endpoints"
    
    # Test chat API (should return 401 without auth)
    run_test "Chat API exists" "curl -s -o /dev/null -w '%{http_code}' $BASE_URL/api/chat | grep -q '401\|200'"
    
    # Test upload API (should return 400 or 401 without auth - both are correct)
    run_test "Upload API exists" "curl -s -X POST -o /dev/null -w '%{http_code}' $BASE_URL/api/upload | grep -q '400\|401'"
    
    # Test debug API
    run_test "Debug models API exists" "curl -s -o /dev/null -w '%{http_code}' $BASE_URL/api/debug/models | grep -q '200'"
}

# Test Suite 3: Static Assets
test_static_assets() {
    print_header "Test Suite 3: Static Assets & Build"
    
    # Check if critical JavaScript bundles load
    run_test "Page contains Next.js scripts" "curl -s $BASE_URL | grep -q '_next'"
    
    # Check if CSS loads
    run_test "Page contains styles" "curl -s $BASE_URL | grep -q 'style\|css'"
}

# Test Suite 4: Content Validation
test_content() {
    print_header "Test Suite 4: Content Validation"
    
    # Landing page
    run_test "Landing page has VRAIN branding" "curl -s $BASE_URL | grep -iq 'vrain'"
    
    # Login page
    run_test "Login page has email input" "curl -s $BASE_URL/login | grep -iq 'email'"
    run_test "Login page has password input" "curl -s $BASE_URL/login | grep -iq 'password'"
    
    # Signup page
    run_test "Signup page has first name field" "curl -s $BASE_URL/signup | grep -iq 'first.*name'"
    run_test "Signup page has create account button" "curl -s $BASE_URL/signup | grep -iq 'create.*account'"
    
    # Chat page
    run_test "Chat page has message input" "curl -s $BASE_URL/chat | grep -iq 'placeholder.*ask\|message'"
}

# Test Suite 5: Security Headers
test_security() {
    print_header "Test Suite 5: Security & Headers"
    
    # Check for security headers
    run_test "Server sends headers" "curl -s -I $BASE_URL | grep -q 'HTTP'"
    run_test "Content-Type is set" "curl -s -I $BASE_URL | grep -iq 'content-type'"
}

# Test Suite 6: Environment Check
test_environment() {
    print_header "Test Suite 6: Environment Configuration"
    
    run_test ".env.local exists" "test -f .env.local"
    run_test "Supabase URL configured" "grep -q 'NEXT_PUBLIC_SUPABASE_URL' .env.local"
    run_test "Supabase Anon Key configured" "grep -q 'NEXT_PUBLIC_SUPABASE_ANON_KEY' .env.local"
    run_test "Google AI API Key configured" "grep -q 'GOOGLE_GENERATIVE_AI_API_KEY' .env.local"
}

# Test Suite 7: File Structure
test_file_structure() {
    print_header "Test Suite 7: File Structure"
    
    run_test "API routes exist" "test -d app/api"
    run_test "Components exist" "test -d components"
    run_test "Supabase config exists" "test -d supabase"
    run_test "Final setup SQL exists" "test -f supabase/final_setup.sql"
    run_test "Test database SQL exists" "test -f supabase/test_database.sql"
}

# Test Suite 8: TypeScript & Build
test_typescript() {
    print_header "Test Suite 8: TypeScript Validation"
    
    echo -n "[$((TOTAL+1))] Testing: TypeScript compilation... "
    ((TOTAL++))
    
    if npx tsc --noEmit 2>&1 | tee /tmp/tsc_output.txt | grep -q "error TS"; then
        echo -e "${RED}✗ FAILED${NC}"
        RESULTS+=("✗ TypeScript compilation")
        ((FAILED++))
        echo -e "${YELLOW}  TypeScript errors found:${NC}"
        grep "error TS" /tmp/tsc_output.txt | head -3 | sed 's/^/  /'
    else
        echo -e "${GREEN}✓ PASSED${NC}"
        RESULTS+=("✓ TypeScript compilation")
        ((PASSED++))
    fi
}

# Generate summary report
generate_report() {
    print_header "Test Summary Report"
    
    echo -e "${BLUE}Total Tests:${NC} $TOTAL"
    echo -e "${GREEN}Passed:${NC} $PASSED"
    echo -e "${RED}Failed:${NC} $FAILED"
    
    if [ $FAILED -eq 0 ]; then
        echo -e "\n${GREEN}✓ ALL TESTS PASSED!${NC}"
        PASS_RATE=100
    else
        PASS_RATE=$((PASSED * 100 / TOTAL))
        echo -e "\n${YELLOW}⚠ Some tests failed${NC}"
    fi
    
    echo -e "\n${BLUE}Pass Rate:${NC} $PASS_RATE%"
    
    # Detailed results
    echo ""
    echo -e "${BLUE}Detailed Results:${NC}"
    echo "----------------------------------------"
    for result in "${RESULTS[@]}"; do
        echo "$result"
    done
    echo "----------------------------------------"
    
    # Next steps
    echo ""
    echo -e "${BLUE}Next Steps:${NC}"
    echo "1. Review any failed tests above"
    echo "2. Run database tests in Supabase SQL Editor:"
    echo "   - supabase/final_setup.sql"
    echo "   - supabase/test_database.sql"
    echo "3. Follow manual test plan: tests/integration.test.md"
    echo "4. Test user signup and login flows manually"
    echo "5. Test file upload with PDF, DOCX, CSV files"
    echo "6. Test chat functionality with RAG"
    echo ""
    
    # Save report
    REPORT_FILE="tests/test-report-$(date +%Y%m%d-%H%M%S).txt"
    {
        echo "VRAIN Test Report"
        echo "Generated: $(date)"
        echo "=========================="
        echo "Total: $TOTAL"
        echo "Passed: $PASSED"
        echo "Failed: $FAILED"
        echo "Pass Rate: $PASS_RATE%"
        echo ""
        echo "Results:"
        for result in "${RESULTS[@]}"; do
            echo "$result"
        done
    } > "$REPORT_FILE"
    
    echo -e "${BLUE}Report saved to:${NC} $REPORT_FILE"
    echo ""
    
    # Exit code
    if [ $FAILED -eq 0 ]; then
        exit 0
    else
        exit 1
    fi
}

# Main execution
main() {
    echo -e "${BLUE}"
    echo "╔════════════════════════════════════════╗"
    echo "║   VRAIN Functional Test Suite v1.0    ║"
    echo "╚════════════════════════════════════════╝"
    echo -e "${NC}"
    
    check_server
    test_pages
    test_api_endpoints
    test_static_assets
    test_content
    test_security
    test_environment
    test_file_structure
    test_typescript
    generate_report
}

# Run main
main
