export const logLevels = {
  DEBUG: 'debug',
  INFO: 'info',
  WARN: 'warn',
  ERROR: 'error',
  SUCCESS: 'success'
}

export const logLevelColors = {
  [logLevels.DEBUG]: '#909399',
  [logLevels.INFO]: '#409EFF',
  [logLevels.WARN]: '#E6A23C',
  [logLevels.ERROR]: '#F56C6C',
  [logLevels.SUCCESS]: '#67C23A'
}

export const logLevelIcons = {
  [logLevels.DEBUG]: '🔍',
  [logLevels.INFO]: 'ℹ️',
  [logLevels.WARN]: '⚠️',
  [logLevels.ERROR]: '❌',
  [logLevels.SUCCESS]: '✅'
}

export const createLogEntry = (message, level = logLevels.INFO) => {
  return {
    id: Date.now() + Math.random(),
    timestamp: new Date(),
    level,
    message
  }
}

export const formatTimestamp = (date) => {
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

let logEntries = []

export const addLog = (message, level = logLevels.INFO) => {
  const entry = createLogEntry(message, level)
  logEntries.unshift(entry)
  if (logEntries.length > 100) {
    logEntries.pop()
  }
  return entry
}

export const getLogs = () => {
  return [...logEntries]
}

export const clearLogs = () => {
  logEntries = []
}
