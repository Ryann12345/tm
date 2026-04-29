import Papa from 'papaparse'

export const isElectron = () => {
  try {
    return !!(window.electronAPI && 
      (typeof window.electronAPI.openFile === 'function' ||
       (window.process && window.process.versions && window.process.versions.electron)))
  } catch (e) {
    return false
  }
}

export const importCsvFromFile = async (file) => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      encoding: 'UTF-8',
      complete: (result) => {
        if (result.errors.length > 0) {
          console.warn('CSV解析警告:', result.errors)
        }
        resolve(result.data)
      },
      error: (error) => {
        reject(new Error(`解析CSV失败: ${error.message}`))
      }
    })
  })
}

export const selectFile = () => {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.csv,text/csv'
    
    input.onchange = (e) => {
      const file = e.target.files[0]
      if (file) {
        resolve(file)
      } else {
        reject(new Error('未选择文件'))
      }
    }
    
    input.oncancel = () => {
      reject(new Error('用户取消选择'))
    }
    
    input.onerror = () => {
      reject(new Error('文件选择出错'))
    }
    
    input.click()
  })
}

export const exportCsvToFile = async (data, fileName) => {
  const csv = Papa.unparse(data)
  const bom = '\uFEFF'
  const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8' })
  
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName || 'masked_data.csv'
  
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  
  URL.revokeObjectURL(url)
  
  return true
}

export const openFileDialog = async () => {
  if (isElectron()) {
    try {
      const result = await window.electronAPI.openFile()
      if (result.canceled || result.filePaths.length === 0) {
        return { canceled: true, file: null }
      }
      return { canceled: false, filePath: result.filePaths[0] }
    } catch (error) {
      throw new Error(`Electron文件对话框失败: ${error.message}`)
    }
  }
  
  try {
    const file = await selectFile()
    return { canceled: false, file }
  } catch (error) {
    if (error.message === '用户取消选择') {
      return { canceled: true, file: null }
    }
    throw error
  }
}

export const saveFileDialog = async () => {
  if (isElectron()) {
    try {
      const result = await window.electronAPI.saveFile()
      if (result.canceled) {
        return { canceled: true, filePath: null }
      }
      return { canceled: false, filePath: result.filePath }
    } catch (error) {
      throw new Error(`Electron保存对话框失败: ${error.message}`)
    }
  }
  
  return { canceled: false, useDownload: true }
}

export const importCsv = async (source) => {
  if (isElectron() && typeof source === 'string') {
    try {
      const fs = require('fs')
      const content = fs.readFileSync(source, 'utf-8')
      const result = Papa.parse(content, {
        header: true,
        skipEmptyLines: true,
        encoding: 'UTF-8'
      })
      
      if (result.errors.length > 0) {
        console.warn('CSV解析警告:', result.errors)
      }
      
      return result.data
    } catch (error) {
      throw new Error(`读取文件失败: ${error.message}`)
    }
  }
  
  if (source instanceof File) {
    return importCsvFromFile(source)
  }
  
  throw new Error('不支持的文件源类型')
}

export const exportCsv = async (filePath, data) => {
  if (isElectron() && filePath && typeof filePath === 'string') {
    try {
      const csv = Papa.unparse(data)
      const fs = require('fs')
      fs.writeFileSync(filePath, '\uFEFF' + csv, 'utf-8')
      return true
    } catch (error) {
      throw new Error(`写入文件失败: ${error.message}`)
    }
  }
  
  return exportCsvToFile(data, filePath || 'masked_data.csv')
}
