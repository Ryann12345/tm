<template>
  <div class="app-container">
    <div class="main-layout">
      <div class="left-panel">
        <LeftPanel 
          :columns="columns"
          :dataLoaded="dataLoaded"
          @import-csv="handleImportCsv"
          @column-type-change="handleColumnTypeChange"
        />
      </div>
      
      <div class="center-panel">
        <CenterPanel 
          :originalData="originalData"
          :maskedData="maskedData"
          :columns="columns"
          :errorCells="errorCells"
          @scroll-sync="handleScrollSync"
        />
      </div>
      
      <div class="right-panel">
        <RightPanel 
          :columns="columns"
          :strategies="strategies"
          @strategy-change="handleStrategyChange"
          @mask="handleMask"
          @export="handleExport"
        />
      </div>
    </div>
    
    <div class="bottom-panel">
      <LogPanel :logs="logs" />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import LeftPanel from './components/LeftPanel.vue'
import CenterPanel from './components/CenterPanel.vue'
import RightPanel from './components/RightPanel.vue'
import LogPanel from './components/LogPanel.vue'
import {
  importCsv,
  exportCsv,
  recognizeFieldType,
  maskValue,
  validateField
} from './core/dataEngine'
import { logLevels, addLog, createLogEntry } from './core/logger'

const dataLoaded = ref(false)
const originalData = ref([])
const maskedData = ref([])
const columns = ref([])
const strategies = ref({})
const logs = ref([])
const errorCells = ref(new Set())

const defaultStrategies = {
  name: { type: 'mask', maskChar: '*', maskLength: 1, keepFirst: 1, keepLast: 0 },
  phone: { type: 'mask', maskChar: '*', keepFirst: 3, keepLast: 4 },
  email: { type: 'mask', maskChar: '*', keepFirst: 2, keepLast: 2 },
  idCard: { type: 'mask', maskChar: '*', keepFirst: 6, keepLast: 4 },
  address: { type: 'mask', maskChar: '*', keepFirst: 4, keepLast: 0 },
  bankCard: { type: 'mask', maskChar: '*', keepFirst: 4, keepLast: 4 },
  unknown: { type: 'none' }
}

const addLogEntry = (message, level = logLevels.INFO) => {
  const log = createLogEntry(message, level)
  logs.value.unshift(log)
  if (logs.value.length > 100) {
    logs.value.pop()
  }
}

const handleImportCsv = async () => {
  try {
    addLogEntry('开始导入CSV文件...', logLevels.INFO)
    
    const result = await window.electronAPI.openFile()
    if (result.canceled || result.filePaths.length === 0) {
      addLogEntry('用户取消了文件选择', logLevels.WARN)
      return
    }
    
    const filePath = result.filePaths[0]
    addLogEntry(`选择文件: ${filePath}`, logLevels.INFO)
    
    const data = await importCsv(filePath)
    
    if (data.length === 0) {
      addLogEntry('文件内容为空', logLevels.ERROR)
      return
    }
    
    originalData.value = data
    maskedData.value = data.map(row => ({ ...row }))
    
    const header = Object.keys(data[0])
    columns.value = header.map(field => {
      const type = recognizeFieldType(field, data)
      return {
        field,
        type,
        displayName: field
      }
    })
    
    strategies.value = {}
    columns.value.forEach(col => {
      strategies.value[col.field] = { ...defaultStrategies[col.type] || defaultStrategies.unknown }
    })
    
    errorCells.value.clear()
    data.forEach((row, rowIndex) => {
      columns.value.forEach(col => {
        const value = row[col.field]
        if (value !== undefined && value !== null && value !== '') {
          const { isValid, error } = validateField(value, col.type)
          if (!isValid) {
            errorCells.value.add(`${rowIndex}-${col.field}`)
          }
        }
      })
    })
    
    dataLoaded.value = true
    addLogEntry(`成功导入 ${data.length} 条数据, ${columns.value.length} 个字段`, logLevels.SUCCESS)
    
  } catch (error) {
    addLogEntry(`导入失败: ${error.message}`, logLevels.ERROR)
    console.error(error)
  }
}

const handleColumnTypeChange = (field, newType) => {
  const col = columns.value.find(c => c.field === field)
  if (col) {
    const oldType = col.type
    col.type = newType
    strategies.value[field] = { ...defaultStrategies[newType] || defaultStrategies.unknown }
    
    addLogEntry(`字段 [${field}] 类型从 [${oldType}] 更改为 [${newType}]`, logLevels.INFO)
    
    errorCells.value.clear()
    originalData.value.forEach((row, rowIndex) => {
      columns.value.forEach(col => {
        const value = row[col.field]
        if (value !== undefined && value !== null && value !== '') {
          const { isValid, error } = validateField(value, col.type)
          if (!isValid) {
            errorCells.value.add(`${rowIndex}-${col.field}`)
          }
        }
      })
    })
  }
}

const handleStrategyChange = (field, strategy) => {
  strategies.value[field] = { ...strategy }
}

const handleMask = () => {
  try {
    addLogEntry('开始脱敏处理...', logLevels.INFO)
    
    maskedData.value = originalData.value.map((row, rowIndex) => {
      const newRow = { ...row }
      columns.value.forEach(col => {
        const value = row[col.field]
        const strategy = strategies.value[col.field]
        if (value !== undefined && value !== null) {
          newRow[col.field] = maskValue(String(value), col.type, strategy)
        }
      })
      return newRow
    })
    
    addLogEntry(`成功脱敏 ${originalData.value.length} 条数据`, logLevels.SUCCESS)
  } catch (error) {
    addLogEntry(`脱敏失败: ${error.message}`, logLevels.ERROR)
    console.error(error)
  }
}

const handleExport = async () => {
  try {
    addLogEntry('准备导出数据...', logLevels.INFO)
    
    const result = await window.electronAPI.saveFile()
    if (result.canceled) {
      addLogEntry('用户取消了保存', logLevels.WARN)
      return
    }
    
    const filePath = result.filePath
    await exportCsv(filePath, maskedData.value)
    
    addLogEntry(`成功导出到: ${filePath}`, logLevels.SUCCESS)
  } catch (error) {
    addLogEntry(`导出失败: ${error.message}`, logLevels.ERROR)
    console.error(error)
  }
}

const handleScrollSync = (scrollTop, scrollLeft) => {
}
</script>

<style scoped>
.app-container {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f5f7fa;
}

.main-layout {
  flex: 1;
  display: flex;
  gap: 12px;
  padding: 12px;
  overflow: hidden;
}

.left-panel {
  width: 280px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.center-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.right-panel {
  width: 320px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.bottom-panel {
  height: 180px;
  flex-shrink: 0;
  padding: 0 12px 12px 12px;
}
</style>
