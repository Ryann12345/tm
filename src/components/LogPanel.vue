<template>
  <el-card class="log-panel-card">
    <template #header>
      <div class="card-header">
        <div class="header-left">
          <el-icon><Document /></el-icon>
          <span style="margin-left: 6px">操作日志</span>
          <el-tag v-if="logs.length > 0" type="info" effect="light" size="small" style="margin-left: 12px">
            共 {{ logs.length }} 条
          </el-tag>
        </div>
        <div class="header-right">
          <el-select 
            v-model="filterLevel" 
            size="small" 
            placeholder="筛选级别"
            clearable
            style="width: 120px; margin-right: 8px"
          >
            <el-option 
              v-for="(label, level) in logLevelOptions" 
              :key="level"
              :label="label"
              :value="level"
            />
          </el-select>
          <el-button size="small" @click="clearLogs">
            <el-icon><Delete /></el-icon>
            清空
          </el-button>
        </div>
      </div>
    </template>
    
    <div class="log-container" ref="logContainerRef">
      <div v-if="filteredLogs.length === 0" class="empty-logs">
        <el-empty description="暂无日志记录" :image-size="40" />
      </div>
      
      <div 
        v-else
        class="log-list"
      >
        <div 
          v-for="log in filteredLogs" 
          :key="log.id"
          class="log-item"
          :style="{ color: getLogColor(log.level) }"
        >
          <span class="log-timestamp">[{{ formatTime(log.timestamp) }}]</span>
          <span class="log-icon">{{ getLogIcon(log.level) }}</span>
          <span class="log-message">{{ log.message }}</span>
        </div>
      </div>
    </div>
  </el-card>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { Document, Delete } from '@element-plus/icons-vue'
import { logLevelColors, logLevelIcons, logLevels } from '../core/logger'

const props = defineProps({
  logs: {
    type: Array,
    default: () => []
  }
})

const logContainerRef = ref(null)
const filterLevel = ref('')

const logLevelOptions = {
  [logLevels.DEBUG]: '调试',
  [logLevels.INFO]: '信息',
  [logLevels.WARN]: '警告',
  [logLevels.ERROR]: '错误',
  [logLevels.SUCCESS]: '成功'
}

const filteredLogs = computed(() => {
  if (!filterLevel.value) {
    return props.logs
  }
  return props.logs.filter(log => log.level === filterLevel.value)
})

const getLogColor = (level) => {
  return logLevelColors[level] || logLevelColors[logLevels.INFO]
}

const getLogIcon = (level) => {
  return logLevelIcons[level] || logLevelIcons[logLevels.INFO]
}

const formatTime = (date) => {
  if (!(date instanceof Date)) {
    date = new Date(date)
  }
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

const clearLogs = () => {
  props.logs.length = 0
}

watch(() => props.logs.length, () => {
  nextTick(() => {
    if (logContainerRef.value) {
      logContainerRef.value.scrollTop = 0
    }
  })
})
</script>

<style scoped>
.log-panel-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

:deep(.el-card__header) {
  padding: 8px 16px;
}

:deep(.el-card__body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 12px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-left {
  display: flex;
  align-items: center;
  font-weight: 600;
  font-size: 13px;
}

.header-right {
  display: flex;
  align-items: center;
}

.log-container {
  flex: 1;
  overflow-y: auto;
  background-color: #fafbfc;
  border-radius: 4px;
  border: 1px solid #e8ecf1;
}

.empty-logs {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.log-list {
  padding: 8px 12px;
}

.log-item {
  display: flex;
  align-items: flex-start;
  padding: 4px 0;
  font-size: 12px;
  line-height: 1.6;
  border-bottom: 1px solid #f0f2f5;
  font-family: 'Consolas', 'Monaco', monospace;
}

.log-item:last-child {
  border-bottom: none;
}

.log-timestamp {
  color: #909399;
  flex-shrink: 0;
  margin-right: 8px;
}

.log-icon {
  flex-shrink: 0;
  margin-right: 6px;
}

.log-message {
  flex: 1;
  word-break: break-all;
}
</style>
