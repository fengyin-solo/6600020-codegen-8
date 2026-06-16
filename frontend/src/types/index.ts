export interface ModbusRegister {
  address: number
  name: string
  type: 'coil' | 'discrete' | 'holding' | 'input'
  value: number | boolean
  unit: string
  updatedAt: number
}

export interface Device {
  id: string
  name: string
  ip: string
  port: number
  slaveId: number
  online: boolean
  area: string
  registers: ModbusRegister[]
}

export interface Alarm {
  id: string
  deviceId: string
  register: string
  message: string
  level: 'info' | 'warning' | 'critical'
  timestamp: number
  acknowledged: boolean
}

export interface BatchOperationResult {
  deviceId: string
  success: boolean
  message: string
}

export interface BatchOperationResponse {
  total: number
  success: number
  failed: number
  results: BatchOperationResult[]
}

export interface BatchOperationRequest {
  deviceIds?: string[]
  area?: string
}
