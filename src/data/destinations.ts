import { languages as destinations, type Course } from '../../supabase/functions/tea/languages'
export { destinations, type Course }
export const courses = Object.keys(destinations) as Course[]
export function locationLabel(course: Course) {
  const { city, region } = destinations[course]
  return city + ' · ' + region
}
