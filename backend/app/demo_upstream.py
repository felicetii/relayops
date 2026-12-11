from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from datetime import datetime, timezone
import asyncio

app = FastAPI(title="RelayOps Demo Upstream", version="1.0.0")

class Order(BaseModel):
    order_id: str = Field(min_length=3, max_length=64)
    amount: float = Field(gt=0)
    currency: str = Field(default="BRL", min_length=3, max_length=3)

@app.get("/health")
def health():
    return {"status": "ok", "service": "demo-order-api"}

@app.get("/orders/{order_id}")
def get_order(order_id: str):
    if order_id == "missing":
        raise HTTPException(status_code=404, detail="Order not found")
    return {"order_id": order_id, "status": "processing", "updated_at": datetime.now(timezone.utc).isoformat()}

@app.post("/orders")
def create_order(order: Order):
    return {"accepted": True, "order": order.model_dump(), "received_at": datetime.now(timezone.utc).isoformat()}

@app.get("/simulate/slow")
async def slow():
    await asyncio.sleep(8)
    return {"status": "slow-response"}

@app.get("/simulate/failure")
def failure():
    raise HTTPException(status_code=503, detail="Demo upstream unavailable")
