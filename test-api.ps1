# RentPEasy API Test Script
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "RentPEasy Backend API Test" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$BASE_URL = "http://localhost:8001"

# Test 1: Check if backend is running
Write-Host "1. Testing backend health..." -ForegroundColor Yellow
try {
    $response = Invoke-RestMethod -Uri "$BASE_URL/api/properties" -Method Get -ErrorAction Stop
    Write-Host "✓ Backend is reachable" -ForegroundColor Green
} catch {
    Write-Host "✗ Backend is not reachable" -ForegroundColor Red
    Write-Host "Make sure backend is running on port 8001" -ForegroundColor Red
    exit 1
}

Write-Host ""

# Test 2: Register user
Write-Host "2. Testing user registration..." -ForegroundColor Yellow
$timestamp = [int](Get-Date -UFormat %s)
$body = @{
    username = "testuser$timestamp"
    email = "test$timestamp@example.com"
    password = "password123"
    fullName = "Test User"
    phoneNumber = "919876543210"
} | ConvertTo-Json

Write-Host "Request body:" -ForegroundColor Gray
Write-Host $body -ForegroundColor Gray
Write-Host ""

try {
    $response = Invoke-RestMethod `
        -Uri "$BASE_URL/api/auth/register" `
        -Method Post `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop
    
    Write-Host "✓ Registration successful" -ForegroundColor Green
    Write-Host ""
    Write-Host "Response:" -ForegroundColor Gray
    $response | ConvertTo-Json -Depth 10 | Write-Host
} catch {
    Write-Host "✗ Registration failed" -ForegroundColor Red
    Write-Host ""
    Write-Host "Error:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    if ($_.ErrorDetails.Message) {
        Write-Host ""
        Write-Host "Details:" -ForegroundColor Red
        Write-Host $_.ErrorDetails.Message -ForegroundColor Red
    }
    exit 1
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "All tests passed!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
