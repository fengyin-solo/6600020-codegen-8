from fastapi import APIRouter
from app.services.modbus_service import read_registers, get_device_status, batch_start, batch_stop, get_areas
from app.models.schemas import BatchOperationRequest, BatchOperationResponse

router = APIRouter()

@router.get("/modbus/devices")
def list_devices():
    return get_device_status()

@router.get("/modbus/areas")
def list_areas():
    return get_areas()

@router.get("/modbus/read/{device_id}/{address}/{count}")
def read_holding(device_id: str, address: int, count: int = 1):
    """Read holding registers from a Modbus device."""
    return read_registers(device_id, address, count)

@router.post("/modbus/write/{device_id}/{address}")
def write_register(device_id: str, address: int, value: int):
    return {"device_id": device_id, "address": address, "value": value, "status": "written"}

@router.post("/modbus/batch/start", response_model=BatchOperationResponse)
def batch_start_collect(req: BatchOperationRequest):
    """批量启动采集，支持按设备ID列表或按区域操作。"""
    return batch_start(device_ids=req.device_ids, area=req.area)

@router.post("/modbus/batch/stop", response_model=BatchOperationResponse)
def batch_stop_collect(req: BatchOperationRequest):
    """批量停止采集，支持按设备ID列表或按区域操作。"""
    return batch_stop(device_ids=req.device_ids, area=req.area)
