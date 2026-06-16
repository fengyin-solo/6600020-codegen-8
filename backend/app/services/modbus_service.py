"""Modbus service with mock data (replace with pymodbus for production)."""
import random
from typing import List, Dict, Any, Optional

MOCK_DEVICES = [
    {"id": "dev1", "name": "温湿度传感器-A区", "ip": "192.168.1.101", "port": 502, "slave_id": 1, "online": True, "area": "A区"},
    {"id": "dev2", "name": "压力变送器-B区", "ip": "192.168.1.102", "port": 502, "slave_id": 2, "online": True, "area": "B区"},
    {"id": "dev3", "name": "电机控制器-C区", "ip": "192.168.1.103", "port": 502, "slave_id": 3, "online": False, "area": "C区"},
    {"id": "dev4", "name": "流量计-D区", "ip": "192.168.1.104", "port": 502, "slave_id": 4, "online": True, "area": "D区"},
    {"id": "dev5", "name": "液位计-A区", "ip": "192.168.1.105", "port": 502, "slave_id": 5, "online": True, "area": "A区"},
    {"id": "dev6", "name": "阀门控制器-B区", "ip": "192.168.1.106", "port": 502, "slave_id": 6, "online": False, "area": "B区"},
]

def get_device_status() -> List[Dict[str, Any]]:
    return MOCK_DEVICES

def read_registers(device_id: str, address: int, count: int) -> Dict[str, Any]:
    """Read registers via pymodbus (mock implementation)."""
    values = [round(random.uniform(0, 100), 2) for _ in range(count)]
    return {"device_id": device_id, "address": address, "values": values}

def _find_device(device_id: str) -> Optional[Dict[str, Any]]:
    for d in MOCK_DEVICES:
        if d["id"] == device_id:
            return d
    return None

def _get_devices_by_area(area: str) -> List[Dict[str, Any]]:
    return [d for d in MOCK_DEVICES if d["area"] == area]

def _get_target_devices(device_ids: Optional[List[str]] = None, area: Optional[str] = None) -> List[Dict[str, Any]]:
    if device_ids:
        devices = []
        for did in device_ids:
            d = _find_device(did)
            if d:
                devices.append(d)
        return devices
    if area:
        return _get_devices_by_area(area)
    return []

def batch_start(device_ids: Optional[List[str]] = None, area: Optional[str] = None) -> Dict[str, Any]:
    """批量启动采集。"""
    devices = _get_target_devices(device_ids, area)
    results = []
    for d in devices:
        if d["online"]:
            results.append({"device_id": d["id"], "success": True, "message": "设备已在运行"})
        else:
            d["online"] = True
            results.append({"device_id": d["id"], "success": True, "message": "启动成功"})
    success_count = sum(1 for r in results if r["success"])
    return {
        "total": len(results),
        "success": success_count,
        "failed": len(results) - success_count,
        "results": results
    }

def batch_stop(device_ids: Optional[List[str]] = None, area: Optional[str] = None) -> Dict[str, Any]:
    """批量停止采集。"""
    devices = _get_target_devices(device_ids, area)
    results = []
    for d in devices:
        if not d["online"]:
            results.append({"device_id": d["id"], "success": True, "message": "设备已停止"})
        else:
            d["online"] = False
            results.append({"device_id": d["id"], "success": True, "message": "停止成功"})
    success_count = sum(1 for r in results if r["success"])
    return {
        "total": len(results),
        "success": success_count,
        "failed": len(results) - success_count,
        "results": results
    }

def get_areas() -> List[str]:
    """获取所有区域列表。"""
    areas = set()
    for d in MOCK_DEVICES:
        areas.add(d["area"])
    return sorted(list(areas))
