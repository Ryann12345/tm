<template>
  <div class="app-container">
    <div class="main-layout">
      <div class="left-panel">
        <LeftPanel 
          :columns="columns"
          :dataLoaded="dataLoaded"
          :isImporting="isImporting"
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
          :dataLoaded="dataLoaded"
          @scroll-sync="handleScrollSync"
        />
      </div>
      
      <div class="right-panel">
        <RightPanel 
          :columns="columns"
          :strategies="strategies"
          :dataLoaded="dataLoaded"
          :isMasking="isMasking"
          :isExporting="isExporting"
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
import { ref } from 'vue'
import LeftPanel from './components/LeftPanel.vue'
import CenterPanel from './components/CenterPanel.vue'
import RightPanel from './components/RightPanel.vue'
import LogPanel from './components/LogPanel.vue'
import {
  recognizeFieldType,
  maskValue,
  validateField
} from './core/dataEngine'
import {
  importCsv,
  exportCsv,
  openFileDialog,
  saveFileDialog,
  isElectron
} from './core/fileHandler'
import { logLevels, createLogEntry } from './core/logger'

const dataLoaded = ref(false)
const originalData = ref([])
const maskedData = ref([])
const columns = ref([])
const strategies = ref({})
const logs = ref([])
const errorCells = ref(new Set())

const isImporting = ref(false)
const isMasking = ref(false)
const isExporting = ref(false)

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
  if (isImporting.value) return
  
  isImporting.value = true
  addLogEntry('开始导入CSV文件...', logLevels.INFO)
  
  try {
    const result = await openFileDialog()
    
    if (result.canceled) {
      addLogEntry('用户取消了文件选择', logLevels.WARN)
      isImporting.value = false
      return
    }
    
    let data
    let fileName = ''
    
    if (result.file) {
      fileName = result.file.name
      addLogEntry(`选择文件: ${fileName}`, logLevels.INFO)
      data = await importCsv(result.file)
    } else if (result.filePath) {
      fileName = result.filePath.split(/[/\\]/).pop()
      addLogEntry(`选择文件: ${fileName}`, logLevels.INFO)
      data = await importCsv(result.filePath)
    } else {
      throw new Error('无法获取文件信息')
    }
    
    if (!data || data.length === 0) {
      addLogEntry('文件内容为空或解析失败', logLevels.ERROR)
      isImporting.value = false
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
    let errorCount = 0
    data.forEach((row, rowIndex) => {
      columns.value.forEach(col => {
        const value = row[col.field]
        if (value !== undefined && value !== null && value !== '') {
          const { isValid, error } = validateField(value, col.type)
          if (!isValid) {
            errorCells.value.add(`${rowIndex}-${col.field}`)
            errorCount++
          }
        }
      })
    })
    
    dataLoaded.value = true
    
    if (errorCount > 0) {
      addLogEntry(`成功导入 ${data.length} 条数据, ${columns.value.length} 个字段。检测到 ${errorCount} 个异常值`, logLevels.WARN)
    } else {
      addLogEntry(`成功导入 ${data.length} 条数据, ${columns.value.length} 个字段`, logLevels.SUCCESS)
    }
    
  } catch (error) {
    addLogEntry(`导入失败: ${error.message}`, logLevels.ERROR)
    console.error(error)
  } finally {
    isImporting.value = false
  }
}

const handleColumnTypeChange = (field, newType) => {
  const col = columns.value.find(c => c.field === field)
  if (!col) return
  
  const oldType = col.type
  col.type = newType
  strategies.value[field] = { ...defaultStrategies[newType] || defaultStrategies.unknown }
  
  addLogEntry(`字段 [${field}] 类型从 [${oldType}] 更改为 [${newType}]`, logLevels.INFO)
  
  errorCells.value.clear()
  let errorCount = 0
  originalData.value.forEach((row, rowIndex) => {
    columns.value.forEach(col => {
      const value = row[col.field]
      if (value !== undefined && value !== null && value !== '') {
        const { isValid, error } = validateField(value, col.type)
        if (!isValid) {
          errorCells.value.add(`${rowIndex}-${col.field}`)
          errorCount++
        }
      }
    })
  })
  
  if (errorCount > 0) {
    addLogEntry(`重新校验后检测到 ${errorCount} 个异常值`, logLevels.WARN)
  }
}

const handleStrategyChange = (field, strategy) => {
  strategies.value[field] = { ...strategy }
}

const handleMask = () => {
  if (!dataLoaded.value || isMasking.value) return
  
  isMasking.value = true
  addLogEntry('开始脱敏处理...', logLevels.INFO)
  
  try {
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
  } finally {
    isMasking.value = false
  }
}

const handleExport = async () => {
  if (!dataLoaded.value || isExporting.value) return
  
  isExporting.value = true
  addLogEntry('准备导出数据...', logLevels.INFO)
  
  try {
    const result = await saveFileDialog()
    
    if (result.canceled) {
      addLogEntry('用户取消了保存', logLevels.WARN)
      isExporting.value = false
      return
    }
    
    if (result.useDownload) {
      await exportCsv('masked_data.csv', maskedData.value)
      addLogEntry('文件已下载', logLevels.SUCCESS)
    } else if (result.filePath) {
      await exportCsv(result.filePath, maskedData.value)
      addLogEntry(`成功导出到: ${result.filePath}`, logLevels.SUCCESS)
    }
    
  } catch (error) {
    addLogEntry(`导出失败: ${error.message}`, logLevels.ERROR)
    console.error(error)
  } finally {
    isExporting.value = false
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
