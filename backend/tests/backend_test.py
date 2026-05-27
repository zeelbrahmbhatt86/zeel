"""Backend API tests for Shree Mahakali Foam & Furnishing.
Seeded users/sessions via mongosh prior to running. Tokens are read from env or
discovered from MongoDB at the start of the suite.
"""
import os
import pytest
import requests
from pymongo import MongoClient

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://mahakali-foam.preview.emergentagent.com').rstrip('/')
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.environ.get('DB_NAME', 'test_database')

_mongo = MongoClient(MONGO_URL)
_db = _mongo[DB_NAME]


def _find_session(prefix):
    s = _db.user_sessions.find_one({"session_token": {"$regex": f"^{prefix}_"}}, sort=[("created_at", -1)])
    return s


@pytest.fixture(scope="session")
def partner_session():
    s = _find_session("test_session_partner")
    assert s, "Partner session not seeded"
    user = _db.users.find_one({"user_id": s["user_id"]})
    return {"token": s["session_token"], "user": user, "code": user["referral_code"]}


@pytest.fixture(scope="session")
def admin_session():
    s = _find_session("test_session_admin")
    assert s, "Admin session not seeded"
    user = _db.users.find_one({"user_id": s["user_id"]})
    return {"token": s["session_token"], "user": user}


@pytest.fixture
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------------- Health ----------------
class TestHealth:
    def test_root(self, api):
        r = api.get(f"{BASE_URL}/api/")
        assert r.status_code == 200
        assert "Mahakali" in r.json().get("message", "")


# ---------------- Products ----------------
class TestProducts:
    def test_list_products_returns_12(self, api):
        r = api.get(f"{BASE_URL}/api/products")
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) == 12

    def test_get_product_by_id(self, api):
        r = api.get(f"{BASE_URL}/api/products/mahakali-50d-queen")
        assert r.status_code == 200
        d = r.json()
        assert d["product_id"] == "mahakali-50d-queen"
        assert d["category"] == "Mattresses"
        assert any(s["label"] == "6x6 Queen" for s in d["sizes"])

    def test_get_product_404(self, api):
        r = api.get(f"{BASE_URL}/api/products/does-not-exist")
        assert r.status_code == 404

    def test_filter_pillows(self, api):
        r = api.get(f"{BASE_URL}/api/products?category=Pillows")
        assert r.status_code == 200
        data = r.json()
        assert len(data) >= 1
        assert all(p["category"] == "Pillows" for p in data)


# ---------------- Referral ----------------
class TestReferral:
    def test_invalid_referral_404(self, api):
        r = api.get(f"{BASE_URL}/api/referral/NOPE9999")
        assert r.status_code == 404

    def test_valid_referral(self, api, partner_session):
        r = api.get(f"{BASE_URL}/api/referral/{partner_session['code']}")
        assert r.status_code == 200
        d = r.json()
        assert d["valid"] is True
        assert d["code"] == partner_session["code"]
        assert d["partner_name"] == partner_session["user"]["name"]


# ---------------- Auth ----------------
class TestAuth:
    def test_me_no_token_401(self, api):
        r = api.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401

    def test_me_with_bearer(self, api, partner_session):
        r = api.get(f"{BASE_URL}/api/auth/me", headers={"Authorization": f"Bearer {partner_session['token']}"})
        assert r.status_code == 200
        u = r.json()
        assert u["user_id"] == partner_session["user"]["user_id"]
        assert u["referral_code"] == partner_session["code"]


# ---------------- Orders ----------------
class TestOrders:
    def _payload(self, qty=1, price=12999, ref=None, name="TEST_Customer"):
        return {
            "items": [{"product_id": "mahakali-50d-queen", "name": "Royal Comfort 50D Queen", "price": price, "quantity": qty}],
            "customer": {"name": name, "phone": "9737668832", "address": "B-3 Vijay Plaza", "city": "Ahmedabad", "pincode": "380061"},
            "referral_code": ref,
        }

    def test_create_order_subtotal_ge_5000_free_delivery(self, api):
        body = self._payload(qty=1, price=12999)
        r = api.post(f"{BASE_URL}/api/orders", json=body)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["subtotal"] == 12999
        assert d["delivery_fee"] == 0
        assert d["total"] == 12999
        assert d["payment_method"] == "cod"
        assert d["status"] == "pending"
        assert d["order_id"].startswith("MFK")

    def test_create_order_low_subtotal_charges_299(self, api):
        body = self._payload(qty=1, price=999)
        r = api.post(f"{BASE_URL}/api/orders", json=body)
        assert r.status_code == 200
        d = r.json()
        assert d["subtotal"] == 999
        assert d["delivery_fee"] == 299
        assert d["total"] == 1298

    def test_create_order_with_valid_referral(self, api, partner_session):
        body = self._payload(qty=1, price=14999, ref=partner_session["code"])
        r = api.post(f"{BASE_URL}/api/orders", json=body)
        assert r.status_code == 200
        d = r.json()
        assert d["referral_code"] == partner_session["code"]
        assert d["referred_partner_id"] == partner_session["user"]["user_id"]
        assert d["referred_partner_name"] == partner_session["user"]["name"]

    def test_create_order_with_invalid_referral_ignored(self, api):
        body = self._payload(qty=1, price=5000, ref="BOGUS9999")
        r = api.post(f"{BASE_URL}/api/orders", json=body)
        assert r.status_code == 200
        d = r.json()
        assert d["referral_code"] is None
        assert d["referred_partner_id"] is None

    def test_empty_cart_400(self, api):
        body = {"items": [], "customer": {"name": "X", "phone": "1", "address": "y", "city": "Ahmedabad", "pincode": "380001"}}
        r = api.post(f"{BASE_URL}/api/orders", json=body)
        assert r.status_code == 400


# ---------------- Admin ----------------
class TestAdmin:
    def test_admin_orders_without_auth_401(self, api):
        r = api.get(f"{BASE_URL}/api/admin/orders")
        assert r.status_code == 401

    def test_admin_orders_with_non_admin_403(self, api, partner_session):
        r = api.get(f"{BASE_URL}/api/admin/orders", headers={"Authorization": f"Bearer {partner_session['token']}"})
        assert r.status_code == 403

    def test_admin_orders_with_admin_ok(self, api, admin_session):
        r = api.get(f"{BASE_URL}/api/admin/orders", headers={"Authorization": f"Bearer {admin_session['token']}"})
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_admin_update_order_status(self, api, admin_session):
        # Create an order first
        body = {
            "items": [{"product_id": "mahakali-50d-queen", "name": "x", "price": 5000, "quantity": 1}],
            "customer": {"name": "TEST_Admin Status", "phone": "1", "address": "x", "city": "Ahmedabad", "pincode": "1"},
        }
        order = api.post(f"{BASE_URL}/api/orders", json=body).json()
        oid = order["order_id"]
        # Valid status
        r = api.patch(f"{BASE_URL}/api/admin/orders/{oid}", json={"status": "confirmed"}, headers={"Authorization": f"Bearer {admin_session['token']}"})
        assert r.status_code == 200
        # Invalid status
        r2 = api.patch(f"{BASE_URL}/api/admin/orders/{oid}", json={"status": "garbage"}, headers={"Authorization": f"Bearer {admin_session['token']}"})
        assert r2.status_code == 400
        # Not found
        r3 = api.patch(f"{BASE_URL}/api/admin/orders/NOPE", json={"status": "shipped"}, headers={"Authorization": f"Bearer {admin_session['token']}"})
        assert r3.status_code == 404

    def test_admin_partners_with_aggregates(self, api, admin_session):
        r = api.get(f"{BASE_URL}/api/admin/partners", headers={"Authorization": f"Bearer {admin_session['token']}"})
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert all("total_orders" in p and "total_sales" in p for p in data)


# ---------------- Partner Stats e2e ----------------
class TestPartnerStats:
    def test_partner_stats_reflects_referred_order(self, api, partner_session):
        # Place an order referenced to partner
        body = {
            "items": [{"product_id": "mahakali-pillow-fiber", "name": "Cloud Fiber Pillow", "price": 999, "quantity": 2}],
            "customer": {"name": "TEST_Referred", "phone": "1234567890", "address": "x", "city": "Ahmedabad", "pincode": "380001"},
            "referral_code": partner_session["code"],
        }
        order = api.post(f"{BASE_URL}/api/orders", json=body).json()
        # Fetch stats
        r = api.get(f"{BASE_URL}/api/partner/stats", headers={"Authorization": f"Bearer {partner_session['token']}"})
        assert r.status_code == 200
        d = r.json()
        assert d["referral_code"] == partner_session["code"]
        assert d["total_orders"] >= 1
        assert d["total_sales"] >= order["total"]
        assert any(o["order_id"] == order["order_id"] for o in d["orders"])
