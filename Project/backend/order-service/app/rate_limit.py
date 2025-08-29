import os
from fastapi import HTTPException, Request
from redis import Redis

def get_redis():
    url = os.getenv("REDIS_URL")
    if not url: return None
    try: return Redis.from_url(url, decode_responses=True)
    except Exception: return None

def limiter(max_req=60, window=60):
    r = get_redis()
    async def dependency(request: Request):
        if not r: return
        uid = request.headers.get("x-user-limit") or request.client.host
        key = f"rl:{request.url.path}:{uid}"
        cur = r.get(key)
        if cur is None:
            r.setex(key, window, 1)
        else:
            val = int(cur) + 1
            if val > max_req:
                raise HTTPException(429, "Too Many Requests")
            r.incr(key)
    return dependency
