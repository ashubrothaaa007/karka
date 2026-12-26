import { playerRadius, type Point, type Rect } from './layout'

type Pose = Rect & { yaw: number }
const quarter = Math.PI / 2

// Counterclockwise circuits keep vehicles on the left, with an unbroken
// route between crossings. Positions are sampled in metres along each lane.
function loop(x: number, z: number, w: number, d: number) {
  const r = 1.76, arc = r * quarter
  const width = w - 2 * r
  const height = d - 2 * r
  const length = 2 * (width + height + 2 * arc)
  const corners = [
    [x + w - r, z + d - r, width],
    [x + w - r, z + r, height],
    [x + r, z + r, width],
    [x + r, z + d - r, height],
  ]
  function sample(meters: number, into: Pose) {
    let t = meters % length
    for (let i = 0; i < corners.length; i++) {
      const [cx, cz, straight] = corners[i]
      t -= straight
      if (t <= arc) {
        const yaw = (i + 1) * quarter + Math.max(t, 0) / r
        const sx = Math.sin(yaw), sz = Math.cos(yaw)
        into.x = cx - sz * r + Math.min(t, 0) * sx
        into.z = cz + sx * r + Math.min(t, 0) * sz
        into.yaw = yaw
        into.w = 2.46 * Math.abs(sx) + 1.63 * Math.abs(sz)
        into.d = 2.46 * Math.abs(sz) + 1.63 * Math.abs(sx)
        return
      }
      t -= arc
    }
  }
  return { length, sample }
}

function pose(): Pose {
  return { x: 0, z: 0, w: 0, d: 0, h: 2.12, yaw: 0 }
}

export function routes() {
  const north = loop(-7.3, -20.3, 21.6, 18.6)
  const south = loop(-7.3, 1.7, 21.6, 18.6)
  const west = loop(-36.4, -20.3, 25.7, 40.6)
  function auto(lane: ReturnType<typeof loop>, meters: number, speed: number) {
    const body = pose()
    lane.sample(meters, body)
    return { lane, meters, body, speed, current: speed }
  }
  const cars = [
    auto(north, .12, 3.31), auto(north, 35, 3.2),
    auto(south, 42.2, 3.9), auto(south, 66, 4.3),
    auto(west, 36, 4.4), auto(west, 87, 4.8),
  ]
  const look = pose()
  let firstFrame = true
  function intersects(player: Point, pad: number) {
    return Math.abs(player.x - look.x) < look.w / 2 + pad && Math.abs(player.z - look.z) < look.d / 2 + pad
  }
  return {
    bodies: cars.map(car => car.body),
    advance(dt: number, player: Point) {
      for (const car of cars) {
        // A returning guest can be standing on a lane. Start the vehicle
        // farther back instead of trapping the player inside its footprint.
        if (firstFrame) {
          car.lane.sample(car.meters, look)
          if (intersects(player, .8)) {
            car.meters = (car.meters + car.lane.length - 6) % car.lane.length
            car.lane.sample(car.meters, car.body)
          }
        }
        const { lane, meters, speed } = car
        // Look ahead along the lane, but keep the same side clearance as
        // slide(). A wider braking box can pin a walker beside a stopped auto.
        let brake = false
        for (const ahead of [1, 2, 3]) {
          lane.sample(meters + ahead, look)
          if (intersects(player, playerRadius)) brake = true
        }
        const queuing = cars.some(other => other !== car && other.lane === lane &&
          (other.meters - meters + lane.length) % lane.length < 4.6)
        car.current += ((brake || queuing ? 0 : speed) - car.current) * (1 - Math.exp(-dt * 6.8))
        lane.sample(meters + dt * car.current, look)
        if (intersects(player, playerRadius)) continue
        car.meters = (meters + dt * car.current) % lane.length
        Object.assign(car.body, look)
      }
      firstFrame = false
    },
  }
}
