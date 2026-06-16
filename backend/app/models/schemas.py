from pydantic import BaseModel
from typing import List, Optional

class ModbusRegister(BaseModel):
    address: int
    name: str
    type: str
    value: float
    unit: str

class Device(BaseModel):
    id: str
    name: str
    ip: str
    port: int
    slave_id: int
    online: bool
    area: str
    registers: List[ModbusRegister] = []

class BatchOperationRequest(BaseModel):
    device_ids: Optional[List[str]] = None
    area: Optional[str] = None

class BatchOperationResult(BaseModel):
    device_id: str
    success: bool
    message: str

class BatchOperationResponse(BaseModel):
    total: int
    success: int
    failed: int
    results: List[BatchOperationResult]
