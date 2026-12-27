import {
  Group,
  Mesh,
  MeshLambertMaterial,
  MeshBasicMaterial,
  SphereGeometry,
  type Object3D,
} from 'three'
import { Maker, pi, softened, type XYZ } from './townArt'
import { contact } from './surfaces'
import { avatars, tint, type Game } from '../services/game'
import type { Course } from '../data/destinations'

const oval = new SphereGeometry(1, 12, 9)
const soft = softened(2)
const smallOval = new SphereGeometry(1, 8, 5)
const smallSoft = softened(1)
const hair = '#281d26',
  dark = '#132c38',
  gold = '#ffba35',
  milk = '#fff6da'
const sides = [-1, 1]

class Sculpt extends Maker {
  constructor(private readonly simple: boolean) { super() }
  round(c: string, pos: XYZ, size: XYZ, roll = 0, pitch = 0) {
    this.shape(this.simple || size[0] < .073 ? smallOval : oval, c, pos, size, [pitch, 0, roll])
  }
  cushion(c: string, pos: XYZ, size: XYZ, roll = 0) {
    this.shape(this.simple || size[0] < .25 ? smallSoft : soft, c, pos, size, [0, 0, roll])
  }
}

function joint(parent: Group, xyz: XYZ, draw: (art: Sculpt) => void, fabric: MeshLambertMaterial) {
  const art = new Sculpt(parent.userData.walker === true)
  draw(art)
  const mesh = new Mesh(art.bake(), fabric)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.position.set(...xyz)
  parent.add(mesh)
  return mesh
}

function base(size: number) {
  const root = new Group(),
    body = new Group()
  const { geo, material } = contact(size * 1.41, size * 1.17)
  const shadow = new Mesh(geo, material)
  root.add(body, shadow)
  return { root, body, shadow, fabric: new MeshLambertMaterial({ vertexColors: true }) }
}

export function disposeRig(root: Object3D) {
  const materials = new Set<MeshLambertMaterial | MeshBasicMaterial>()
  root.traverse((node) => {
    if (node instanceof Mesh) {
      node.geometry.dispose()
      materials.add(node.material)
    }
  })
  materials.forEach((m) => m.dispose())
  root.removeFromParent()
}

function pack(a: Sculpt, color: string) {
  for (const s of sides) {
    a.cushion(dark, [s * 0.2, 1.12, 0], [0.083, 0.27, 0.403], 0.13 * s)
    a.cushion('#357177', [s * 0.2, 1.15, 0], [0.05, 0.25, 0.414], 0.13 * s)
    a.cushion(dark, [s * 0.2, 0.95, 0.168], [0.073, 0.28, 0.044])
  }
  a.cushion(dark, [0, 1.216, -0.235], [0.185, 0.146, 0.052])
  a.cushion('#207476', [0, 0.928, -0.22], [0.53, 0.59, 0.255])
  a.cushion(color, [0, 0.972, -0.244], [0.49, 0.54, 0.26])
  a.cushion('#19505b', [0, 0.89, -0.328], [0.415, 0.277, 0.16])
  a.cushion('#238d87', [0, 0.864, -0.35], [0.403, 0.205, 0.151])
  a.cushion('#e9ac50', [0, 0.944, -0.429], [0.325, 0.013, 0.01])
  a.cushion(milk, [-0.125, 0.91, -0.434], [0.023, 0.07, 0.012], -0.12)
  a.cushion(color, [0, 1.12, -0.319], [0.49, 0.19, 0.154])
  for (const s of sides) {
    a.cushion('#a65628', [s * 0.153, 1.081, -0.399], [0.05, 0.143, 0.02])
    a.cushion(milk, [s * 0.153, 1.045, -0.41], [0.059, 0.04, 0.014])
  }
  a.cushion(milk, [0, 1.118, -0.404], [0.099, 0.099, 0.025], pi / 4)
  a.cushion('#18665e', [0, 1.118, -0.421], [0.055, 0.055, 0.016], pi / 4)
  a.tube('#64d2da', [0.264, 0.932, -0.21], 0.065, 0.23, 1, 10)
  a.tube(milk, [0.264, 1.068, -0.21], 0.042, 0.055)
  a.cushion('#19505b', [0.267, 0.854, -0.2], [0.145, 0.2, 0.178])
}

const clothes = ['#139484', '#e9ac3f', '#d94e41', '#4b9dd9', '#25518c', '#fff2d6', '#d783cd', '#7181bc']
const chennaiClothes = ['#da5132', '#b48758', '#128779', '#528ab0', '#30547f', '#fff2d6', '#977ac4', '#337c82']
export function person(id: number, outfit?: Game, course: Course = 'ml') {
  const { root, body, shadow, fabric } = base(0.41)
  // Background pedestrians never enter conversations, so a much smaller
  // tessellation budget suffices for their curved joints and faces.
  body.userData.walker = id >= 10
  const hero = !!outfit
  const female = [2, 4, 6].includes(id % 8)
  const tamil = !hero && course === 'ta'
  const local = !hero && !tamil && course !== 'ml'
  const regional = local ? ({ hi: 2, te: 3, kn: 0, bn: 1, mr: 4, gu: 5, pa: 6, od: 7, ml: 0, ta: 0 })[course] : 0
  const shirt = outfit ? tint(outfit.shirt) : (tamil ? chennaiClothes : clothes)[(id + regional) % clothes.length]
  const skin = outfit ? avatars[outfit.avatar].skin : ['#a95e35', '#884931', '#b66a46', '#c17b52'][Math.abs(id) % 4]
  const mundu = hero ? outfit.shirt === 'kasavu' : local
    ? (course === 'kn' || course === 'od' || course === 'bn') && id === 5
    : (tamil ? [0, 5] : [0, 1, 5, 7]).includes(id % 8)
  const sari = female && id % 8 !== 6 && course !== 'pa'
  const skirt = mundu || sari
  const sariColor = local ? (id % 8 === 4 ? '#2f8395' : course === 'bn' ? milk : '#c14161')
    : id % 8 === 4 ? (tamil ? '#47b5be' : '#71b5cd') : (tamil ? '#b72960' : '#fdb54d')
  const pants = sari ? sariColor : mundu ? milk : tamil && id % 8 === 1 ? '#835c40' : '#253958'
  const trim = (tamil && mundu) || (course === 'bn' && sari) ? '#a3322a' : skirt ? gold : milk
  const moustache = !hero && [0, 1, 5].includes(id % 8)
  const head = joint(
    body,
    [0, 1.51, 0],
    (a) => {
      a.round(skin, [0, 0, 0.009], [0.315, 0.323, 0.295])
      a.round(skin, [0, -0.064, 0.038], [0.289, 0.234, 0.262])
      for (const s of sides) {
        a.round(skin, [s * 0.302, -0.045, 0.008], [0.062, 0.086, 0.068])
        a.round('#7f3d29', [s * 0.331, -0.04, 0.052], [0.024, 0.05, 0.019])
        if (female) a.round(gold, [s * 0.319, -0.125, 0.047], [0.031, 0.04, 0.027])
        a.round('#291922', [s * 0.119, -0.037, 0.285], [0.038, 0.056, 0.021])
        a.round('#fffbee', [s * 0.119 - 0.01, -0.017, 0.303], [0.012, 0.015, 0.008])
        a.round(hair, [s * 0.123, 0.058, 0.27], [0.066, 0.016, 0.013], s * -0.08)
        a.round('#cd6749', [s * 0.195, -0.108, 0.227], [0.045, 0.02, 0.012], s * 0.11)
        a.round(hair, [s * 0.268, 0.075, -0.028], [0.061, 0.145, 0.165])
        if (moustache) a.round(hair, [s * 0.052, -0.122, 0.273], [0.078, 0.033, 0.021], -s * 0.29)
      }
      a.round(skin, [0, -0.086, 0.297], [0.037, 0.032, 0.033])
      a.round('#522a24', [0, -0.163, 0.257], [0.055, 0.02, 0.013])
      a.round(hair, [0, 0.119, -0.05], [0.342, 0.263, 0.321])
      a.round(hair, [0, -0.015, -0.15], [0.313, 0.225, 0.207])
      if (outfit?.avatar === 1 || outfit?.avatar === 3) {
        for (const offset of (outfit.avatar === 1 ? [0] : [-.245,.245])) {
          a.round('#168074', [offset, .277, -.145], [.14,.09,.119])
          a.round(hair, [offset,.36,-.18], [.174,.165,.172])
        }
        a.round(hair, [0.12, 0.175, 0.162], [0.217, 0.102, 0.159], -0.48)
      } else if (female) {
        a.round('#c83129', [0, 0.049, 0.31], [0.016, 0.016, 0.012])
        a.round(hair, [0, 0.119, -0.338], [0.16, 0.177, 0.16])
        a.round(hair, [0.12, 0.175, 0.162], [0.217, 0.102, 0.159], -0.48)
        if (tamil && id % 8 === 2) {
          // Malli flowers around Selvi’s bun.
          for (let j = 0; j < 10; j++) {
            const t = j * pi / 5
            a.gem(milk, [Math.sin(t) * .166, .11 + Math.cos(t) * .176, -.324], [.064, .064, .064])
          }
        }
      } else {
        // Swept fringe and scalloped curls at the nape.
        for (let j = 0; j < 11; j++) {
          const angle = (j * 2 * pi) / 11
          a.round(
            j % 2 ? '#322329' : hair,
            [0.211 * Math.sin(angle), 0.164 + 0.032 * Math.cos(angle * 3), 0.21 * Math.cos(angle) - 0.028],
            [0.121, 0.146, 0.129],
            angle,
          )
        }
        a.round('#39262a', [-0.083, 0.268, 0.141], [0.242, 0.159, 0.2], 0.37)
        a.round('#302127', [0.121, 0.26, 0.163], [0.178, 0.119, 0.156], -0.4)
        a.round('#312128', [0.095, 0.358, 0], [0.17, 0.054, 0.089], 0.44)
      }
      if (outfit?.avatar === 2) {
        a.round('#158474', [0,.245,0], [.367,.223,.342])
        a.round('#ffbe4f', [0,.172,.277], [.343,.038,.254])
        a.round('#ffbe4f', [0,.461,0], [.056,.03,.052])
      } else if (tamil && id === 0) {
        a.tube(milk, [0, .201, 0], .359, .098, .97, 16)
        a.tube('#e8462c', [0, .19, 0], .36, .029, 1, 16)
        a.cushion(milk, [-.32, .11, -.087], [.093, .26, .13], -.27)
      } else if (course === 'pa' && (id === 0 || id === 7)) {
        const color = id === 0 ? '#ee6926' : '#297b9d'
        a.round(color, [0, .256, -.012], [.38, .254, .357])
        for (const s of sides) a.round(color, [s * .126, .21, .058], [.267, .134, .352], s * .466)
        a.round(hair, [0, -.237, .12], [.236, .126, .178])
      } else if (id === 3 || id === 5) {
        a.tube(shirt, [0, 0.3, 0], 0.36, 0.14, 0.86, 14)
        a.round(dark, [0, 0.238, 0.275], [0.331, 0.031, 0.215])
      }
    },
    fabric,
  )
  joint(
    body,
    [0, 0, 0],
    (a) => {
      a.tube(skin, [0, 1.255, 0], 0.124, 0.16)
      a.cushion(shirt, [0, 0.921, 0], [0.548, 0.593, 0.37])
      a.round(shirt, [0, 1.097, 0], [0.311, 0.147, 0.193])
      a.cushion(shirt, [0, 0.692, 0], [0.57, 0.131, 0.38])
      a.tube(trim, [0, 1.232, 0], 0.154, 0.04, 1, 12)
      if (hero) pack(a, tint(outfit.bag))
      if (skirt) {
        a.tube(pants, [0, 0.413, 0], 0.315, 0.56, 0.91, 12)
        a.tube(trim, [0, 0.173, 0], 0.317, 0.038, 1, 12)
        a.box(trim, [0.111, 0.389, 0.276], [0.036, 0.49, 0.029])
        if (sari) a.cushion(pants, [0, 0.966, 0], [0.175, 0.746, 0.407], -0.623)
        if (tamil) {
          a.tube(gold, [0, .216, 0], .315, .018, 1, 12)
          if (sari) a.box(gold, [-.064, 1.005, .201], [.024, .5, .012], [0, 0, -.623])
        }
      }
      if (!hero && !sari) {
        a.cushion(shirt, [0.152, 1.015, 0.175], [0.155, 0.126, 0.047])
        for (const y of [0.88, 1, 1.12]) a.round(milk, [0, y, 0.192], [0.016, 0.016, 0.01])
        if (id === 0) {
          a.cushion(milk, [-0.186, 0.974, 0], [0.135, 0.578, 0.44], -0.08)
          a.cushion('#f3833d', [-0.164, 0.771, 0.227], [0.124, 0.037, 0.02])
        }
        if (course === 'pa' && female) {
          a.cushion(shirt, [0, .621, 0], [.582, .27, .416])
          for (const s of sides) a.cushion('#ffcb42', [s * .163, .951, .148], [.119, .668, .14], s * .083)
        }
        if ((tamil || local) && id === 3) {
          a.box(dark, [0, .915, .202], [.05, .786, .023], [0, 0, -.59])
          a.cushion('#803421', [-.17, .664, .213], [.319, .214, .131])
          a.cushion('#b15934', [-.17, .726, .244], [.329, .101, .09])
          a.box(gold, [-.17, .678, .291], [.055, .047, .015])
        }
      }
    },
    fabric,
  )

  const limbs = sides.map((s) => {
    const arm = joint(
      body,
      [s * 0.308, 1.141, 0],
      (a) => {
        a.cushion(skin, [0, -0.239, 0], [0.154, 0.394, 0.166])
        a.cushion(shirt, [0, -0.062, 0], [0.206, 0.291, 0.246])
        a.cushion(trim, [0, -0.169, 0], [0.209, 0.042, 0.25])
        a.round(skin, [0, -0.462, 0.017], [0.096, 0.116, 0.096])
        a.round(skin, [-s * 0.045, -0.449, 0.092], [0.049, 0.064, 0.051])
        if (s === -1) a.tube(dark, [0, -0.373, 0], 0.103, 0.06)
      },
      fabric,
    )
    const leg = joint(
      body,
      [s * 0.143, 0.66, 0],
      (a) => {
        a.cushion(pants, [0, -0.245, 0], [0.226, 0.53, 0.254])
        a.cushion(skirt ? skin : '#314c67', [0, -0.49, 0], [0.22, 0.13, 0.244])
        a.cushion(skirt ? '#623325' : milk, [0, -0.605, 0.041], [0.235, 0.098, 0.382])
        a.cushion(skirt ? skin : shirt, [0, -0.554, 0.044], [0.226, 0.13, 0.363])
        a.cushion(skirt ? '#522c24' : milk, [0, -0.52, 0.105], [0.225, 0.08, 0.079])
        if (!skirt) a.cushion(milk, [0, -0.547, -0.129], [0.126, 0.054, 0.046])
      },
      fabric,
    )
    return { s, arm, leg }
  })
  // A printed slip sits against the NPC's left thumb. The accessible full-size
  // reading opens in the dialogue, including when using the overhead map.
  const paper = !hero && [0,2,3,4,5].includes(id) ? joint(body, [-.25, 1.05, .535], a => {
    a.box(milk, [0,0,0], [.37,.42,.018])
    a.box('#198476', [0,.145,.011], [.30,.05,.006])
    for (const [i,width] of [.2,.27,.23,.13].entries())
      a.box(dark, [width / 2 - .14,.057 - i * .054,.011], [width,.015,.006])
    a.box(gold, [.11,-.115,.011], [.06,.06,.007])
  }, fabric) : undefined
  if (paper) {
    paper.visible = false
    paper.rotation.z = -.13
  }
  // A single silhouette for a distant resident. Keep the pedestrian's original
  // animated legs and gait. Cross over well beyond the interaction radius.
  const walking = id >= 10
  const near = body.children.filter(o => !walking || !limbs.some(l => o === l.leg))
  const far = hero ? undefined : joint(body, [0, 0, 0], a => {
    a.shape(smallOval, skin, [0, 1.51, 0], [.327, .326, .298], [0, 0, 0])
    const turban = course === 'pa' && (id === 0 || id === 7)
    const cap = id === 3 || id === 5
    const top = turban ? id === 0 ? '#ee6926' : '#297b9d' : cap ? shirt : hair
    a.shape(smallOval, top, [0, 1.732, -.035], [.35, .204, .331], [0, 0, 0])
    if (female) a.gem(hair, [0, 1.56, -.26], [.21, .23, .21])
    if (tamil && id === 0) a.tube(milk, [0, 1.711, 0], .359, .098)
    a.box(shirt, [0, .936, 0], [.565, .62, .381])
    if (skirt) a.tube(pants, [0, .412, 0], .319, .56, .91)
    if (sari) a.box(pants, [0, .966, 0], [.175, .746, .407], [0, 0, -.623])
    for (const s of sides) {
      a.gem(dark, [s * .121, 1.48, .277], [.041, .053, .027])
      a.box(shirt, [s * .321, 1.067, 0], [.201, .31, .246])
      a.box(skin, [s * .354, .759, 0], [.148, .339, .153])
      if (!walking) {
        a.box(pants, [s * .143, .391, 0], [.226, .542, .253])
        a.box(skirt ? '#623325' : milk, [s * .143, .08, .044], [.234, .144, .371])
      }
    }
  }, fabric)
  if (far) far.visible = false
  function setRange(distance: number) {
    if (!far) return
    const distant = distance > (far.visible ? 13 : 15)
    if (distant === far.visible) return
    far.visible = distant
    for (const part of near) part.visible = !distant && part !== paper
  }
  function pose(time: number, stride = 0, speed = 0, jump = 0, land = 0, greet = false, reading = false) {
    if (hero) shadow.material.opacity = 1 - Math.min(.75, jump * .62)
    const moving = Math.min(1, speed / 2)
    const wave = Math.sin(stride) * moving
    const bounce = Math.abs(Math.sin(stride)) * 0.057 * moving
    body.position.y = jump + bounce + 0.014 * (1 + Math.sin(time * 2.45 + id)) - land * 0.053
    body.rotation.x = speed * 0.022
    body.rotation.z = Math.sin(stride * 0.5) * moving * 0.023
    head.rotation.y = Math.sin(time * 1.2 + id) * 0.118 * (1 - moving)
    head.rotation.x = Math.sin(time * 2.5 + id) * 0.037
    if (paper) paper.visible = reading
    for (const { s, arm, leg } of limbs) {
      arm.rotation.z = s * (0.121 + 0.04 * Math.sin(time * 2.8 + id) + (jump ? 0.72 : 0))
      arm.rotation.x = jump ? -0.58 : -s * wave * (0.46 + speed * 0.057)
      if (greet && s === 1) arm.rotation.z = 2.16 + Math.sin(time * 6) * 0.29
      if (reading && paper && s === -1) arm.rotation.x = -1.38
      leg.rotation.x = jump ? s * 0.69 : s * wave * (skirt ? 0.265 : 0.42 + speed * 0.055)
    }
  }
  return { root, pose, setRange }
}

export function squirrel(outfit: Game) {
  const { root, body, shadow, fabric } = base(0.31)
  const fur = '#ffa425',
    stripe = '#903d21'
  const head = joint(
    body,
    [0, 0.593, 0.068],
    (a) => {
      a.round(fur, [0, 0, 0], [0.292, 0.256, 0.262])
      a.round(fur, [0.016, 0.214, 0.05], [0.116, 0.055, 0.08], -0.65)
      for (const s of sides) {
        a.round(milk, [s * 0.086, -0.053, 0.151], [0.184, 0.151, 0.115])
        a.round(dark, [s * 0.127, 0.014, 0.243], [0.054, 0.069, 0.039])
        a.round('#ffffff', [s * 0.127 - 0.014, 0.036, 0.278], [0.018, 0.022, 0.012])
        a.round('#ff7960', [s * 0.174, -0.068, 0.25], [0.042, 0.023, 0.011])
        a.round(stripe, [s * 0.077, 0.031, -0.226], [0.026, 0.17, 0.028], s * 0.18)
      }
      a.round('#462521', [0, -0.043, 0.279], [0.038, 0.027, 0.021])
      a.round('#662c26', [0, -0.107, 0.258], [0.043, 0.037, 0.012])
      a.round('#ff7960', [0, -0.126, 0.266], [0.028, 0.016, 0.009])
    },
    fabric,
  )
  const ears = sides.map((s) =>
    joint(
      body,
      [s * 0.193, 0.728, 0.084],
      (a) => {
        a.round(fur, [0, 0.062, 0], [0.093, 0.142, 0.059], -s * 0.32)
        a.round(stripe, [0, 0.072, 0.035], [0.062, 0.099, 0.034], -s * 0.32)
        if (s === -1 && outfit.accessory === 'bloom') {
          for (let i = 0; i < 6; i++)
            a.round(
              '#ff5080',
              [0.082 * Math.cos((i * pi) / 3), 0.124 + 0.082 * Math.sin((i * pi) / 3), 0.057],
              [0.06, 0.055, 0.062],
            )
          a.round(gold, [0, 0.124, 0.073], [0.068, 0.068, 0.073])
        }
      },
      fabric,
    ),
  )
  const tail = joint(
    body,
    [0, 0.173, -0.098],
    (a) => {
      a.round(fur, [0, 0.061, -0.194], [0.122, 0.114, 0.266], 0, 0.1)
      a.round(fur, [0, 0.247, -0.372], [0.172, 0.289, 0.181], 0, -0.2)
      a.round(stripe, [0, 0.358, -0.396], [0.179, 0.094, 0.19], 0, -0.16)
      a.round(fur, [0, 0.459, -0.374], [0.186, 0.149, 0.192])
      a.round(stripe, [0, 0.535, -0.342], [0.166, 0.098, 0.16], 0, 0.3)
      a.round(milk, [0, 0.594, -0.298], [0.14, 0.114, 0.123])
    },
    fabric,
  )
  joint(
    body,
    [0, 0, 0],
    (a) => {
      a.round(fur, [0, 0.235, 0], [0.201, 0.234, 0.185])
      a.round(milk, [0, 0.235, 0.105], [0.145, 0.183, 0.113])
      for (const s of sides) {
        a.round(fur, [s * 0.164, 0.249, 0.121], [0.068, 0.101, 0.064], -0.31 * s)
        a.round(fur, [s * 0.114, 0.057, 0.059], [0.089, 0.068, 0.126])
      }
      a.tube(tint(outfit.scarf), [0, 0.391, 0.029], 0.222, 0.092, 1, 12)
      a.cushion(tint(outfit.scarf), [0.169, 0.304, -0.084], [0.098, 0.221, 0.082], 0.45)
    },
    fabric,
  )
  return {
    root,
    pose(time: number, speed: number, cheer: boolean) {
      body.position.y =
        Math.abs(Math.sin(time * (cheer ? 9 : 12))) * (cheer ? 0.43 : Math.min(speed * 0.027, 0.115))
      shadow.material.opacity = 1 - body.position.y
      body.rotation.y = cheer ? time * 7 : 0
      tail.rotation.z = -0.82 + 0.31 * Math.sin(time * 3)
      tail.rotation.x = 0.17 * Math.sin(time * 4)
      head.rotation.y = -0.28 + Math.sin(time * 2) * 0.39
      head.rotation.z = 0.08 * Math.cos(time * 1.7)
      ears.forEach((ear, i) => {
        ear.rotation.z = (i ? 1 : -1) * 0.24 * Math.sin(time * 4.5 + i)
      })
    },
  }
}
