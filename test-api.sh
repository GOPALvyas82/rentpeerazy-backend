#!/bin/bash

echo "========================================"
echo "RentPEasy Backend API Test"
echo "========================================"
echo ""

BASE_URL="http://localhost:8001"

# Test 1: Check if backend is running
echo "1. Testing backend health..."
curl -s "$BASE_URL/api/properties" > /dev/null
if [ $? -eq 0 ]; then
    echo "✓ Backend is reachable"
else
    echo "✗ Backend is not reachable"
    echo "Make sure backend is running on port 8001"
    exit 1
fi

echo ""

# Test 2: Register user
echo "2. Testing user registration..."
TIMESTAMP=$(date +%s)
RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/register" \
  -H "Content-Type: application/json" \
  -d "{
    \"username\": \"testuser${TIMESTAMP}\",
    \"email\": \"test${TIMESTAMP}@example.com\",
    \"password\": \"password123\",
    \"fullName\": \"Test User\",
    \"phoneNumber\": \"919876543210\"
  }")

if echo "$RESPONSE" | grep -q "accessToken"; then
    echo "✓ Registration successful"
    echo ""
    echo "Response:"
    echo "$RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$RESPONSE"
else
    echo "✗ Registration failed"
    echo ""
    echo "Response:"
    echo "$RESPONSE"
    exit 1
fi

echo ""
echo "========================================"
echo "All tests passed!"
echo "========================================"
