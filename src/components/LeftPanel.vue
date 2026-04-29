<template>
  <el-card class="left-panel-card">
    <template #header>
      <div class="card-header">
        <span>数据导入与字段管理</span>
      </div>
    </template>
    
    <div class="import-section">
      <el-button 
        type="primary" 
        @click="$emit('import-csv')"
        :loading="isImporting"
        style="width: 100%"
        size="large"
      >
        <el-icon style="margin-right: 8px" v-if="!isImporting"><UploadFilled /></el-icon>
        {{ isImporting ? '导入中...' : '导入CSV文件' }}
      </el-button>
    </div>
    
    <div class="fields-section" v-if="columns.length > 0">
      <div class="section-title">
        <el-tag type="primary" effect="light" size="small">
          共 {{ columns.length }} 个字段
        </el-tag>
      </div>
      
      <div class="fields-list">
        <div 
          v-for="col in columns" 
          :key="col.field"
          class="field-item"
        >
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
            v-model="col.type" 
            size="small" 
            placeholder="选择类型"
            @change="(val) => $emit('column-type-change', col.field, val)"
            style="width: 100%; margin-top: 6px"
          >
            <el-option 
              v-for="(label, type) in fieldTypeOptions" 
              :key="type"
              :label="label"
              :value="type"
            />
          </el-select>
        </div>
      </div>
    </div>
    
    <div class="empty-hint" v-else>
      <el-empty 
        description="请导入CSV文件开始"
        :image-size="60"
      />
    </div>
  </el-card>
</template>

<script setup>
import { UploadFilled } from '@element-plus/icons-vue'
import { fieldTypeLabels, fieldTypes } from '../core/dataEngine'

defineProps({
  columns: {
    type: Array,
    default: () => []
  },
  dataLoaded: {
    type: Boolean,
    default: false
  },
  isImporting: {
    type: Boolean,
    default: false
  }
})

defineEmits(['import-csv', 'column-type-change'])

const fieldTypeOptions = {
  [fieldTypes.NAME]: fieldTypeLabels[fieldTypes.NAME],
  [fieldTypes.PHONE]: fieldTypeLabels[fieldTypes.PHONE],
  [fieldTypes.EMAIL]: fieldTypeLabels[fieldTypes.EMAIL],
  [fieldTypes.ID_CARD]: fieldTypeLabels[fieldTypes.ID_CARD],
  [fieldTypes.ADDRESS]: fieldTypeLabels[fieldTypes.ADDRESS],
  [fieldTypes.BANK_CARD]: fieldTypeLabels[fieldTypes.BANK_CARD],
  [fieldTypes.UNKNOWN]: fieldTypeLabels[fieldTypes.UNKNOWN]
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
</script>

<style scoped>
.left-panel-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}

:deep(.el-card__body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.import-section {
  margin-bottom: 16px;
  flex-shrink: 0;
}

.fields-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.section-title {
  margin-bottom: 12px;
  flex-shrink: 0;
}

.fields-list {
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
}

.field-item {
  padding: 10px 12px;
  background-color: #f9fafc;
  border-radius: 6px;
  margin-bottom: 8px;
  border: 1px solid #e8ecf1;
  transition: all 0.2s;
}

.field-item:hover {
  border-color: #409eff;
  background-color: #ecf5ff;
}

.field-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.field-name {
  font-weight: 500;
  font-size: 13px;
  color: #303133;
  word-break: break-all;
  flex: 1;
}

.empty-hint {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.el-empty__description) {
  color: #909399;
}
</style>
