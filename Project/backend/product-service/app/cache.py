import json
from typing import Optional, Any

# Simple in-memory cache
_cache = {}

def cache_get(key: str) -> Optional[Any]:
    """Get value from cache"""
    return _cache.get(key)

def cache_set(key: str, value: Any, ttl: int = 30) -> None:
    """Set value in cache"""
    _cache[key] = value

def cache_delete(pattern: str) -> None:
    """Delete cache entries matching pattern"""
    keys_to_delete = []
    for key in _cache.keys():
        if pattern.replace('*', '') in key:
            keys_to_delete.append(key)
    
    for key in keys_to_delete:
        del _cache[key]
