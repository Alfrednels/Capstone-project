try:
    from fastapi import FastAPI, Request, Response, HTTPException
    from fastapi.middleware.cors import CORSMiddleware
    from starlette.responses import JSONResponse
    import httpx
    from settings import settings
except ImportError as e:
    print(f"❌ Import error: {e}")
    print("Please install required packages: pip install fastapi uvicorn httpx")
    raise

app = FastAPI(title="E-Commerce API Gateway")

# -------------------------------- CORS (frontend-friendly)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],      # tighten in prod
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------- helper: copy headers safely (strip hop-by-hop)
HOP_BY_HOP = {
    "connection", "keep-alive", "proxy-authenticate", "proxy-authorization",
    "te", "trailers", "transfer-encoding", "upgrade"
}

def filtered_headers(headers):
    return {k: v for k, v in headers.items() if k.lower() not in HOP_BY_HOP}

# --------------- core proxy
async def proxy(request: Request, target_base: str, suffix: str) -> Response:
    target_url = f"{target_base}{suffix}"
    method = request.method

    # query string as-is
    query = request.url.query

    # body (for POST/PUT/PATCH/DELETE with body)
    body = await request.body()

    # headers
    headers = filtered_headers(request.headers)

    timeout = httpx.Timeout(10.0, read=20.0)
    async with httpx.AsyncClient(timeout=timeout) as client:
        try:
            resp = await client.request(
                method=method,
                url=target_url if not query else f"{target_url}?{query}",
                content=body,
                headers=headers,
            )
        except httpx.ConnectError:
            raise HTTPException(status_code=502, detail="Target service is down")
        except httpx.ReadTimeout:
            raise HTTPException(status_code=504, detail="Target service timeout")

    # pass through status + body + selected headers
    return Response(
        content=resp.content,
        status_code=resp.status_code,
        headers=filtered_headers(resp.headers),
        media_type=resp.headers.get("content-type", None),
    )

# ---------------- health
@app.get("/health")
def health():
    return {"status": "ok", "gateway": True}

# ---------------- Users (maps to user-service:8001)
# Common routes: /register, /login, /users/{id}, etc.
@app.api_route("/users/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def users_any(request: Request, path: str):
    return await proxy(request, settings.user_service, f"/users/{path}")

@app.post("/register/")
async def register(request: Request):
    return await proxy(request, settings.user_service, "/register/")

@app.post("/create-admin/")
async def create_admin(request: Request):
    return await proxy(request, settings.user_service, "/create-admin/")

@app.post("/login/")
async def login(request: Request):
    return await proxy(request, settings.user_service, "/login/")

@app.post("/admin-login/")
async def admin_login(request: Request):
    return await proxy(request, settings.user_service, "/admin-login/")

# ---------------- Products (maps to product-service:8002)
# Full pass-through for /products and nested paths
@app.api_route("/products", methods=["GET", "POST"])
async def products_root(request: Request):
    return await proxy(request, settings.product_service, "/products")

@app.api_route("/products/", methods=["GET", "POST"])
async def products_root_slash(request: Request):
    return await proxy(request, settings.product_service, "/products/")

@app.api_route("/products/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def products_any(request: Request, path: str):
    return await proxy(request, settings.product_service, f"/products/{path}")

# Admin products routes
@app.api_route("/admin/products", methods=["GET", "POST"])
async def admin_products_root(request: Request):
    return await proxy(request, settings.product_service, "/admin/products")

@app.api_route("/admin/products/", methods=["GET", "POST"])
async def admin_products_root_slash(request: Request):
    return await proxy(request, settings.product_service, "/admin/products/")

@app.api_route("/admin/products/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def admin_products_any(request: Request, path: str):
    return await proxy(request, settings.product_service, f"/admin/products/{path}")

# ---------------- Orders (maps to order-service:8003)
@app.api_route("/orders", methods=["GET", "POST"])
async def orders_root(request: Request):
    return await proxy(request, settings.order_service, "/orders")

@app.api_route("/orders/", methods=["GET", "POST"])
async def orders_root_slash(request: Request):
    return await proxy(request, settings.order_service, "/orders/")

@app.api_route("/orders/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def orders_any(request: Request, path: str):
    return await proxy(request, settings.order_service, f"/orders/{path}")

# -------------- nice errors
@app.exception_handler(HTTPException)
async def http_error_handler(_, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
