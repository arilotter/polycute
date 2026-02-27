/**
 * Database export/import utilities
 */

import type { DataState, ExportData } from '../types'

/**
 * Export full database to JSON
 */
export function exportDatabase(dataState: DataState): ExportData {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    people: Array.from(dataState.people.values()),
    claims: Array.from(dataState.claims.values()),
    relationshipTypeConfigs: Array.from(dataState.relationshipTypeConfigs.values()),
    genderTypeConfigs: Array.from(dataState.genderTypeConfigs.values()),
    synthesisViews: Array.from(dataState.synthesisViews.values()),
  }
}

/**
 * Trigger download of JSON file
 */
export function downloadJSON(filename: string, data: any): void {
  const json = JSON.stringify(data, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)

  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Validate database export structure
 */
export function validateDatabaseExport(data: any): { valid: boolean; error?: string } {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Invalid file format' }
  }

  if (data.version !== 1) {
    return { valid: false, error: `Unsupported version: ${data.version}. Expected version 1.` }
  }

  const requiredFields = ['people', 'claims', 'relationshipTypeConfigs', 'genderTypeConfigs', 'synthesisViews']
  for (const field of requiredFields) {
    if (!Array.isArray(data[field])) {
      return { valid: false, error: `Missing or invalid field: ${field}` }
    }
  }

  // Validate people have required fields
  for (const person of data.people) {
    if (!person.id || !person.names || !Array.isArray(person.names)) {
      return { valid: false, error: 'Invalid person data: missing id or names' }
    }
  }

  // Validate claims have required fields
  for (const claim of data.claims) {
    if (!claim.id || !claim.perspectiveId || !claim.sourceId || !claim.targetId || !claim.type) {
      return { valid: false, error: 'Invalid claim data: missing required fields' }
    }
  }

  return { valid: true }
}

/**
 * Parse uploaded file as JSON
 */
export function parseJSONFile(file: File): Promise<any> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string
        const data = JSON.parse(text)
        resolve(data)
      } catch (error) {
        reject(new Error('Failed to parse JSON file'))
      }
    }

    reader.onerror = () => {
      reject(new Error('Failed to read file'))
    }

    reader.readAsText(file)
  })
}
