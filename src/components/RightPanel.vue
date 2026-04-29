<template>
  <el-card class="right-panel-card">
    <template #header>
      <div class="card-header">
        <span>脱敏规则配置</span>
      </div>
    </template>
    
    <div class="strategies-container" v-if="dataLoaded">
      <div class="action-buttons" style="margin-bottom: 16px">
        <el-button 
          type="primary" 
          @click="$emit('mask')" 
          :loading="isMasking"
          :disabled="!dataLoaded || isMasking"
          style="width: 100%"
        >
          <el-icon style="margin-right: 6px" v-if="!isMasking"><MagicStick /></el-icon>
          {{ isMasking ? '脱敏中...' : '执行脱敏预览' }}
        </el-button>
        <el-button 
          type="success" 
          @click="$emit('export')" 
          :loading="isExporting"
          :disabled="!dataLoaded || isExporting"
          style="width: 100%; margin-top: 8px"
        >
          <el-icon style="margin-right: 6px" v-if="!isExporting"><Download /></el-icon>
          {{ isExporting ? '导出中...' : '导出CSV' }}
        </el-button>
      </div>
      
      <el-tabs v-model="activeTab" type="border-card">
        <el-tab-pane label="按字段配置" name="byField">
          <div class="fields-strategy-list">
            <div 
              v-for="col in columns" 
              :key="col.field"
              class="field-strategy-item"
            >
              <div class="field-strategy-header">
                <div class="field-info">
                  <span class="field-name">{{ col.field }}</span>
                  <el-tag 
                    :type="getTagType(col.type)" 
                    size="small"
                    effect="light"
                  >
                    {{ getFieldTypeLabel(col.type) }}
                  </el-tag>
                </div>
                <el-select 
                  v-model="strategies[col.field].type"
                  size="small"
                  @change="(val) => handleStrategyTypeChange(col.field, val)"
                  style="width: 100px"
                >
                  <el-option 
                    v-for="(label, type) in strategyTypeOptions" 
                    :key="type"
                    :label="label"
                    :value="type"
                  />
                </el-select>
              </div>
              
              <div 
                v-if="strategies[col.field].type === 'mask'"
                class="strategy-config"
              >
                <div class="config-row">
                  <span class="config-label">掩码字符:</span>
                  <el-input 
                    v-model="strategies[col.field].maskChar"
                    size="small"
                    maxlength="1"
                    style="width: 80px"
                    @change="(val) => emitStrategyChange(col.field)"
                  />
                </div>
                <div class="config-row">
                  <span class="config-label">保留前:</span>
                  <el-input-number 
                    v-model="strategies[col.field].keepFirst"
                    :min="0"
                    :max="20"
                    size="small"
                    controls-position="right"
                    style="width: 90px"
                    @change="(val) => emitStrategyChange(col.field)"
                  />
                  <span class="config-unit">位</span>
                </div>
                <div class="config-row">
                  <span class="config-label">保留后:</span>
                  <el-input-number 
                    v-model="strategies[col.field].keepLast"
                    :min="0"
                    :max="20"
                    size="small"
                    controls-position="right"
                    style="width: 90px"
                    @change="(val) => emitStrategyChange(col.field)"
                  />
                  <span class="config-unit">位</span>
                </div>
              </div>
              
              <div 
                v-else-if="strategies[col.field].type === 'hash'"
                class="strategy-config"
              >
                <div class="config-row">
                  <span class="config-label">哈希算法:</span>
                  <el-select 
                    v-model="strategies[col.field].hashAlgorithm"
                    size="small"
                    @change="(val) => emitStrategyChange(col.field)"
                    style="width: 120px"
                  >
                    <el-option label="MD5" value="md5" />
                    <el-option label="SHA1" value="sha1" />
                    <el-option label="SHA256" value="sha256" />
                    <el-option label="SHA512" value="sha512" />
                  </el-select>
                </div>
              </div>
              
              <div 
                v-else-if="strategies[col.field].type === 'keepPart'"
                class="strategy-config"
              >
                <div class="config-row">
                  <span class="config-label">保留前:</span>
                  <el-input-number 
                    v-model="strategies[col.field].keepFirst"
                    :min="0"
                    :max="20"
                    size="small"
                    controls-position="right"
                    style="width: 90px"
                    @change="(val) => emitStrategyChange(col.field)"
                  />
                  <span class="config-unit">位</span>
                </div>
                <div class="config-row">
                  <span class="config-label">保留后:</span>
                  <el-input-number 
                    v-model="strategies[col.field].keepLast"
                    :min="0"
                    :max="20"
                    size="small"
                    controls-position="right"
                    style="width: 90px"
                    @change="(val) => emitStrategyChange(col.field)"
                  />
                  <span class="config-unit">位</span>
                </div>
                <div class="config-row">
                  <span class="config-label">掩码字符:</span>
                  <el-input 
                    v-model="strategies[col.field].maskChar"
                    size="small"
                    maxlength="1"
                    style="width: 80px"
                    @change="(val) => emitStrategyChange(col.field)"
                  />
                </div>
              </div>
              
              <div 
                v-else-if="strategies[col.field].type === 'random'"
                class="strategy-config"
              >
                <el-alert 
                  title="将生成随机伪造数据，保持原数据格式特征" 
                  type="info"
                  :closable="false"
                  show-icon
                  size="small"
                />
              </div>
            </div>
          </div>
        </el-tab-pane>
        
        <el-tab-pane label="批量配置" name="batch">
          <div class="batch-config">
            <el-form :model="batchForm" label-width="80px" size="small">
              <el-form-item label="字段类型">
                <el-select 
                  v-model="batchForm.fieldType"
                  placeholder="选择字段类型"
                  style="width: 100%"
                  clearable
                >
                  <el-option 
                    v-for="(label, type) in fieldTypeOptions" 
                    :key="type"
                    :label="label"
                    :value="type"
                  />
                </el-select>
              </el-form-item>
              
              <el-form-item label="脱敏策略">
                <el-select 
                  v-model="batchForm.strategyType"
                  placeholder="选择脱敏策略"
                  style="width: 100%"
                >
                  <el-option 
                    v-for="(label, type) in strategyTypeOptions" 
                    :key="type"
                    :label="label"
                    :value="type"
                  />
                </el-select>
              </el-form-item>
              
              <el-form-item label="应用到">
                <el-radio-group v-model="batchForm.applyTo">
                  <el-radio value="all">所有字段</el-radio>
                  <el-radio value="selected">选中类型</el-radio>
                </el-radio-group>
              </el-form-item>
            </el-form>
            
            <el-button 
              type="primary" 
              @click="applyBatchConfig"
              style="width: 100%; margin-top: 12px"
            >
              应用批量配置
            </el-button>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>
    
    <div class="empty-hint" v-else>
      <el-empty 
        description="请先导入CSV文件"
        :image-size="60"
      />
    </div>
  </el-card>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { MagicStick, Download } from '@element-plus/icons-vue'
import { fieldTypeLabels, fieldTypes, strategyTypeLabels, strategyTypes } from '../core/dataEngine'

const props = defineProps({
  columns: {
    type: Array,
    default: () => []
  },
  strategies: {
    type: Object,
    default: () => ({})
  },
  dataLoaded: {
    type: Boolean,
    default: false
  },
  isMasking: {
    type: Boolean,
    default: false
  },
  isExporting: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['strategy-change', 'mask', 'export'])

const activeTab = ref('byField')

const batchForm = reactive({
  fieldType: '',
  strategyType: 'mask',
  applyTo: 'all'
})

const fieldTypeOptions = {
  [fieldTypes.NAME]: fieldTypeLabels[fieldTypes.NAME],
  [fieldTypes.PHONE]: fieldTypeLabels[fieldTypes.PHONE],
  [fieldTypes.EMAIL]: fieldTypeLabels[fieldTypes.EMAIL],
  [fieldTypes.ID_CARD]: fieldTypeLabels[fieldTypes.ID_CARD],
  [fieldTypes.ADDRESS]: fieldTypeLabels[fieldTypes.ADDRESS],
  [fieldTypes.BANK_CARD]: fieldTypeLabels[fieldTypes.BANK_CARD],
  [fieldTypes.UNKNOWN]: fieldTypeLabels[fieldTypes.UNKNOWN]
}

const strategyTypeOptions = {
  [strategyTypes.NONE]: strategyTypeLabels[strategyTypes.NONE],
  [strategyTypes.MASK]: strategyTypeLabels[strategyTypes.MASK],
  [strategyTypes.RANDOM]: strategyTypeLabels[strategyTypes.RANDOM],
  [strategyTypes.HASH]: strategyTypeLabels[strategyTypes.HASH],
  [strategyTypes.KEEP_PART]: strategyTypeLabels[strategyTypes.KEEP_PART]
}

const getFieldTypeLabel = (type) => {
  return fieldTypeLabels[type] || '未知'
}

const getTagType = (type) => {
  const typeMap = {
    [fieldTypes.NAME]: 'primary',
    [fieldTypes.PHONE]: 'success',
    [fieldTypes.EMAIL]: 'warning',
    [fieldTypes.ID_CARD]: 'danger',
    [fieldTypes.ADDRESS]: 'info',
    [fieldTypes.BANK_CARD]: 'warning',
    [fieldTypes.UNKNOWN]: ''
  }
  return typeMap[type] || ''
}

const handleStrategyTypeChange = (field, newType) => {
  const currentStrategy = props.strategies[field]
  if (!currentStrategy) return
  
  let newStrategy = { ...currentStrategy, type: newType }
  
  switch (newType) {
    case 'mask':
    case 'keepPart':
      newStrategy = {
        type: newType,
        maskChar: '*',
        keepFirst: currentStrategy.keepFirst || 3,
        keepLast: currentStrategy.keepLast || 4
      }
      break
    case 'hash':
      newStrategy = {
        type: 'hash',
        hashAlgorithm: currentStrategy.hashAlgorithm || 'md5'
      }
      break
    case 'random':
      newStrategy = { type: 'random' }
      break
    case 'none':
      newStrategy = { type: 'none' }
      break
  }
  
  emit('strategy-change', field, newStrategy)
}

const emitStrategyChange = (field) => {
  emit('strategy-change', field, props.strategies[field])
}

const applyBatchConfig = () => {
  const columnsToApply = batchForm.applyTo === 'all' 
    ? props.columns 
    : props.columns.filter(col => col.type === batchForm.fieldType)
  
  columnsToApply.forEach(col => {
    let newStrategy = { type: batchForm.strategyType }
    
    switch (batchForm.strategyType) {
      case 'mask':
      case 'keepPart':
        newStrategy = {
          type: batchForm.strategyType,
          maskChar: '*',
          keepFirst: 3,
          keepLast: 4
        }
        break
      case 'hash':
        newStrategy = {
          type: 'hash',
          hashAlgorithm: 'md5'
        }
        break
      case 'random':
        newStrategy = { type: 'random' }
        break
      case 'none':
        newStrategy = { type: 'none' }
        break
    }
    
    emit('strategy-change', col.field, newStrategy)
  })
}
</script>

<style scoped>
.right-panel-card {
  height: 100%;
  display: flex;
  flex-direction: column;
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

.strategies-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

:deep(.el-tabs) {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

:deep(.el-tabs__content) {
  flex: 1;
  overflow: hidden;
}

:deep(.el-tab-pane) {
  height: 100%;
  overflow-y: auto;
  padding-right: 4px;
}

.fields-strategy-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.field-strategy-item {
  background-color: #f9fafc;
  border-radius: 6px;
  padding: 12px;
  border: 1px solid #e8ecf1;
}

.field-strategy-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.field-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.field-name {
  font-weight: 600;
  font-size: 13px;
  color: #303133;
}

.strategy-config {
  padding: 12px;
  background-color: #fff;
  border-radius: 4px;
  border: 1px solid #e4e7ed;
}

.config-row {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

.config-row:last-child {
  margin-bottom: 0;
}

.config-label {
  width: 65px;
  font-size: 13px;
  color: #606266;
  flex-shrink: 0;
}

.config-unit {
  margin-left: 8px;
  font-size: 13px;
  color: #909399;
}

.batch-config {
  padding: 8px 0;
}

.empty-hint {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-buttons {
  flex-shrink: 0;
}
</style>
