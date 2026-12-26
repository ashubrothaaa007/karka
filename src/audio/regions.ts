import type { Course } from '../data/destinations'

// These two original diffuse traffic recordings are procedural and contain
// no speech. The foreground layers follow the physical scenes in world/regions.
type Mix = {
  street: 'street-ta' | 'street-ml'
  rate: number
  city: number
  leaves: number
  plaza: number
  grill: number
  stand: 'auto' | 'diesel'
  rail: 'metro' | 'tram' | 'train'
}
export const mixes: Record<Course, Mix> = {
  ta: { street: 'street-ta', rate: 1, city: .235, leaves: .21, plaza: .29, grill: .78, stand: 'auto', rail: 'train' },
  ml: { street: 'street-ml', rate: 1, city: .215, leaves: .5, plaza: .12, grill: .54, stand: 'auto', rail: 'train' },
  hi: { street: 'street-ta', rate: .95, city: .26, leaves: .39, plaza: .22, grill: .71, stand: 'auto', rail: 'metro' },
  te: { street: 'street-ml', rate: 1.08, city: .24, leaves: .37, plaza: .44, grill: .68, stand: 'auto', rail: 'train' },
  kn: { street: 'street-ml', rate: .9, city: .18, leaves: .63, plaza: .13, grill: .64, stand: 'auto', rail: 'metro' },
  bn: { street: 'street-ta', rate: .89, city: .23, leaves: .46, plaza: .27, grill: .47, stand: 'diesel', rail: 'tram' },
  mr: { street: 'street-ta', rate: 1.07, city: .27, leaves: .34, plaza: .36, grill: .79, stand: 'diesel', rail: 'train' },
  gu: { street: 'street-ml', rate: 1.03, city: .22, leaves: .33, plaza: .29, grill: .62, stand: 'auto', rail: 'train' },
  pa: { street: 'street-ta', rate: .93, city: .21, leaves: .25, plaza: .4, grill: .81, stand: 'auto', rail: 'train' },
  od: { street: 'street-ml', rate: .96, city: .19, leaves: .47, plaza: .31, grill: .58, stand: 'auto', rail: 'train' },
}
