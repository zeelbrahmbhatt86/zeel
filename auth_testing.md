# Auth Testing Playbook (Emergent Google Auth)

## Step 1: Create Test User & Session
```bash
mongosh --eval "
use('test_database');
var userId = 'test-user-' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'test.user.' + Date.now() + '@example.com',
  name: 'Test User',
  picture: 'https://via.placeholder.com/150',
  is_admin: false,
  referral_code: 'TEST' + Date.now().toString().slice(-4),
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('Session token: ' + sessionToken);
print('User ID: ' + userId);
"
```

## Step 2: Test Backend API
```bash
curl -X GET "$BASE/api/auth/me" -H "Authorization: Bearer $TOKEN"
curl -X GET "$BASE/api/products"
curl -X POST "$BASE/api/orders" -H "Content-Type: application/json" \
  -d '{"items":[{"product_id":"mattress-50d-queen","quantity":1,"price":12999}],"customer":{"name":"X","phone":"9737668832","address":"Ahmedabad","pincode":"380001"},"referral_code":"TEST1234"}'
```

## Step 3: Browser Testing (Cookie)
```python
await page.context.add_cookies([{
    "name": "session_token",
    "value": TOKEN,
    "domain": HOST,
    "path": "/",
    "httpOnly": True,
    "secure": True,
    "sameSite": "None"
}])
```

## Admin Test
```bash
mongosh --eval "
use('test_database');
db.users.updateOne({user_id: 'TEST_USER_ID'}, {\$set: {is_admin: true}});
"
```

## Cleanup
```bash
mongosh --eval "
use('test_database');
db.users.deleteMany({email: /test\.user\./});
db.user_sessions.deleteMany({session_token: /test_session/});
"
```
