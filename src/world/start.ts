import type { Course } from '../data/destinations'
import { loadDistrict } from './districts'

let renderer: Promise<typeof import('./City')> | undefined
function loadRenderer() {
  return renderer ??= import('./City').catch(error => {
    renderer = undefined
    throw error
  })
}

function transfer(course: Course) {
  return Promise.all([loadRenderer(), loadDistrict(course)])
}
let prepared: { course: Course; request: ReturnType<typeof transfer> } | undefined

// Begin both transfers at the point of selection. No WebGL context or scene
// is created until the player confirms. The mounted boundary owns failures.
export function prepareCity(course: Course) {
  const request = transfer(course)
  prepared = { course, request }
  void request.catch(() => {})
}

// Consume one stable promise per visit, including rejection. Starting imports in
// a suspended render would repeatedly replace a failed promise before Retry.
export function claimCity(course: Course) {
  const batch = prepared
  prepared = undefined
  return batch?.course === course ? batch.request : transfer(course)
}
