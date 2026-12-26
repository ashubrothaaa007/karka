import type { Course } from '../data/destinations'

// X runs east, -Z north. Coordinates and dimensions are in metres, centred on the junction.
export type Point = { x: number; z: number }
export type Rect = Point & { w: number; d: number; h: number }
export const bound = 34
// Shared by the painted ground, footfalls and the overhead map. Roads have
// priority. The park paths cross each lawn to the east-facing landmark.
export const lawns = [-17.9, 4.01].map(z => ({ x: 29.25, z, w: 4.92, d: 13.9, path: 5.08, width: 2.177 }))
export const garden = (c: Course) => c === 'hi' || c === 'kn'
export const waterfront = (c: Course) => c === 'ta' || c === 'ml' || c === 'mr' || c === 'bn' || c === 'gu'
export const playerRadius = .36
export const spawn: Point = { x: 0, z: 8.8 }
export const spots: (Point & { yaw: number })[] = [
  { x: 0, z: -7.5, yaw: 0 },                // Biju’s Tea House
  { x: -18.6, z: -7.6, yaw: .25 },         // Auto stand
  { x: -21, z: 7.6, yaw: Math.PI },        // Market
  { x: -4.5, z: 16, yaw: -Math.PI / 2 },   // Jetty bus stop
  { x: 0, z: 27, yaw: Math.PI },           // Ernakulam
  { x: 8.5, z: 7.6, yaw: Math.PI },        // Hotel Malabar
  { x: 31, z: -12, yaw: -Math.PI / 2 },    // Marine Drive
  { x: 23, z: 8, yaw: Math.PI },           // Lotus Lane
]

export const walks: [Point, Point][] = [
  [{ x: -4, z: -5.4 }, { x: 10.8, z: -5.4 }],
  [{ x: -14.7, z: -18 }, { x: -14.7, z: -4.8 }],
  [{ x: -29.2, z: 5.5 }, { x: -16, z: 5.5 }],
  [{ x: 4.6, z: 5 }, { x: 11.9, z: 5 }],
  [{ x: 11.1, z: 17.1 }, { x: -.6, z: 17.1 }],
  [{ x: -8, z: 26.15 }, { x: 8, z: 26.15 }],
  [{ x: 20.8, z: -17 }, { x: 20.8, z: -2 }],
  [{ x: 32, z: -19 }, { x: 32, z: 16 }],
  [{ x: 12.14, z: -15 }, { x: 12.14, z: -4.7 }],
  [{ x: -14.8, z: 4.5 }, { x: -14.8, z: 17 }],
]

export const avenues = [-9, 16]
export const streets = [-22, 0, 22]
export const lane = 3.5
export const roads: Rect[] = [
  ...avenues.map(x => ({ x, z: 0, w: lane * 2, d: bound * 2, h: 0 })),
  ...streets.map(z => ({ x: 0, z, w: bound * 2, d: lane * 2, h: 0 })),
]

function footprint(x: number, z: number, w: number, d: number, h: number): Rect {
  return { x, z, w, d, h }
}

export const tea = footprint(0, -12.45, 8.4, 7.1, 4.8)
export const market = footprint(-22, 12.3, 11, 6.7, 3.8)
export const hotel = footprint(8, 12.6, 6.4, 7.1, 7.8)
export const station = footprint(-.5, 31.25, 18, 5.4, 6.4)
export const shelter = footprint(-19.9, -11.9, 6.4, 5.6, 3.1)
export const busStop = footprint(-2.9, 15, 1.5, 5.1, 3)
export const bookshop = footprint(25.3, 12.4, 6.5, 6.4, 3.8)

// Shop types use a label index from the town's sign atlas. Unlabelled lots are homes.
export const lots = [
  { rect: footprint(8.6, -12.4, 6.3, 7, 7), yaw: 0, tint: 1, sign: 8 },
  { rect: footprint(-26.6, -12.5, 5.6, 7, 10), yaw: 0, tint: 2, sign: 9 },
  { rect: footprint(24.21, -12, 5.26, 8, 6.8), yaw: 0, tint: 3 },
  { rect: bookshop, yaw: Math.PI, tint: 4 },
  { rect: footprint(-28, -30.9, 7, 5.8, 6.8), yaw: 0, tint: 0 },
  { rect: footprint(-20, -31, 6.6, 6.5, 4), yaw: 0, tint: 3 },
  { rect: footprint(-.5, -31, 6.8, 6, 4.2), yaw: 0, tint: 2 },
  { rect: footprint(8, -31, 7, 6, 7), yaw: 0, tint: 4, sign: 10 },
  { rect: footprint(25, -31, 7, 6, 4.2), yaw: 0, tint: 1 },
  { rect: footprint(24.5, 31, 6.8, 6, 7), yaw: Math.PI, tint: 0, sign: 11 },
  { rect: footprint(-29, 31, 7, 6, 4), yaw: Math.PI, tint: 3 },
  { rect: footprint(-20, 31, 8, 6, 7), yaw: Math.PI, tint: 1, sign: 12 },
]

export const buildings: Rect[] = [tea, market, hotel, station, shelter, busStop, ...lots.map(l => l.rect)]

// Render and collide with exactly the same street furniture.
export const palms = [
  [-4.65, -7.6, 7.6], [4.72, -8, 6.6], [10.8, -6.9, 7.1],
  [-5, 6.7, 6.9], [4.5, 6.4, 8], [11.5, 8, 6.4],
  [-16.3, -7.3, 7], [-16.2, 7.3, 6], [-30, 5.4, 7.1], [-30.5, -5.5, 6.9],
  [0, -17.4, 8], [-3.5, -17.3, 8.9], [7.6, -17, 9], [-17.4, -16, 8.3],
  [4, -27, 6.8], [-15.5, -26.4, 7.4], [-12.5, 28.4, 7.5], [10, 27, 8],
  [29.8, -7, 7.5], [30, 6.8, 7], [29.5, -19, 6.7], [29.5, 18, 6.1],
  [-30, 17, 7.3], [-2.8, 9.7, 5.9], [3.2, 15, 7.7], [21.6, 6.1, 7],
]
export const lamps = [
  [-5, -4.2], [6.45, -4.18], [11.85, 4], [-4.78, 10],
  [-13, -4.1], [-13, 4.25], [-13, -17.3], [-13.2, 17.4],
  [12, -17.8], [12, 17.5], [20.2, -4.1], [20.2, 4.1],
  [-4.8, -26], [12, -26], [-13.2, 26.2], [12, 26.1],
  [29, -4.4], [29, 4.6], [-27.5, 4.35], [-27.5, -4.3],
]
export const benches = [
  [-2.58, -7.35, 0], [2.58, 6.87, Math.PI], [8.5, -6.8, 0], [-21, -6.8, 0],
  [-18, 7.4, Math.PI], [26, 7.2, Math.PI], [4.6, 27.6, Math.PI],
  [30.15, -15.4, Math.PI / 2], [30.15, 15.4, Math.PI / 2],
]
export const beds = [
  [-3.87, 8.15, 2.8, 4.65], [5, 7, 2, 1.6], [-4.46, -9.5, 1.7, 4.6], [4.8, -10, 1.4, 5.2],
  [2.2, 14.9, 3.45, 2.1], [-30, 12, 3, 10], [-30.25, -12, 2.65, 11],
  [25, -6.8, 5, 1.2], [28, 7, 2, 2.15], [-16.4, -11.4, 1.35, 8.1],
  [6, -17, 9, 1.3], [30, 12, 1.65, 3], [30, -8, 1.65, 3],
]
export const cart = footprint(-1.92, 6.74, 1.9, 1.08, 2.79)
export const chalkboard = footprint(2.7, -7.4, 1.12, .8, 1.25)
export const trafficSolids: Rect[] = []
export const solids: Rect[] = [
  ...buildings, cart, chalkboard, footprint(33.78, -10.4, .2, .2, 2.7), footprint(26.84, 8.83, .2, .2, 2.7),
  ...palms.map(([x, z]) => footprint(x, z, .65, .65, 5.5)),
  ...lamps.map(([x, z]) => footprint(x, z, .36, .36, 4.2)),
  ...benches.map(([x, z, yaw]) => footprint(x, z, yaw === Math.PI / 2 ? .7 : 2, yaw === Math.PI / 2 ? 2 : .7, .97)),
  ...beds.map(([x, z, w, d]) => footprint(x, z, w, d, .7)),
]
