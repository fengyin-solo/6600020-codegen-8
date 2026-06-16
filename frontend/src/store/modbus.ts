import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { Device, Alarm, ModbusRegister, BatchOperationResponse } from '../types'

export const useModbusStore = defineStore('modbus', () => {
  const devices = ref<Device[]>([])
  const alarms = ref<Alarm[]>([])
  const historyData = ref<Record<string, { time: number[]; values: number[] }>>({})
  const isPolling = ref(false)
  const pollInterval = ref(1000)
  const selectedDevice = ref<Device | null>(null)
  const selectedDeviceIds = ref<Set<string>>(new Set())
  const batchResult = ref<BatchOperationResponse | null>(null)
  const showBatchResult = ref(false)
  const batchOperationLoading = ref(false)

  const criticalAlarms = computed(() => alarms.value.filter(a => a.level === 'critical' && !a.acknowledged))
  const onlineDevices = computed(() => devices.value.filter(d => d.online))

  const areas = computed(() => {
    const areaSet = new Set(devices.value.map(d => d.area))
    return Array.from(areaSet).sort()
  })

  const devicesByArea = computed(() => {
    const map: Record<string, Device[]> = {}
    for (const d of devices.value) {
      if (!map[d.area]) map[d.area] = []
      map[d.area].push(d)
    }
    return map
  })

  function getDevicesByArea(area: string) {
    return devices.value.filter(d => d.area === area)
  }

  function isAreaAllSelected(area: string) {
    const areaDevices = getDevicesByArea(area)
    if (areaDevices.length === 0) return false
    return areaDevices.every(d => selectedDeviceIds.value.has(d.id))
  }

  function toggleAreaSelection(area: string) {
    const areaDevices = getDevicesByArea(area)
    const allSelected = isAreaAllSelected(area)
    if (allSelected) {
      for (const d of areaDevices) {
        selectedDeviceIds.value.delete(d.id)
      }
    } else {
      for (const d of areaDevices) {
        selectedDeviceIds.value.add(d.id)
      }
    }
  }

  function toggleDeviceSelection(deviceId: string) {
    if (selectedDeviceIds.value.has(deviceId)) {
      selectedDeviceIds.value.delete(deviceId)
    } else {
      selectedDeviceIds.value.add(deviceId)
    }
  }

  function initMockDevices() {
    devices.value = [
      {
        id: 'dev1', name: '温湿度传感器-A区', ip: '192.168.1.101', port: 502, slaveId: 1, online: true, area: 'A区',
        registers: [
          { address: 0, name: '温度', type: 'holding', value: 25.6, unit: '°C', updatedAt: Date.now() },
          { address: 1, name: '湿度', type: 'holding', value: 62.3, unit: '%RH', updatedAt: Date.now() },
          { address: 2, name: '露点', type: 'holding', value: 17.8, unit: '°C', updatedAt: Date.now() },
        ]
      },
      {
        id: 'dev5', name: '液位计-A区', ip: '192.168.1.105', port: 502, slaveId: 5, online: true, area: 'A区',
        registers: [
          { address: 0, name: '液位', type: 'holding', value: 78.5, unit: '%', updatedAt: Date.now() },
          { address: 1, name: '温度', type: 'holding', value: 22.3, unit: '°C', updatedAt: Date.now() },
        ]
      },
      {
        id: 'dev2', name: '压力变送器-B区', ip: '192.168.1.102', port: 502, slaveId: 2, online: true, area: 'B区',
        registers: [
          { address: 0, name: '管道压力', type: 'holding', value: 3.45, unit: 'MPa', updatedAt: Date.now() },
          { address: 1, name: '差压', type: 'holding', value: 0.12, unit: 'kPa', updatedAt: Date.now() },
        ]
      },
      {
        id: 'dev6', name: '阀门控制器-B区', ip: '192.168.1.106', port: 502, slaveId: 6, online: false, area: 'B区',
        registers: [
          { address: 0, name: '开度', type: 'holding', value: 45, unit: '%', updatedAt: Date.now() },
          { address: 1, name: '状态', type: 'coil', value: false, unit: '', updatedAt: Date.now() },
        ]
      },
      {
        id: 'dev3', name: '电机控制器-C区', ip: '192.168.1.103', port: 502, slaveId: 3, online: false, area: 'C区',
        registers: [
          { address: 0, name: '转速', type: 'holding', value: 1480, unit: 'RPM', updatedAt: Date.now() },
          { address: 1, name: '电流', type: 'holding', value: 12.5, unit: 'A', updatedAt: Date.now() },
          { address: 2, name: '运行状态', type: 'coil', value: true, unit: '', updatedAt: Date.now() },
        ]
      },
      {
        id: 'dev4', name: '流量计-D区', ip: '192.168.1.104', port: 502, slaveId: 4, online: true, area: 'D区',
        registers: [
          { address: 0, name: '瞬时流量', type: 'holding', value: 156.7, unit: 'L/min', updatedAt: Date.now() },
          { address: 1, name: '累计流量', type: 'holding', value: 98234, unit: 'L', updatedAt: Date.now() },
        ]
      },
    ]
    selectedDevice.value = devices.value[0]
  }

  function simulatePoll() {
    for (const dev of devices.value) {
      if (!dev.online) continue
      for (const reg of dev.registers) {
        if (typeof reg.value === 'number') {
          const noise = (Math.random() - 0.5) * reg.value * 0.02
          reg.value = Math.round((reg.value + noise) * 100) / 100
          reg.updatedAt = Date.now()
          const key = `${dev.id}_${reg.address}`
          if (!historyData.value[key]) historyData.value[key] = { time: [], values: [] }
          historyData.value[key].time.push(Date.now())
          historyData.value[key].values.push(reg.value)
          if (historyData.value[key].time.length > 100) {
            historyData.value[key].time.shift()
            historyData.value[key].values.shift()
          }
          if (reg.name === '温度' && reg.value > 28) {
            alarms.value.unshift({
              id: `a_${Date.now()}`, deviceId: dev.id, register: reg.name,
              message: `${dev.name} ${reg.name}超限: ${reg.value}${reg.unit}`,
              level: reg.value > 30 ? 'critical' : 'warning',
              timestamp: Date.now(), acknowledged: false
            })
          }
        }
      }
    }
    if (alarms.value.length > 50) alarms.value = alarms.value.slice(0, 50)
  }

  function acknowledgeAlarm(id: string) {
    const a = alarms.value.find(a => a.id === id)
    if (a) a.acknowledged = true
  }

  function toggleDevice(id: string) {
    const d = devices.value.find(d => d.id === id)
    if (d) d.online = !d.online
  }

  async function batchStart(area?: string) {
    batchOperationLoading.value = true
    try {
      const body: any = {}
      if (area) {
        body.area = area
      } else if (selectedDeviceIds.value.size > 0) {
        body.device_ids = Array.from(selectedDeviceIds.value)
      } else {
        return
      }
      const res = await fetch('/api/modbus/batch/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      const data = await res.json()
      const result: BatchOperationResponse = {
        total: data.total,
        success: data.success,
        failed: data.failed,
        results: data.results.map((r: any) => ({
          deviceId: r.device_id,
          success: r.success,
          message: r.message
        }))
      }
      batchResult.value = result
      showBatchResult.value = true
      for (const r of result.results) {
        const d = devices.value.find(dev => dev.id === r.deviceId)
        if (d && r.success) d.online = true
      }
    } catch (e) {
      console.error('批量启动失败', e)
    } finally {
      batchOperationLoading.value = false
    }
  }

  async function batchStop(area?: string) {
    batchOperationLoading.value = true
    try {
      const body: any = {}
      if (area) {
        body.area = area
      } else if (selectedDeviceIds.value.size > 0) {
        body.device_ids = Array.from(selectedDeviceIds.value)
      } else {
        return
      }
      const res = await fetch('/api/modbus/batch/stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      const data = await res.json()
      const result: BatchOperationResponse = {
        total: data.total,
        success: data.success,
        failed: data.failed,
        results: data.results.map((r: any) => ({
          deviceId: r.device_id,
          success: r.success,
          message: r.message
        }))
      }
      batchResult.value = result
      showBatchResult.value = true
      for (const r of result.results) {
        const d = devices.value.find(dev => dev.id === r.deviceId)
        if (d && r.success) d.online = false
      }
    } catch (e) {
      console.error('批量停止失败', e)
    } finally {
      batchOperationLoading.value = false
    }
  }

  function closeBatchResult() {
    showBatchResult.value = false
    batchResult.value = null
  }

  return {
    devices, alarms, historyData, isPolling, pollInterval, selectedDevice,
    selectedDeviceIds, batchResult, showBatchResult, batchOperationLoading,
    criticalAlarms, onlineDevices, areas, devicesByArea,
    initMockDevices, simulatePoll, acknowledgeAlarm, toggleDevice,
    toggleDeviceSelection, toggleAreaSelection, isAreaAllSelected,
    getDevicesByArea, batchStart, batchStop, closeBatchResult
  }
})
