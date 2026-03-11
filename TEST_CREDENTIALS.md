# 🔐 RentPEasy Test Credentials

## Sample Users (Auto-Seeded on First Run)

### Admin User
```
Username: admin
Password: admin123
Email: admin@rentpeeasy.com
Role: ADMIN
```

### Property Owner - John
```
Username: john
Password: john123
Email: john@example.com
Role: OWNER
Properties: 4 properties listed
```

### Property Owner - Sarah
```
Username: sarah
Password: sarah123
Email: sarah@example.com
Role: OWNER
Properties: 4 properties listed
```

### Regular User
```
Username: demo
Password: demo123
Email: demo@rentpeeasy.com
Role: USER
```

---

## Sample Properties (8 Total)

### Featured Properties

1. **Luxury 3BHK Apartment in Koramangala**
   - Price: ₹35,000/month
   - Owner: john
   - Type: APARTMENT
   - 3 Beds, 3 Baths, 1800 sqft

2. **Cozy 2BHK Flat in Indiranagar**
   - Price: ₹28,000/month
   - Owner: john
   - Type: FLAT
   - 2 Beds, 2 Baths, 1200 sqft

3. **Spacious 4BHK Villa in Whitefield**
   - Price: ₹75,000/month
   - Owner: sarah
   - Type: VILLA
   - 4 Beds, 4 Baths, 3000 sqft

4. **Commercial Space in MG Road**
   - Price: ₹1,50,000/month
   - Owner: sarah
   - Type: COMMERCIAL
   - 2500 sqft

5. **Penthouse with City View in UB City**
   - Price: ₹1,25,000/month
   - Owner: john
   - Type: APARTMENT
   - 4 Beds, 5 Baths, 4000 sqft

### Other Properties

6. **Premium PG for Working Professionals**
   - Price: ₹12,000/month
   - Owner: john
   - Type: PG

7. **Budget 1BHK in Electronic City**
   - Price: ₹15,000/month
   - Owner: sarah
   - Type: APARTMENT

8. **Student Friendly Room in BTM Layout**
   - Price: ₹8,000/month
   - Owner: sarah
   - Type: ROOM

---

## How to Use

### Option 1: Auto-Seeding (Recommended)
Data is **automatically seeded** when you start the backend for the first time!

```powershell
# Start backend
docker-compose up -d

# Check logs to confirm seeding
docker-compose logs backend | Select-String "Seeding"
```

### Option 2: Manual SQL Script
If auto-seeding doesn't work:

```powershell
# Run SQL script
docker-compose exec postgres psql -U postgres -d rentpeeasy -f /app/sample-data.sql

# Or from outside container
psql -h localhost -U postgres -d rentpeeasy -f sample-data.sql
```

---

## Testing

### Login with Sample User
```bash
curl -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"john","password":"john123"}'
```

### Get All Properties
```bash
curl http://localhost:8001/api/properties
```

### Frontend Testing
1. Open: http://localhost:3000
2. Click "Login"
3. Use any credentials above
4. Browse properties!

---

## Creating New Users

### Via API
```bash
curl -X POST http://localhost:8001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "newuser",
    "email": "new@example.com",
    "password": "password123",
    "fullName": "New User",
    "phoneNumber": "919876543214"
  }'
```

### Via Frontend
1. Go to: http://localhost:3000/register
2. Fill the form
3. Submit
4. Login with new credentials

---

## Database Access

```powershell
# Connect to database
docker-compose exec postgres psql -U postgres -d rentpeeasy

# View users
SELECT username, email, role FROM users;

# View properties
SELECT title, city, price, type FROM properties;

# Exit
\q
```

---

## Reset Data

```powershell
# Stop backend
docker-compose down

# Remove database volume (deletes all data)
docker-compose down -v

# Restart (will re-seed)
docker-compose up -d
```

---

**All passwords use BCrypt hashing for security!**
