from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, Optional
from uuid import uuid4

from pydantic import BaseModel, Field


class ProxyRequest(BaseModel):
    method: str = Field(..., description="HTTP method (GET, POST, PUT, DELETE, PATCH, HEAD, OPTIONS)")
    url: str = Field(..., description="Target URL")
    headers: Dict[str, str] = Field(default_factory=dict, description="Request headers")
    body: Optional[Any] = Field(default=None, description="Request body (JSON or string)")
    params: Dict[str, str] = Field(default_factory=dict, description="Query parameters")


class ProxyResponse(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid4()))
    status_code: int
    headers: Dict[str, str]
    body: Any
    elapsed_ms: float
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    request: ProxyRequest


class CollectionItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid4()))
    name: str
    request: ProxyRequest
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CollectionCreate(BaseModel):
    name: str
    request: ProxyRequest


class ErrorResponse(BaseModel):
    detail: str
