export const destinations = {
  ta: {
    name: 'Tamil',
    native: 'தமிழ்',
    locale: 'ta-IN',
    city: 'Chennai',
    region: 'Tamil Nadu',
    description: 'Explore Chennai and learn Tamil through real conversations.',
  },
  ml: {
    name: 'Malayalam',
    native: 'മലയാളം',
    locale: 'ml-IN',
    city: 'Kochi',
    region: 'Kerala',
    description: 'Explore Kochi and learn Malayalam through everyday adventures.',
  },
} as const

export type Course = keyof typeof destinations
export const courses = Object.keys(destinations) as Course[]
export function locationLabel(course: Course) {
  const { city, region } = destinations[course]
  return city + ' · ' + region
}
