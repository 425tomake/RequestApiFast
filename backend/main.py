from __future__ import annotations

import ipaddress
import time
from collections import deque
from typing import Any, Deque, Dict, List
from urllib.parse import urlparse

import httpx
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from models import (
    CollectionCreate,
    CollectionItem,
    ErrorResponse,
    ProxyRequest,
    ProxyResponse,
)

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------

app = FastAPI(
    title="RequestApiFast",
    description="A lightweight web-based API testing tool — portfolio project.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# In-memory storage
# ---------------------------------------------------------------------------

MAX_HISTORY = 100
_history: Deque[ProxyResponse] = deque(maxlen=MAX_HISTORY)
_collections: Dict[str, CollectionItem] = {}
def _is_private_host(url: str) -> bool:
    """Return True if the URL resolves to a private/loopback/reserved address."""
    try:
        parsed = urlparse(url)
        host = parsed.hostname or ""
        # Reject obvious loopback/internal hostnames
        if host.lower() in ("localhost", "0.0.0.0"):
            return True
        addr = ipaddress.ip_address(host)
        return addr.is_private or addr.is_loopback or addr.is_reserved or addr.is_link_local
    except ValueError:
        # Not an IP address — hostname-based URLs are allowed
        return False





@app.get("/", tags=["meta"])
async def root() -> Dict[str, str]:
    return {"message": "RequestApiFast API is running 🚀", "docs": "/docs"}


@app.post(
    "/proxy",
    response_model=ProxyResponse,
    responses={502: {"model": ErrorResponse}},
    tags=["proxy"],
    summary="Proxy an HTTP request",
)
async def proxy(req: ProxyRequest) -> ProxyResponse:
    """Forward the request to the target URL and return the response."""
    allowed_methods = {"GET", "POST", "PUT", "DELETE", "PATCH", "HEAD", "OPTIONS"}
    method = req.method.upper()
    if method not in allowed_methods:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Method '{method}' is not allowed. Choose from: {', '.join(sorted(allowed_methods))}",
        )

    if _is_private_host(req.url):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Requests to private or loopback addresses are not allowed.",
        )

    try:
        async with httpx.AsyncClient(follow_redirects=True, timeout=30.0) as client:
            start = time.monotonic()
            response = await client.request(
                method=method,
                url=req.url,
                headers=req.headers,
                params=req.params,
                json=req.body if isinstance(req.body, (dict, list)) else None,
                content=req.body if isinstance(req.body, str) else None,
            )
            elapsed_ms = (time.monotonic() - start) * 1000

        try:
            body: Any = response.json()
        except Exception:
            body = response.text

        proxy_resp = ProxyResponse(
            status_code=response.status_code,
            headers=dict(response.headers),
            body=body,
            elapsed_ms=round(elapsed_ms, 2),
            request=req,
        )
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Request failed: {exc}",
        ) from exc

    _history.appendleft(proxy_resp)
    return proxy_resp


# ---------------------------------------------------------------------------
# History
# ---------------------------------------------------------------------------


@app.get(
    "/history",
    response_model=List[ProxyResponse],
    tags=["history"],
    summary="Get request history",
)
async def get_history(limit: int = 20) -> List[ProxyResponse]:
    """Return the most recent proxied requests (newest first)."""
    return list(_history)[:limit]


@app.delete(
    "/history",
    status_code=status.HTTP_204_NO_CONTENT,
    tags=["history"],
    summary="Clear request history",
)
async def clear_history() -> None:
    _history.clear()


# ---------------------------------------------------------------------------
# Collections
# ---------------------------------------------------------------------------


@app.get(
    "/collections",
    response_model=List[CollectionItem],
    tags=["collections"],
    summary="List saved collections",
)
async def list_collections() -> List[CollectionItem]:
    return list(_collections.values())


@app.post(
    "/collections",
    response_model=CollectionItem,
    status_code=status.HTTP_201_CREATED,
    tags=["collections"],
    summary="Save a request to a collection",
)
async def create_collection(payload: CollectionCreate) -> CollectionItem:
    item = CollectionItem(name=payload.name, request=payload.request)
    _collections[item.id] = item
    return item


@app.delete(
    "/collections/{item_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    tags=["collections"],
    summary="Delete a saved collection item",
)
async def delete_collection(item_id: str) -> None:
    if item_id not in _collections:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Item not found")
    del _collections[item_id]
