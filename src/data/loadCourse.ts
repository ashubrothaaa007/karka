import { destinations, type Course } from './destinations'
import { registerMissions } from '../../supabase/functions/tea/missions'
import { registerLessons } from './vocabulary'

// Kochi and Chennai retain their existing synchronous API and saved identifiers.
// Extra destinations have their own chunks. Import failures are safe to retry.
const packs = {
  hi: () => import('../../supabase/functions/tea/packs/hi'),
  te: () => import('../../supabase/functions/tea/packs/te'),
  kn: () => import('../../supabase/functions/tea/packs/kn'),
  bn: () => import('../../supabase/functions/tea/packs/bn'),
  mr: () => import('../../supabase/functions/tea/packs/mr'),
  gu: () => import('../../supabase/functions/tea/packs/gu'),
  pa: () => import('../../supabase/functions/tea/packs/pa'),
  od: () => import('../../supabase/functions/tea/packs/od'),
}
export async function loadCourse(course: Course) {
  if (course === 'ml' || course === 'ta') return
  const d = destinations[course]
  const [data] = await Promise.all([
    packs[course](),
    typeof document !== 'undefined' && document.fonts?.load('700 24px "' + d.font + '"', d.native).catch(() => []),
  ])
  registerMissions(course, data.missions)
  registerLessons(course, data.units)
}
