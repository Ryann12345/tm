import Papa from 'papaparse'
import CryptoJS from 'crypto-js'
import Chance from 'chance'

const chance = new Chance()

export const fieldTypes = {
  NAME: 'name',
  PHONE: 'phone',
  EMAIL: 'email',
  ID_CARD: 'idCard',
  ADDRESS: 'address',
  BANK_CARD: 'bankCard',
  UNKNOWN: 'unknown'
}

export const fieldTypeLabels = {
  [fieldTypes.NAME]: '姓名',
  [fieldTypes.PHONE]: '手机号',
  [fieldTypes.EMAIL]: '邮箱',
  [fieldTypes.ID_CARD]: '身份证',
  [fieldTypes.ADDRESS]: '地址',
  [fieldTypes.BANK_CARD]: '银行卡',
  [fieldTypes.UNKNOWN]: '未知类型'
}

export const strategyTypes = {
  NONE: 'none',
  MASK: 'mask',
  RANDOM: 'random',
  HASH: 'hash',
  KEEP_PART: 'keepPart'
}

export const strategyTypeLabels = {
  [strategyTypes.NONE]: '不处理',
  [strategyTypes.MASK]: '掩码',
  [strategyTypes.RANDOM]: '随机伪造',
  [strategyTypes.HASH]: '哈希化',
  [strategyTypes.KEEP_PART]: '保留前后位'
}

const nameKeywords = ['姓名', 'name', 'username', '用户', '客户', '申请人', '联系人', '负责人']
const phoneKeywords = ['手机', '电话', 'phone', 'mobile', 'tel', '联系电话', '手机号']
const emailKeywords = ['邮箱', 'email', 'mail', '电子邮箱', 'e-mail']
const idCardKeywords = ['身份证', 'idcard', 'id_card', '证件', '身份证号', '证件号']
const addressKeywords = ['地址', 'address', '住址', '居住地址', '通讯地址', '收货地址']
const bankCardKeywords = ['银行卡', 'bankcard', 'bank_card', '卡号', '银行账号', '账号']

const phoneRegex = /^1[3-9]\d{9}$/
const phoneRegexLoose = /^1[3-9]\d{9}|\d{3}-\d{4}-\d{4}|\(\d{3}\)\d{3}-\d{4}$/
const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const idCardRegex = /^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/
const bankCardRegex = /^[1-9]\d{15,19}$/

export const importCsv = async (filePath) => {
  try {
    const fs = require('fs')
    const content = fs.readFileSync(filePath, 'utf-8')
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

export const exportCsv = async (filePath, data) => {
  try {
    const csv = Papa.unparse(data)
    const fs = require('fs')
    fs.writeFileSync(filePath, '\uFEFF' + csv, 'utf-8')
    return true
  } catch (error) {
    throw new Error(`写入文件失败: ${error.message}`)
  }
}

export const recognizeFieldType = (fieldName, data) => {
  const lowerName = fieldName.toLowerCase()
  
  if (nameKeywords.some(kw => lowerName.includes(kw.toLowerCase()))) {
    if (data.length > 0) {
      const sampleValues = data.slice(0, 5).map(row => String(row[fieldName] || '')).filter(v => v)
      if (sampleValues.length > 0) {
        const allMatch = sampleValues.every(v => {
          if (v.length >= 2 && v.length <= 10) {
            const chineseChars = (v.match(/[\u4e00-\u9fa5]/g) || []).length
            return chineseChars >= 2
          }
          return false
        })
        if (allMatch) return fieldTypes.NAME
      }
    }
    return fieldTypes.NAME
  }
  
  if (phoneKeywords.some(kw => lowerName.includes(kw.toLowerCase()))) {
    if (data.length > 0) {
      const sampleValues = data.slice(0, 10).map(row => String(row[fieldName] || '')).filter(v => v)
      if (sampleValues.length > 0) {
        const hasPhone = sampleValues.some(v => phoneRegex.test(v) || phoneRegexLoose.test(v))
        if (hasPhone) return fieldTypes.PHONE
      }
    }
    return fieldTypes.PHONE
  }
  
  if (emailKeywords.some(kw => lowerName.includes(kw.toLowerCase()))) {
    if (data.length > 0) {
      const sampleValues = data.slice(0, 10).map(row => String(row[fieldName] || '')).filter(v => v)
      if (sampleValues.length > 0) {
        const hasEmail = sampleValues.some(v => emailRegex.test(v))
        if (hasEmail) return fieldTypes.EMAIL
      }
    }
    return fieldTypes.EMAIL
  }
  
  if (idCardKeywords.some(kw => lowerName.includes(kw.toLowerCase()))) {
    if (data.length > 0) {
      const sampleValues = data.slice(0, 10).map(row => String(row[fieldName] || '')).filter(v => v)
      if (sampleValues.length > 0) {
        const hasIdCard = sampleValues.some(v => idCardRegex.test(v))
        if (hasIdCard) return fieldTypes.ID_CARD
      }
    }
    return fieldTypes.ID_CARD
  }
  
  if (addressKeywords.some(kw => lowerName.includes(kw.toLowerCase()))) {
    return fieldTypes.ADDRESS
  }
  
  if (bankCardKeywords.some(kw => lowerName.includes(kw.toLowerCase()))) {
    if (data.length > 0) {
      const sampleValues = data.slice(0, 10).map(row => String(row[fieldName] || '')).filter(v => v)
      if (sampleValues.length > 0) {
        const hasBankCard = sampleValues.some(v => bankCardRegex.test(v))
        if (hasBankCard) return fieldTypes.BANK_CARD
      }
    }
    return fieldTypes.BANK_CARD
  }
  
  if (data.length > 0) {
    const sampleValues = data.slice(0, 10).map(row => String(row[fieldName] || '')).filter(v => v)
    if (sampleValues.length > 0) {
      const phoneCount = sampleValues.filter(v => phoneRegex.test(v) || phoneRegexLoose.test(v)).length
      if (phoneCount >= sampleValues.length * 0.5) return fieldTypes.PHONE
      
      const emailCount = sampleValues.filter(v => emailRegex.test(v)).length
      if (emailCount >= sampleValues.length * 0.5) return fieldTypes.EMAIL
      
      const idCardCount = sampleValues.filter(v => idCardRegex.test(v)).length
      if (idCardCount >= sampleValues.length * 0.5) return fieldTypes.ID_CARD
      
      const bankCardCount = sampleValues.filter(v => bankCardRegex.test(v)).length
      if (bankCardCount >= sampleValues.length * 0.5) return fieldTypes.BANK_CARD
    }
  }
  
  return fieldTypes.UNKNOWN
}

export const validateField = (value, fieldType) => {
  if (!value || value.trim() === '') {
    return { isValid: true }
  }
  
  const strValue = String(value).trim()
  
  switch (fieldType) {
    case fieldTypes.PHONE:
      if (!phoneRegex.test(strValue) && !phoneRegexLoose.test(strValue)) {
        return { isValid: false, error: '手机号格式不正确' }
      }
      break
      
    case fieldTypes.EMAIL:
      if (!emailRegex.test(strValue)) {
        return { isValid: false, error: '邮箱格式不正确' }
      }
      break
      
    case fieldTypes.ID_CARD:
      if (!idCardRegex.test(strValue)) {
        return { isValid: false, error: '身份证格式不正确' }
      }
      if (!validateIdCardChecksum(strValue)) {
        return { isValid: false, error: '身份证校验码错误' }
      }
      break
      
    case fieldTypes.BANK_CARD:
      if (!bankCardRegex.test(strValue)) {
        return { isValid: false, error: '银行卡号格式不正确' }
      }
      if (!validateLuhn(strValue)) {
        return { isValid: false, error: '银行卡号校验失败' }
      }
      break
  }
  
  return { isValid: true }
}

const validateIdCardChecksum = (idCard) => {
  if (idCard.length !== 18) return true
  
  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
  const checkCodes = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2']
  
  let sum = 0
  for (let i = 0; i < 17; i++) {
    sum += parseInt(idCard[i]) * weights[i]
  }
  
  const mod = sum % 11
  const expectedCheckCode = checkCodes[mod]
  const actualCheckCode = idCard[17].toUpperCase()
  
  return expectedCheckCode === actualCheckCode
}

const validateLuhn = (number) => {
  let sum = 0
  let isEven = false
  
  for (let i = number.length - 1; i >= 0; i--) {
    let digit = parseInt(number[i])
    
    if (isEven) {
      digit *= 2
      if (digit > 9) {
        digit -= 9
      }
    }
    
    sum += digit
    isEven = !isEven
  }
  
  return sum % 10 === 0
}

export const maskValue = (value, fieldType, strategy) => {
  if (!value || value === '' || !strategy) {
    return value
  }
  
  const strValue = String(value)
  const strategyType = strategy.type || strategyTypes.NONE
  
  switch (strategyType) {
    case strategyTypes.NONE:
      return strValue
      
    case strategyTypes.MASK:
      return applyMask(strValue, strategy)
      
    case strategyTypes.RANDOM:
      return generateRandom(fieldType, strValue)
      
    case strategyTypes.HASH:
      return applyHash(strValue, strategy)
      
    case strategyTypes.KEEP_PART:
      return keepPart(strValue, strategy)
      
    default:
      return strValue
  }
}

const applyMask = (value, strategy) => {
  const maskChar = strategy.maskChar || '*'
  const keepFirst = strategy.keepFirst || 0
  const keepLast = strategy.keepLast || 0
  const maskLength = strategy.maskLength || 0
  
  if (maskLength > 0) {
    if (value.length <= maskLength) {
      return maskChar.repeat(value.length)
    }
    const part1 = value.substring(0, Math.min(keepFirst, value.length - maskLength))
    const masked = maskChar.repeat(maskLength)
    const part2 = value.substring(value.length - keepLast)
    return part1 + masked + part2
  }
  
  if (keepFirst + keepLast >= value.length) {
    return value
  }
  
  const firstPart = value.substring(0, keepFirst)
  const lastPart = value.substring(value.length - keepLast)
  const middleLength = value.length - keepFirst - keepLast
  const maskedPart = maskChar.repeat(middleLength)
  
  return firstPart + maskedPart + lastPart
}

const keepPart = (value, strategy) => {
  const keepFirst = strategy.keepFirst || 0
  const keepLast = strategy.keepLast || 0
  const maskChar = strategy.maskChar || '*'
  
  if (keepFirst + keepLast >= value.length) {
    return value
  }
  
  const firstPart = value.substring(0, keepFirst)
  const lastPart = value.substring(value.length - keepLast)
  const middleLength = value.length - keepFirst - keepLast
  const maskedPart = maskChar.repeat(middleLength)
  
  return firstPart + maskedPart + lastPart
}

const applyHash = (value, strategy) => {
  const hashAlgorithm = strategy.hashAlgorithm || 'md5'
  const keepOriginal = strategy.keepOriginal || false
  
  if (keepOriginal) {
    return value
  }
  
  switch (hashAlgorithm.toLowerCase()) {
    case 'md5':
      return CryptoJS.MD5(value).toString()
    case 'sha1':
      return CryptoJS.SHA1(value).toString()
    case 'sha256':
      return CryptoJS.SHA256(value).toString()
    case 'sha512':
      return CryptoJS.SHA512(value).toString()
    default:
      return CryptoJS.MD5(value).toString()
  }
}

const generateRandom = (fieldType, originalValue) => {
  switch (fieldType) {
    case fieldTypes.NAME:
      return chance.name()
      
    case fieldTypes.PHONE:
      const prefixes = ['138', '139', '136', '137', '150', '151', '152', '158', '159', '186', '187', '188']
      const prefix = chance.pickone(prefixes)
      const suffix = chance.string({ length: 8, pool: '0123456789' })
      return prefix + suffix
      
    case fieldTypes.EMAIL:
      const domains = ['gmail.com', 'yahoo.com', 'outlook.com', 'qq.com', '163.com', '126.com']
      return `${chance.word()}@${chance.pickone(domains)}`
      
    case fieldTypes.ID_CARD:
      return generateRandomIdCard()
      
    case fieldTypes.ADDRESS:
      return chance.address()
      
    case fieldTypes.BANK_CARD:
      return generateRandomBankCard()
      
    default:
      return chance.string({ length: originalValue.length || 10 })
  }
}

const generateRandomIdCard = () => {
  const areaCodes = ['110101', '310101', '440103', '440304', '320102', '330106', '510104', '420106']
  const areaCode = chance.pickone(areaCodes)
  
  const year = chance.integer({ min: 1960, max: 2010 })
  const month = String(chance.integer({ min: 1, max: 12 })).padStart(2, '0')
  const day = String(chance.integer({ min: 1, max: 28 })).padStart(2, '0')
  
  const birthDate = `${year}${month}${day}`
  const sequence = String(chance.integer({ min: 1, max: 999 })).padStart(3, '0')
  
  const partialId = areaCode + birthDate + sequence
  
  const weights = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2]
  const checkCodes = ['1', '0', 'X', '9', '8', '7', '6', '5', '4', '3', '2']
  
  let sum = 0
  for (let i = 0; i < 17; i++) {
    sum += parseInt(partialId[i]) * weights[i]
  }
  
  const mod = sum % 11
  const checkCode = checkCodes[mod]
  
  return partialId + checkCode
}

const generateRandomBankCard = () => {
  const prefixes = ['622202', '621700', '621226', '622848', '621661', '622700']
  const prefix = chance.pickone(prefixes)
  
  const length = 19
  const remainingLength = length - prefix.length - 1
  
  const middle = chance.string({ length: remainingLength, pool: '0123456789' })
  const partial = prefix + middle
  
  const digits = partial.split('').map(Number)
  
  let sum = 0
  let isEven = true
  
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = digits[i]
    
    if (isEven) {
      digit *= 2
      if (digit > 9) {
        digit -= 9
      }
    }
    
    sum += digit
    isEven = !isEven
  }
  
  const checkDigit = (10 - (sum % 10)) % 10
  
  return partial + checkDigit
}
