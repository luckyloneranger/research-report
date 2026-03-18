import redis.asyncio as aioredis

from app.config import settings


async def get_redis():
    r = aioredis.from_url(settings.redis_url)
    try:
        yield r
    finally:
        await r.aclose()
