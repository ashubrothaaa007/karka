import type { Course } from '../data/destinations'
import type { District } from './town'

// Only import the selected city's art. A network failure must not poison a
// destination for the rest of the session.
const cache: Partial<Record<Course, Promise<District>>> = {}
const loaders: Record<Course, () => Promise<District>> = {
  ml: () => import('./landmarks'),
  ta: () => import('./chennai'),
  hi: () => import('./regions/delhi').then(m => m.default),
  te: () => import('./regions/hyderabad').then(m => m.default),
  kn: () => import('./regions/bengaluru').then(m => m.default),
  bn: () => import('./regions/kolkata').then(m => m.default),
  mr: () => import('./regions/mumbai').then(m => m.default),
  gu: () => import('./regions/ahmedabad').then(m => m.default),
  pa: () => import('./regions/amritsar').then(m => m.default),
  od: () => import('./regions/bhubaneswar').then(m => m.default),
}
export function loadDistrict(course: Course) {
  return cache[course] ??= loaders[course]().catch(error => {
    delete cache[course]
    throw error
  })
}
