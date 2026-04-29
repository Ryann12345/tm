<template>
  <el-card class="center-panel-card">
    <template #header>
      <div class="card-header">
        <div class="header-left">
          <span>数据预览对比</span>
          <el-tag v-if="originalData.length > 0" type="info" effect="light" size="small" style="margin-left: 12px">
            共 {{ originalData.length }} 条数据
          </el-tag>
        </div>
        <div class="header-right">
          <el-radio-group v-model="viewMode" size="small">
            <el-radio-button value="split">分屏对比</el-radio-button>
            <el-radio-button value="original">仅原始</el-radio-button>
            <el-radio-button value="masked">仅脱敏</el-radio-button>
          </el-radio-group>
        </div>
      </div>
    </template>
    
    <div class="tables-container" v-if="originalData.length > 0">
      <div 
        class="table-wrapper" 
        :class="{ 'half-width': viewMode === 'split', 'full-width': viewMode !== 'split' }"
        v-show="viewMode === 'split' || viewMode === 'original'"
      >
        <div class="table-title">
          <el-tag type="primary" effect="dark" size="small">原始数据</el-tag>
        </div>
        <el-table
          ref="originalTableRef"
          :data="originalData"
          border
          height="100%"
          :max-height="tableMaxHeight"
          style="width: 100%"
          @scroll="handleScroll"
          :cell-class-name="getOriginalCellClassName"
          :header-cell-style="{ backgroundColor: '#f5f7fa', fontWeight: '600' }"
          size="small"
        >
          <el-table-column
            type="index"
            label="序号"
            width="60"
            align="center"
            fixed
          />
          <el-table-column
            v-for="col in columns"
            :key="col.field + '-original'"
            :prop="col.field"
            :label="col.field"
            :min-width="getColumnWidth(col.field)"
            show-overflow-tooltip
          >
            <template #header>
              <div class="header-with-tag">
                <span>{{ col.field }}</span>
                <el-tag 
                  :type="getTagType(col.type)" 
                  size="mini"
                  effect="light"
                  style="margin-left: 4px"
                >
                  {{ getFieldTypeLabel(col.type) }}
                </el-tag>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
      
      <div 
        class="table-wrapper" 
        :class="{ 'half-width': viewMode === 'split', 'full-width': viewMode !== 'split' }"
        v-show="viewMode === 'split' || viewMode === 'masked'"
      >
        <div class="table-title">
          <el-tag type="success" effect="dark" size="small">脱敏数据</el-tag>
        </div>
        <el-table
          ref="maskedTableRef"
          :data="maskedData"
          border
          height="100%"
          :max-height="tableMaxHeight"
          style="width: 100%"
          @scroll="handleScroll"
          :cell-class-name="getMaskedCellClassName"
          :header-cell-style="{ backgroundColor: '#f5f7fa', fontWeight: '600' }"
          size="small"
        >
          <el-table-column
            type="index"
            label="序号"
            width="60"
            align="center"
            fixed
          />
          <el-table-column
            v-for="col in columns"
            :key="col.field + '-masked'"
            :prop="col.field"
            :label="col.field"
            :min-width="getColumnWidth(col.field)"
            show-overflow-tooltip
          >
            <template #header>
              <div class="header-with-tag">
                <span>{{ col.field }}</span>
                <el-tag 
                  :type="getTagType(col.type)" 
                  size="mini"
                  effect="light"
                  style="margin-left: 4px"
                >
                  {{ getFieldTypeLabel(col.type) }}
                </el-tag>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
    
    <div class="empty-hint" v-else>
      <el-empty 
        description="请先导入CSV文件"
        :image-size="80"
      />
    </div>
  </el-card>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { fieldTypeLabels, fieldTypes } from '../core/dataEngine'

const props = defineProps({
  originalData: {
    type: Array,
    default: () => []
  },
  maskedData: {
    type: Array,
    default: () => []
  },
  columns: {
    type: Array,
    default: () => []
  },
  errorCells: {
    type: Set,
    default: () => new Set()
  }
})

const emit = defineEmits(['scroll-sync'])

const viewMode = ref('split')
const originalTableRef = ref(null)
const maskedTableRef = ref(null)

const tableMaxHeight = computed(() => {
  return 'calc(100% - 50px)'
})

const getColumnWidth = (field) => {
  const baseWidth = 120
  if (field.length < 5) return 100
  if (field.length > 15) return 180
  return baseWidth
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

const getOriginalCellClassName = ({ row, column, rowIndex, columnIndex }) => {
  const cellKey = `${rowIndex}-${column.property}`
  if (props.errorCells.has(cellKey)) {
    return 'error-cell'
  }
  return ''
}

const getMaskedCellClassName = ({ row, column, rowIndex, columnIndex }) => {
  const cellKey = `${rowIndex}-${column.property}`
  if (props.errorCells.has(cellKey)) {
    return 'error-cell'
  }
  return ''
}

let isScrolling = false

const handleScroll = (e) => {
  if (isScrolling) return
  
  isScrolling = true
  
  const scrollTop = e.scrollTop
  const scrollLeft = e.scrollLeft
  
  if (originalTableRef.value && originalTableRef.value.bodyWrapper) {
    originalTableRef.value.bodyWrapper.scrollTop = scrollTop
    originalTableRef.value.bodyWrapper.scrollLeft = scrollLeft
  }
  
  if (maskedTableRef.value && maskedTableRef.value.bodyWrapper) {
    maskedTableRef.value.bodyWrapper.scrollTop = scrollTop
    maskedTableRef.value.bodyWrapper.scrollLeft = scrollLeft
  }
  
  emit('scroll-sync', scrollTop, scrollLeft)
  
  requestAnimationFrame(() => {
    isScrolling = false
  })
}
</script>

<style scoped>
.center-panel-card {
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

.header-left {
  display: flex;
  align-items: center;
}

.header-right {
  display: flex;
  align-items: center;
}

.tables-container {
  flex: 1;
  display: flex;
  gap: 12px;
  overflow: hidden;
}

.table-wrapper {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.table-wrapper.half-width {
  flex: 1;
  min-width: 0;
}

.table-wrapper.full-width {
  width: 100%;
}

.table-title {
  margin-bottom: 10px;
  flex-shrink: 0;
}

:deep(.el-table) {
  flex: 1;
}

:deep(.el-table__body-wrapper) {
  overflow: auto;
}

.header-with-tag {
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-hint {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.el-table .error-cell) {
  background-color: #fff2f2 !important;
}

:deep(.el-table .error-cell .cell) {
  color: #f56c6c !important;
}

:deep(.el-table__row:hover .error-cell) {
  background-color: #ffe6e6 !important;
}
</style>
