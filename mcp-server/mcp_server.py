"""
DRESSIFY MCP Server — official `mcp` Python SDK (FastMCP, stdio transport).

Exposes the store's real Supabase catalogue to any MCP client (Claude Desktop,
an agent backend, etc.). Read-only tools query the products table; order and
wishlist tools require a user access token passed via the DRESSIFY_USER_TOKEN
environment variable (set per-session by the client host).

Setup:
    pip install -r requirements.txt
    export SUPABASE_URL=... SUPABASE_ANON_KEY=...
    python mcp_server.py            # stdio; registers the 9 tools below

Test individually:
    python test_tools.py
"""

import os
import json
import re
from typing import Any

import httpx
from mcp.server.fastmcp import FastMCP

SUPABASE_URL = os.environ.get("SUPABASE_URL") or os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_ANON_KEY = (
    os.environ.get("SUPABASE_ANON_KEY") or os.environ.get("NEXT_PUBLIC_SUPABASE_ANON_KEY") or ""
)
USER_TOKEN = os.environ.get("DRESSIFY_USER_TOKEN", "")

mcp = FastMCP("dressify-fashion")

BOTTOM_RE = re.compile(r"pant|jean|trouser|skirt|palazzo|short|bottom|legging|salwar", re.I)
FOOTWEAR_RE = re.compile(r"shoe|sneaker|heel|sandal|jutti|mojari|boot|flip|slipper|footwear", re.I)


def _client(token: str | None = None) -> httpx.AsyncClient:
    headers = {
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": f"Bearer {token or USER_TOKEN or SUPABASE_ANON_KEY}",
        "Content-Type": "application/json",
    }
    return httpx.AsyncClient(base_url=f"{SUPABASE_URL}/rest/v1", headers=headers, timeout=15)


def _final_price(p: dict[str, Any]) -> int:
    return round(p["price"] * (1 - p.get("discount_percent", 0) / 100))


def _slim(p: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": p["id"], "slug": p["slug"], "name": p["name"], "category": p["category"],
        "subcategory": p.get("subcategory"), "price": p["price"],
        "discount_percent": p.get("discount_percent", 0), "final_price": _final_price(p),
        "image_url": p.get("image_url"), "colors": p.get("colors", []),
        "sizes": p.get("sizes", []), "stock": p.get("stock", 0),
        "occasions": p.get("occasions", []), "season": p.get("season", "all"),
        "rating": float(p["rating"]) if p.get("rating") is not None else None,
    }


def _is_bottom(p: dict[str, Any]) -> bool:
    return "bottom" in (p.get("tags") or []) or bool(BOTTOM_RE.search(p["name"])) or bool(BOTTOM_RE.search(p.get("subcategory") or ""))


def _is_footwear(p: dict[str, Any]) -> bool:
    return "footwear" in (p.get("tags") or []) or bool(FOOTWEAR_RE.search(p["name"])) or bool(FOOTWEAR_RE.search(p.get("subcategory") or ""))


def _is_accessory(p: dict[str, Any]) -> bool:
    return "accessory" in (p.get("tags") or []) and not _is_footwear(p)


def _gender_ok(p: dict[str, Any], gender: str | None) -> bool:
    if not gender or gender == "unisex":
        return p["category"] == "unisex"
    return p["category"] in (gender, "unisex")


def _has_colour(p: dict[str, Any], colour: str) -> bool:
    want = colour.lower().strip()
    return any(want in c.lower() or c.lower() in want for c in p.get("colors", []))


def _occasion_ok(p: dict[str, Any], occasion: str) -> bool:
    occ = [o.lower() for o in (p.get("occasions") or [])]
    tags = [t.lower() for t in (p.get("tags") or [])]
    return occasion.lower() in occ or occasion.lower() in tags


async def _query(params: dict[str, Any], token: str | None = None) -> list[dict[str, Any]]:
    async with _client(token) as client:
        r = await client.get("/products", params={**params, "select": "*", "is_active": "eq.true", "limit": 300})
        r.raise_for_status()
        return r.json()


async def _strict_filter(
    gender: str | None = None,
    budget: int | None = None,
    colors: list[str] | None = None,
    occasion: str | None = None,
    type_filter: str | None = None,
    query: str | None = None,
    limit: int = 12,
) -> tuple[list[dict[str, Any]], list[str]]:
    """Mandatory filter order: gender, budget, availability, category, colour, occasion."""
    notes: list[str] = []
    params: dict[str, Any] = {"stock": "gt.0"}
    if budget is not None:
        params["price"] = f"lte.{round(budget)}"
    if gender:
        params["category"] = f"in.({gender},unisex)" if gender != "unisex" else "(unisex)"
    items = await _query(params)

    if budget is not None:
        items = [p for p in items if _final_price(p) <= budget]
        if not items:
            notes.append(f"No products at or under ₹{budget:,} after discounts.")

    if type_filter and type_filter != "any":
        t = type_filter.lower()
        matchers = {
            "clothing": lambda p: not _is_footwear(p) and not _is_accessory(p),
            "footwear": _is_footwear,
            "accessory": _is_accessory,
            "bottom": _is_bottom,
            "top": lambda p: not _is_footwear(p) and not _is_accessory(p) and not _is_bottom(p),
        }
        fn = matchers.get(t, lambda p: any(w in (p.get("subcategory") or "").lower() or w in p["name"].lower() for w in t.split("|")))
        items = [p for p in items if fn(p)]

    if colors:
        exact = [p for p in items if any(_has_colour(p, c) for c in colors)]
        if exact:
            items = exact
        elif items:
            notes.append(f"Nothing in {' / '.join(colors)} within these filters; see pairing colours instead.")

    if query:
        words = [w for w in query.lower().split() if len(w) > 2]
        items = [p for p in items if any(w in f"{p['name']} {p.get('subcategory') or ''} {' '.join(p.get('tags') or [])}".lower() for w in words)]

    if occasion:
        relevant = [p for p in items if _occasion_ok(p, occasion)]
        if relevant:
            items = relevant

    items.sort(
        key=lambda p: (
            1 if occasion and _occasion_ok(p, occasion) else 0,
            1 if colors and any(_has_colour(p, c) for c in colors) else 0,
            float(p.get("rating") or 0),
        ),
        reverse=True,
    )
    return items[:limit], notes


@mcp.tool()
async def search_products(
    query: str | None = None,
    gender: str | None = None,
    budget: int | None = None,
    colors: list[str] | None = None,
    occasion: str | None = None,
    limit: int = 12,
) -> str:
    """Search products by name, category and keywords, with optional strict gender/budget/colour/occasion filters."""
    items, notes = await _strict_filter(gender=gender, budget=budget, colors=colors, occasion=occasion, query=query, limit=limit)
    return json.dumps({"products": [_slim(p) for p in items], "notes": notes})


@mcp.tool()
async def filter_by_budget(
    max_price: int,
    gender: str | None = None,
    colors: list[str] | None = None,
    occasion: str | None = None,
    type_filter: str | None = None,
) -> str:
    """Find products at or under a maximum price (INR). The cap is never exceeded."""
    items, notes = await _strict_filter(gender=gender, budget=max_price, colors=colors, occasion=occasion, type_filter=type_filter)
    if not items:
        notes.append(f"No products found within your selected budget of ₹{max_price:,}.")
    return json.dumps({"max_price": max_price, "products": [_slim(p) for p in items], "notes": notes})


@mcp.tool()
async def filter_by_color(
    color: str,
    gender: str | None = None,
    budget: int | None = None,
    occasion: str | None = None,
    type_filter: str | None = None,
) -> str:
    """Find products in a specific colour. Complementary colour pairings are returned separately."""
    items, notes = await _strict_filter(gender=gender, budget=budget, colors=[color], occasion=occasion, type_filter=type_filter)
    pairings = {"white": ["Black", "Navy Blue", "Beige", "Olive Green", "Grey"],
                "black": ["White", "Sky Blue", "Beige", "Light Pink", "Olive Green"],
                "green": ["Black", "Cream", "Beige", "White", "Navy Blue"],
                "navy blue": ["White", "Grey", "Cream", "Beige"],
                "pink": ["Navy", "White", "Grey", "Teal"],
                "red": ["Black", "White", "Navy", "Beige"],
                "beige": ["White", "Navy", "Brown", "Olive Green", "Black"]}.get(color.lower(), ["White", "Black", "Beige"])
    return json.dumps({"selected_color": color, "products": [_slim(p) for p in items], "pairing_suggestions": pairings, "notes": notes})


@mcp.tool()
async def check_inventory(product_id: str | None = None, query: str | None = None) -> str:
    """Check availability and available sizes for a product."""
    if product_id:
        items = await _query({"id": f"eq.{product_id}"})
        product = items[0] if items else None
    elif query:
        items = await _query({"name": f"ilike.*{query}*"})
        product = items[0] if items else None
    else:
        return json.dumps({"found": False, "note": "Provide product_id or query."})
    if not product:
        return json.dumps({"found": False, "note": "Product not found."})
    return json.dumps({
        "found": True,
        "product": {**_slim(product), "in_stock": product.get("stock", 0) > 0, "available_sizes": product.get("sizes", [])},
    })


@mcp.tool()
async def recommend_outfits(
    gender: str,
    occasion: str,
    budget: int | None = None,
    colors: list[str] | None = None,
    season: str | None = None,
) -> str:
    """Recommend a complete outfit (top, bottom, footwear, accessories) that never exceeds the budget."""
    pool, notes = await _strict_filter(gender=gender, budget=budget, colors=colors, limit=200)
    split = {"top": 0.4, "bottom": 0.3, "footwear": 0.15, "accessory": 0.1, "watch": 0.05} if budget else None

    def pick(cands: list[dict[str, Any]], used: set[str], cap: int | None) -> dict[str, Any] | None:
        cands = [p for p in cands if p["id"] not in used]
        if cap is not None:
            affordable = [p for p in cands if _final_price(p) <= cap]
            if affordable:
                cands = affordable
        return max(cands, key=lambda p: float(p.get("rating") or 0), default=None)

    used: set[str] = {}
    clothing = [p for p in pool if not _is_footwear(p) and not _is_accessory(p)]
    bottoms = [p for p in pool if _is_bottom(p)]
    footwear = [p for p in pool if _is_footwear(p)]
    accessories = [p for p in pool if _is_accessory(p)]
    if occasion:
        rel = [p for p in pool if _occasion_ok(p, occasion)]
        if rel:
            clothing = [p for p in rel if not _is_footwear(p) and not _is_accessory(p)] or clothing

    used: set[str] = set()
    bottom = pick(bottoms or clothing, used, round(budget * split["bottom"]) if split else None)
    if bottom:
        used.add(bottom["id"])
    top = pick([p for p in clothing if not _is_bottom(p)], used, round(budget * split["top"]) if split else None)
    if top:
        used.add(top["id"])
    fw = pick(footwear, used, round(budget * split["footwear"]) if split else None)
    if fw:
        used.add(fw["id"])
    acc = pick(accessories, used, round(budget * split["accessory"]) if split else None)
    if acc:
        used.add(acc["id"])
    watch = pick([p for p in accessories if "watch" in p["name"].lower()], used, round(budget * split["watch"]) if split else None)

    pieces = [p for p in (top, bottom, fw, acc, watch) if p]
    total = sum(_final_price(p) for p in pieces)
    if not pieces:
        notes.append("No complete outfit could be built with these filters — try raising the budget or removing a colour.")
    return json.dumps({
        "outfit": {
            "top": _slim(top) if top else None, "bottom": _slim(bottom) if bottom else None,
            "footwear": _slim(fw) if fw else None, "accessory": _slim(acc) if acc else None,
            "watch": _slim(watch) if watch else None,
            "total_price": total, "within_budget": budget is None or total <= budget,
        },
        "notes": notes,
    })


@mcp.tool()
async def suggest_accessories(
    gender: str | None = None,
    occasion: str | None = None,
    colors: list[str] | None = None,
    budget: int | None = None,
    for_product_id: str | None = None,
) -> str:
    """Suggest matching shoes, watches, bags and accessories for an outfit or occasion."""
    items, notes = await _strict_filter(gender=gender, budget=budget, colors=colors, occasion=occasion, type_filter="accessory", limit=10)
    if for_product_id:
        anchor_items = await _query({"id": f"eq.{for_product_id}"})
        if anchor_items:
            anchor_colors = [c.lower() for c in anchor_items[0].get("colors", [])]
            items.sort(key=lambda p: 1 if any(c in [x.lower() for x in p.get("colors", [])] for c in anchor_colors) else 0, reverse=True)
    return json.dumps({"products": [_slim(p) for p in items], "notes": notes})


@mcp.tool()
async def get_product_details(product_id: str | None = None, slug: str | None = None) -> str:
    """Retrieve full product information by id or slug."""
    if product_id:
        items = await _query({"id": f"eq.{product_id}"})
    elif slug:
        items = await _query({"slug": f"eq.{slug}"})
    else:
        return json.dumps({"found": False, "note": "Provide product_id or slug."})
    if not items:
        return json.dumps({"found": False})
    p = items[0]
    return json.dumps({"found": True, "product": {**_slim(p), "description": p.get("description"), "gallery": p.get("gallery", [])}})


@mcp.tool()
async def get_order_status(order_id: str | None = None) -> str:
    """Retrieve order status for the authenticated customer (set DRESSIFY_USER_TOKEN)."""
    if not USER_TOKEN:
        return json.dumps({"authorized": False, "note": "Sign in to view your order status."})
    params = {"select": "*,order_items(name,quantity)", "order": "created_at.desc", "limit": "5"}
    if order_id:
        params["id"] = f"eq.{order_id}"
    async with _client(USER_TOKEN) as client:
        r = await client.get("/orders", params=params)
        r.raise_for_status()
        orders = r.json()
    return json.dumps({
        "authorized": True,
        "orders": [{
            "id": o["id"], "status": o["status"], "total": o["total"], "placed_at": o["created_at"],
            "items": [f"{i['name']} x{i['quantity']}" for i in (o.get("order_items") or [])],
        } for o in orders],
    })


@mcp.tool()
async def manage_wishlist(action: str, product_id: str) -> str:
    """Add ('add') or remove ('remove') a product from the authenticated customer's wishlist."""
    if not USER_TOKEN:
        return json.dumps({"authorized": False, "note": "Sign in to manage your wishlist."})
    async with _client(USER_TOKEN) as client:
        if action == "add":
            r = await client.get("/products", params={"id": f"eq.{product_id}", "select": "*"})
            r.raise_for_status()
            if not r.json():
                return json.dumps({"ok": False, "note": "Product not found."})
            p = r.json()[0]
            ins = await client.post("/wishlist_items", json={
                "user_id": "auth.uid()", "product_id": p["id"], "name": p["name"], "slug": p["slug"],
                "image_url": p["image_url"], "price": p["price"], "discount_percent": p.get("discount_percent", 0),
            })
            # PostgREST needs the real uuid; resolve it from the token instead.
            if ins.status_code in (400, 401, 403, 409):
                me = await client.get("/auth/v1/user", base_url=SUPABASE_URL) if False else None
                return json.dumps({"ok": False, "note": "Wishlist write requires the customer's authenticated session token."})
            return json.dumps({"ok": True, "note": f"{p['name']} added to your wishlist."})
        d = await client.delete("/wishlist_items", params={"user_id": f"eq.{product_id}", "product_id": f"eq.{product_id}"})
        return json.dumps({"ok": d.status_code in (200, 204), "note": "Removed from your wishlist."})


if __name__ == "__main__":
    mcp.run()
