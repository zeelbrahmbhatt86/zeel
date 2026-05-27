from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, Cookie, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import random
import string
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone, timedelta
import httpx

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

ADMIN_EMAILS = [e.strip().lower() for e in os.environ.get('ADMIN_EMAILS', '').split(',') if e.strip()]

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ---------- Models ----------
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    is_admin: bool = False
    referral_code: str
    created_at: datetime


class Dimensions(BaseModel):
    length_ft: int
    length_in: int = 0
    width_ft: int
    width_in: int = 0


class OrderItem(BaseModel):
    product_id: str
    name: Optional[str] = None  # ignored; resolved server-side from catalog
    variant: Optional[str] = None  # ignored; generated server-side from dimensions
    price: Optional[float] = None  # ignored; resolved server-side from catalog
    quantity: int
    image: Optional[str] = None
    dimensions: Optional[Dimensions] = None


class Customer(BaseModel):
    name: str
    phone: str
    email: Optional[str] = None
    address: str
    city: str = "Ahmedabad"
    pincode: str
    notes: Optional[str] = None


class OrderCreate(BaseModel):
    items: List[OrderItem]
    customer: Customer
    referral_code: Optional[str] = None


class Order(BaseModel):
    order_id: str
    items: List[OrderItem]
    customer: Customer
    subtotal: float
    delivery_fee: float
    total: float
    referral_code: Optional[str] = None
    referred_partner_id: Optional[str] = None
    referred_partner_name: Optional[str] = None
    status: str = "pending"
    payment_method: str = "cod"
    created_at: datetime


# ---------- Product Catalog (static) ----------
# All products are custom-sized: customer enters length × width in feet+inches,
# price = sq_ft × rate_per_sqft.
PRODUCTS = [
    {
        "product_id": "mattress-50d-4inch",
        "name": "Mattress 50 Density 4 inch",
        "category": "Mattresses",
        "density": "50D",
        "thickness": "4 inch",
        "rate_per_sqft": 350,
        "description": "Premium 50 density foam mattress, 4 inch thickness. Engineered for orthopedic support and 10+ year durability. Custom-cut to your bed size.",
        "image": "https://static.prod-images.emergentagent.com/jobs/2eda4c64-c89a-4fad-b9aa-fe9278b074ca/images/f8ef72a4561bbec671c9e6671047ab40cc5456fd94a5e94cc9e05dbde9b1d1d7.png",
        "tag": "Bestseller",
        "featured": True,
    },
    {
        "product_id": "mattress-50d-6inch",
        "name": "Mattress 50 Density 6 inch",
        "category": "Mattresses",
        "density": "50D",
        "thickness": "6 inch",
        "rate_per_sqft": 495,
        "description": "Flagship 50 density foam mattress, 6 inch thickness. Maximum support and plush comfort for premium bedrooms. Hand-finished in Ahmedabad.",
        "image": "https://static.prod-images.emergentagent.com/jobs/2eda4c64-c89a-4fad-b9aa-fe9278b074ca/images/5d0d04fc342c9e17e6c627481506c372c2a97df9c0fe1328d8dedf0b1fb1f67f.png",
        "tag": "Premium",
        "featured": True,
    },
    {
        "product_id": "mattress-40d-4inch",
        "name": "Mattress 40 Density 4 inch",
        "category": "Mattresses",
        "density": "40D",
        "thickness": "4 inch",
        "rate_per_sqft": 275,
        "description": "Balanced 40 density foam mattress, 4 inch thickness. Reliable everyday comfort, ideal for guest rooms and family beds.",
        "image": "https://images.unsplash.com/photo-1631679706909-1844bbd07221?w=1200&q=80",
    },
    {
        "product_id": "mattress-40d-6inch",
        "name": "Mattress 40 Density 6 inch",
        "category": "Mattresses",
        "density": "40D",
        "thickness": "6 inch",
        "rate_per_sqft": 395,
        "description": "40 density foam mattress, 6 inch thickness. A trusted everyday choice with extra cushioning and long life.",
        "image": "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&q=80",
        "featured": True,
    },
    {
        "product_id": "mattress-32d-4inch",
        "name": "Mattress 32 Density 4 inch",
        "category": "Mattresses",
        "density": "32D",
        "thickness": "4 inch",
        "rate_per_sqft": 210,
        "description": "Affordable 32 density foam mattress, 4 inch thickness. Soft feel, lightweight — perfect for guest rooms, hostels and bunk beds.",
        "image": "https://images.unsplash.com/photo-1540518614846-7eded433c457?w=1200&q=80",
    },
    {
        "product_id": "mattress-32d-6inch",
        "name": "Mattress 32 Density 6 inch",
        "category": "Mattresses",
        "density": "32D",
        "thickness": "6 inch",
        "rate_per_sqft": 310,
        "description": "32 density foam mattress, 6 inch thickness. Plush soft comfort at an honest price. Made-to-measure in Ahmedabad.",
        "image": "https://images.unsplash.com/photo-1631049552240-59c37f38802b?w=1200&q=80",
    },
]


# ---------- Helpers ----------
def gen_referral_code(name: str) -> str:
    base = ''.join(c for c in (name or 'PARTNER').upper() if c.isalpha())[:4] or 'PRTN'
    suffix = ''.join(random.choices(string.ascii_uppercase + string.digits, k=4))
    return f"{base}{suffix}"


async def get_current_user(
    request: Request,
    session_token: Optional[str] = Cookie(None),
    authorization: Optional[str] = Header(None),
) -> Optional[dict]:
    token = session_token
    if not token and authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
    if not token:
        return None
    sess = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not sess:
        return None
    expires_at = sess.get("expires_at")
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        return None
    user = await db.users.find_one({"user_id": sess["user_id"]}, {"_id": 0})
    return user


async def require_user(user: Optional[dict] = Depends(get_current_user)) -> dict:
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user


async def require_admin(user: dict = Depends(require_user)) -> dict:
    if not user.get("is_admin"):
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# ---------- Routes: Health ----------
@api_router.get("/")
async def root():
    return {"message": "Shree Mahakali Foam & Furnishing API"}


# ---------- Routes: Auth ----------
@api_router.post("/auth/session")
async def auth_session(request: Request, response: Response):
    """Exchange session_id (from Emergent Auth hash) for a backend session."""
    body = await request.json()
    session_id = body.get("session_id")
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id is required")

    async with httpx.AsyncClient(timeout=15) as http:
        r = await http.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id},
        )
    if r.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid session")
    data = r.json()
    email = (data.get("email") or "").lower()
    name = data.get("name") or email
    picture = data.get("picture")
    session_token = data.get("session_token")
    if not email or not session_token:
        raise HTTPException(status_code=400, detail="Invalid session data")

    existing = await db.users.find_one({"email": email}, {"_id": 0})
    is_admin = email in ADMIN_EMAILS
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": name, "picture": picture, "is_admin": is_admin}},
        )
        referral_code = existing.get("referral_code") or gen_referral_code(name)
        if not existing.get("referral_code"):
            await db.users.update_one({"user_id": user_id}, {"$set": {"referral_code": referral_code}})
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        # Ensure referral_code uniqueness
        for _ in range(5):
            referral_code = gen_referral_code(name)
            if not await db.users.find_one({"referral_code": referral_code}):
                break
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "is_admin": is_admin,
            "referral_code": referral_code,
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc),
    })

    response.set_cookie(
        key="session_token",
        value=session_token,
        max_age=7 * 24 * 60 * 60,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
    )

    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return {"user": user_doc}


@api_router.get("/auth/me")
async def auth_me(user: dict = Depends(require_user)):
    return user


@api_router.post("/auth/logout")
async def auth_logout(
    response: Response,
    session_token: Optional[str] = Cookie(None),
    authorization: Optional[str] = Header(None),
):
    token = session_token
    if not token and authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
    if token:
        await db.user_sessions.delete_one({"session_token": token})
    response.delete_cookie("session_token", path="/")
    return {"ok": True}


# ---------- Routes: Products ----------
@api_router.get("/products")
async def list_products(category: Optional[str] = None, density: Optional[str] = None):
    items = PRODUCTS
    if category and category.lower() != "all":
        items = [p for p in items if p["category"].lower() == category.lower()]
    if density and density.lower() != "all":
        items = [p for p in items if p["density"].lower() == density.lower()]
    return items


@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    for p in PRODUCTS:
        if p["product_id"] == product_id:
            return p
    raise HTTPException(status_code=404, detail="Product not found")


# ---------- Routes: Referral ----------
@api_router.get("/referral/{code}")
async def validate_referral(code: str):
    partner = await db.users.find_one({"referral_code": code.upper()}, {"_id": 0})
    if not partner:
        raise HTTPException(status_code=404, detail="Invalid referral code")
    return {"valid": True, "partner_name": partner["name"], "code": partner["referral_code"]}


@api_router.get("/partner/stats")
async def partner_stats(user: dict = Depends(require_user)):
    code = user["referral_code"]
    cursor = db.orders.find({"referral_code": code}, {"_id": 0}).sort("created_at", -1)
    orders = await cursor.to_list(500)
    total_orders = len(orders)
    total_sales = sum(o.get("total", 0) for o in orders)
    # 5% commission default; owner handles manually
    commission = round(total_sales * 0.05, 2)
    return {
        "referral_code": code,
        "total_orders": total_orders,
        "total_sales": total_sales,
        "estimated_commission": commission,
        "orders": orders,
    }


# ---------- Routes: Orders ----------
PRODUCT_INDEX = {p["product_id"]: p for p in PRODUCTS}

# Custom-cut sizing limits (feet). Customer enters length × width in ft + in.
MIN_SIDE_FT = 2
MAX_SIDE_FT = 8


def _sqft_from_dim(d: Dimensions) -> float:
    length = d.length_ft + (d.length_in or 0) / 12
    width = d.width_ft + (d.width_in or 0) / 12
    return round(length * width, 2)


def _fmt_dim(d: Dimensions) -> str:
    """e.g. 6'3\" × 4'6\" (28.13 sq ft)"""
    sqft = _sqft_from_dim(d)
    return f"{d.length_ft}'{d.length_in or 0}\" × {d.width_ft}'{d.width_in or 0}\" ({sqft} sq ft)"


def _resolve_item(it: OrderItem) -> dict:
    """Validate item against catalog and return a server-trusted line item."""
    product = PRODUCT_INDEX.get(it.product_id)
    if not product:
        raise HTTPException(status_code=400, detail=f"Unknown product: {it.product_id}")
    if not it.dimensions:
        raise HTTPException(
            status_code=400,
            detail=f"Dimensions required for {product['name']}",
        )
    d = it.dimensions
    if not (MIN_SIDE_FT <= d.length_ft <= MAX_SIDE_FT and MIN_SIDE_FT <= d.width_ft <= MAX_SIDE_FT):
        raise HTTPException(
            status_code=400,
            detail=f"Each side must be between {MIN_SIDE_FT} and {MAX_SIDE_FT} feet",
        )
    if not (0 <= (d.length_in or 0) <= 11 and 0 <= (d.width_in or 0) <= 11):
        raise HTTPException(status_code=400, detail="Inches must be between 0 and 11")
    if it.quantity < 1 or it.quantity > 50:
        raise HTTPException(status_code=400, detail="Invalid quantity")

    sqft = _sqft_from_dim(d)
    rate = float(product["rate_per_sqft"])
    price = round(sqft * rate)  # nearest rupee
    return {
        "product_id": product["product_id"],
        "name": product["name"],
        "variant": _fmt_dim(d),
        "dimensions": d.model_dump(),
        "sqft": sqft,
        "rate_per_sqft": rate,
        "price": float(price),
        "quantity": int(it.quantity),
        "image": product.get("image"),
    }


@api_router.post("/orders")
async def create_order(payload: OrderCreate):
    if not payload.items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    # Server-trusted line items (ignores client-supplied price/name)
    resolved_items = [_resolve_item(it) for it in payload.items]
    subtotal = sum(it["price"] * it["quantity"] for it in resolved_items)
    delivery_fee = 0 if subtotal >= 5000 else 299
    total = subtotal + delivery_fee

    referred_partner_id = None
    referred_partner_name = None
    code = (payload.referral_code or "").strip().upper() or None
    if code:
        partner = await db.users.find_one({"referral_code": code}, {"_id": 0})
        if partner:
            referred_partner_id = partner["user_id"]
            referred_partner_name = partner["name"]
        else:
            code = None  # ignore invalid

    order_id = f"MFK{datetime.now(timezone.utc).strftime('%Y%m%d')}{uuid.uuid4().hex[:6].upper()}"
    doc = {
        "order_id": order_id,
        "items": resolved_items,
        "customer": payload.customer.model_dump(),
        "subtotal": subtotal,
        "delivery_fee": delivery_fee,
        "total": total,
        "referral_code": code,
        "referred_partner_id": referred_partner_id,
        "referred_partner_name": referred_partner_name,
        "status": "pending",
        "payment_method": "cod",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.orders.insert_one(doc)
    doc.pop("_id", None)
    return doc


# ---------- Routes: Admin ----------
@api_router.get("/admin/orders")
async def admin_orders(_: dict = Depends(require_admin)):
    cursor = db.orders.find({}, {"_id": 0}).sort("created_at", -1)
    return await cursor.to_list(1000)


@api_router.patch("/admin/orders/{order_id}")
async def admin_update_order(order_id: str, body: dict, _: dict = Depends(require_admin)):
    status = body.get("status")
    if status not in {"pending", "confirmed", "shipped", "delivered", "cancelled"}:
        raise HTTPException(status_code=400, detail="Invalid status")
    res = await db.orders.update_one({"order_id": order_id}, {"$set": {"status": status}})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    return {"ok": True}


@api_router.get("/admin/partners")
async def admin_partners(_: dict = Depends(require_admin)):
    cursor = db.users.find({}, {"_id": 0})
    users = await cursor.to_list(1000)
    out = []
    for u in users:
        orders = await db.orders.find({"referral_code": u["referral_code"]}, {"_id": 0}).to_list(1000)
        out.append({
            **u,
            "total_orders": len(orders),
            "total_sales": sum(o.get("total", 0) for o in orders),
        })
    out.sort(key=lambda x: x["total_sales"], reverse=True)
    return out


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
