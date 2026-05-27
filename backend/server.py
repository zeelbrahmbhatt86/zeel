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


class OrderItem(BaseModel):
    product_id: str
    name: Optional[str] = None  # ignored; resolved server-side from catalog
    variant: Optional[str] = None
    price: Optional[float] = None  # ignored; resolved server-side from catalog
    quantity: int
    image: Optional[str] = None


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
PRODUCTS = [
    {
        "product_id": "mahakali-50d-queen",
        "name": "Royal Comfort 50D Queen Mattress",
        "category": "Mattresses",
        "density": "50D",
        "material": "High Density Foam",
        "description": "Our flagship 50 density foam mattress, engineered for orthopedic support and 10+ year durability. Hand-crafted in Ahmedabad.",
        "sizes": [
            {"label": "6x6 Queen", "price": 14999},
            {"label": "6x5 Double", "price": 12999},
            {"label": "6x3 Single", "price": 8499},
        ],
        "image": "https://static.prod-images.emergentagent.com/jobs/2eda4c64-c89a-4fad-b9aa-fe9278b074ca/images/f8ef72a4561bbec671c9e6671047ab40cc5456fd94a5e94cc9e05dbde9b1d1d7.png",
        "featured": True,
        "tag": "Bestseller",
    },
    {
        "product_id": "mahakali-40d-double",
        "name": "Classic 40D Double Mattress",
        "category": "Mattresses",
        "density": "40D",
        "material": "Polyurethane Foam",
        "description": "Balanced firmness with reliable support, ideal for everyday comfort. A trusted choice across Gujarat.",
        "sizes": [
            {"label": "6x5 Double", "price": 9499},
            {"label": "6x4 Diwan", "price": 7499},
            {"label": "6x3 Single", "price": 5999},
        ],
        "image": "https://static.prod-images.emergentagent.com/jobs/2eda4c64-c89a-4fad-b9aa-fe9278b074ca/images/5d0d04fc342c9e17e6c627481506c372c2a97df9c0fe1328d8dedf0b1fb1f67f.png",
        "featured": True,
    },
    {
        "product_id": "mahakali-32d-single",
        "name": "Essential 32D Single Mattress",
        "category": "Mattresses",
        "density": "32D",
        "material": "Soft Foam",
        "description": "Affordable, soft-feel mattress for guest rooms and hostels. Lightweight and easy to handle.",
        "sizes": [
            {"label": "6x3 Single", "price": 3499},
            {"label": "6x2.5 Cot", "price": 2999},
        ],
        "image": "https://images.unsplash.com/photo-1631679706909-1844bbd07221?w=1200&q=80",
    },
    {
        "product_id": "mahakali-memory-foam-king",
        "name": "Super Soft Memory Foam King",
        "category": "Mattresses",
        "density": "Memory Foam",
        "material": "Visco-elastic Memory Foam",
        "description": "Body-contouring memory foam that adapts to your shape — pressure relief, no tossing, deep sleep.",
        "sizes": [
            {"label": "6.5x6 King", "price": 24999},
            {"label": "6x6 Queen", "price": 21999},
            {"label": "6x5 Double", "price": 18999},
        ],
        "image": "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&q=80",
        "featured": True,
        "tag": "Premium",
    },
    {
        "product_id": "mahakali-rubber-foam",
        "name": "Natural Rubber Foam Mattress",
        "category": "Mattresses",
        "density": "Rubber Foam",
        "material": "Latex Rubber Foam",
        "description": "Naturally cooling, hypoallergenic latex foam — exceptional bounce-back and a decade-long lifespan.",
        "sizes": [
            {"label": "6x6 Queen", "price": 27999},
            {"label": "6x5 Double", "price": 22999},
        ],
        "image": "https://images.unsplash.com/photo-1540518614846-7eded433c457?w=1200&q=80",
        "tag": "Eco",
    },
    {
        "product_id": "mahakali-orthopedic-coir",
        "name": "Orthopedic Coir + 50D Foam",
        "category": "Mattresses",
        "density": "Hybrid",
        "material": "Coconut Coir + 50D Foam",
        "description": "Doctor-recommended hybrid — firm coir base with plush 50D foam top for back support.",
        "sizes": [
            {"label": "6x6 Queen", "price": 17999},
            {"label": "6x5 Double", "price": 14999},
            {"label": "6x3 Single", "price": 9999},
        ],
        "image": "https://images.unsplash.com/photo-1631049552240-59c37f38802b?w=1200&q=80",
    },
    {
        "product_id": "mahakali-pillow-fiber",
        "name": "Cloud Fiber Pillow (Pair)",
        "category": "Pillows",
        "density": "Soft",
        "material": "Hollow Fiber",
        "description": "Plush fiber-fill pillows — soft, breathable and washable. Sold as a pair.",
        "sizes": [{"label": "17x27 Standard", "price": 999}],
        "image": "https://images.pexels.com/photos/9252955/pexels-photo-9252955.jpeg?w=1200",
    },
    {
        "product_id": "mahakali-pillow-memory",
        "name": "Cervical Memory Foam Pillow",
        "category": "Pillows",
        "density": "Memory Foam",
        "material": "Contour Memory Foam",
        "description": "Contoured cervical pillow for neck pain relief and aligned sleep posture.",
        "sizes": [{"label": "Adult Contour", "price": 1499}],
        "image": "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?w=1200&q=80",
        "tag": "Doctor's Pick",
    },
    {
        "product_id": "mahakali-cushion-set",
        "name": "Velvet Cushion Set (5 pcs)",
        "category": "Cushions",
        "density": "Soft",
        "material": "Velvet + Hollow Fiber",
        "description": "Luxe velvet cushions — set of 5 in jewel tones. Adds warmth to any sofa.",
        "sizes": [{"label": "16x16 inch", "price": 1799}],
        "image": "https://images.unsplash.com/photo-1584346133934-2a8b7b1f5f5b?w=1200&q=80",
    },
    {
        "product_id": "mahakali-cushion-foam",
        "name": "High-Density Sofa Cushion",
        "category": "Cushions",
        "density": "40D",
        "material": "40D Foam Insert",
        "description": "Replacement foam inserts for sofas — custom cuts available at the store.",
        "sizes": [{"label": "Standard 22x22", "price": 899}],
        "image": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1200&q=80",
    },
    {
        "product_id": "mahakali-curtain-blackout",
        "name": "Royal Blackout Curtains",
        "category": "Furnishings",
        "density": "—",
        "material": "Polyester Blackout",
        "description": "Heavy blackout curtains in navy and ivory — premium drape, room-darkening.",
        "sizes": [
            {"label": "5x7 ft", "price": 1499},
            {"label": "7x9 ft", "price": 2299},
        ],
        "image": "https://images.unsplash.com/photo-1513161455079-7dc1de15ef3e?w=1200&q=80",
    },
    {
        "product_id": "mahakali-bedsheet-cotton",
        "name": "300TC Cotton Bedsheet Set",
        "category": "Furnishings",
        "density": "—",
        "material": "100% Cotton",
        "description": "Crisp 300 thread-count cotton bedsheets with 2 pillow covers — soft, breathable, durable.",
        "sizes": [
            {"label": "Queen + 2 Covers", "price": 1299},
            {"label": "King + 2 Covers", "price": 1599},
        ],
        "image": "https://images.unsplash.com/photo-1583845112203-29329902332e?w=1200&q=80",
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


def _resolve_item(it: OrderItem) -> dict:
    """Validate item against catalog and return a server-trusted line item."""
    product = PRODUCT_INDEX.get(it.product_id)
    if not product:
        raise HTTPException(status_code=400, detail=f"Unknown product: {it.product_id}")
    # Match variant by label; if product has only one size and no variant sent, accept that size
    sizes = product["sizes"]
    size = None
    if it.variant:
        for s in sizes:
            if s["label"] == it.variant:
                size = s
                break
    elif len(sizes) == 1:
        size = sizes[0]
    if not size:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid variant '{it.variant}' for {product['name']}",
        )
    if it.quantity < 1 or it.quantity > 50:
        raise HTTPException(status_code=400, detail="Invalid quantity")
    return {
        "product_id": product["product_id"],
        "name": product["name"],
        "variant": size["label"],
        "price": float(size["price"]),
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
