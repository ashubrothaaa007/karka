// Static imports let the Edge bundler package all courses. Browser code never imports this module.
import { registerMissions } from './missions.ts'
import { missions as hi } from './packs/hi.ts'
import { missions as te } from './packs/te.ts'
import { missions as kn } from './packs/kn.ts'
import { missions as bn } from './packs/bn.ts'
import { missions as mr } from './packs/mr.ts'
import { missions as gu } from './packs/gu.ts'
import { missions as pa } from './packs/pa.ts'
import { missions as od } from './packs/od.ts'
registerMissions('hi', hi)
registerMissions('te', te)
registerMissions('kn', kn)
registerMissions('bn', bn)
registerMissions('mr', mr)
registerMissions('gu', gu)
registerMissions('pa', pa)
registerMissions('od', od)
export * from './missions.ts'
