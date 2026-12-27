import { bookshop, busStop, hotel, lots, market, shelter, station, streets, tea, type Rect } from './layout'
import { auto, platform } from './streets'
import { Maker, pi, type XYZ } from './townArt'

export const course = 'ta'
export const labels = [
  ['MANI’S TEA STALL', 'மணி டீ கடை', '#a52931', '#ffe284'],
  ['CHENNAI AUTO STAND', 'ஆட்டோ நிலையம்', '#182f4a', '#ffd14d'],
  ['MYLAPORE MARKET', 'மயிலாப்பூர் சந்தை', '#126759', '#fff1aa'],
  ['MTC BUS STOP', 'பேருந்து நிறுத்தம்', '#8d2039', '#ffe492'],
  ['CHENNAI CENTRAL', 'சென்னை சென்ட்ரல்', '#ffc525', '#2c2430'],
  ['GOPAL TIFFIN CENTRE', 'கோபால் உணவகம்', '#106254', '#fff594'],
  ['MARINA BEACH', 'மெரினா கடற்கரை', '#175189', '#fffab4'],
  ['TAMIL BOOKSHOP', 'தமிழ் புத்தகக் கடை', '#504082', '#ffdf6a'],
  ['MADRAS SILKS', 'மதராஸ் பட்டுகள்', '#78265a', '#ffdb72'],
  ['FLOWER STALL', 'பூக்கடை', '#135e78', '#fff7c5'],
  ['FILTER COFFEE', 'ஃபில்டர் காபி', '#853922', '#ffd582'],
  ['CITY PHARMACY', 'மருந்தகம்', '#006572', '#fff8d3'],
  ['SWEETS & SNACKS', 'இனிப்பகம்', '#a03c1f', '#fff5b6'],
  ['TEA  ₹10', 'டீ', '#a7292c', '#fffab3'],
  ['MARINA BEACH', 'மெரினா கடற்கரை', '#fff1b7', '#202d3c'],
  ['IDLI  ·  DOSAI', 'இட்லி · தோசை', '#ffe6ad', '#a32922'],
]

const cream = '#fff0c7'
const gold = '#ffbd21'
const coral = '#db4d30'
const teal = '#087e87'
const blue = '#255488'
const ink = '#262a41'
const wood = '#853427'
const steel = '#b0d3d7'
const silver = '#f0fcff'
const sides = [-1, 1]
const flat: XYZ = [pi / 2, 0, 0]

function board(a: Maker, id: number, y: number, z: number, w: number, h: number) {
  a.box(ink, [0, y, z - .06], [w + .24, h + .22, .22])
  a.box(cream, [0, y, z + .06], [w + .14, h + .12, .098])
  a.sign(id, 0, y, z + .121, w, h)
}

function disc(a: Maker, color: string, x: number, y: number, z: number, r: number) {
  a.tube(color, [x, y, z], r, .066, 1, 18, flat)
}

function arch(a: Maker, x: number, sill: number, z: number, r: number, h: number, trim: string) {
  const y = sill + h
  for (const [depth, radius, tint] of [[0, r, trim], [.076, r * .79, ink]] as const) {
    disc(a, tint, x, y, z + depth, radius)
    a.box(tint, [x, sill + h / 2, z + depth], [2 * radius, h + .06, .073])
  }
  a.box('#35718d', [x, y - h * .42, z + .122], [r * 1.34, h * .77, .035])
  a.box(trim, [x, y, z + .16], [r * 2.15, .08, .12])
  a.box(trim, [x, sill + h / 2, z + .156], [.07, h, .06])
  a.box(trim, [x, sill, z + .09], [r * 2.26, .15, .34])
}

function garland(a: Maker, span: number, y: number, z: number, sections: number) {
  for (let i = 0; i <= sections * 12; i++) {
    const x = span * (i / (sections * 12) - .5)
    const dy = Math.sin(i % 12 * pi / 12) * .265
    a.gem(i % 4 < 2 ? gold : '#ff8434', [x, y - dy, z], [.12, .108, .106])
    if (i % 3 === 0) a.gem('#61ab43', [x, y - dy - .084, z], [.071, .15, .062], [0, 0, -.27])
  }
}

// Painted sunbursts and stepped parapets frame a steel tea tumbler and saucer.
function teaStall(a: Maker) {
  a.group([tea.x, 0, tea.z], 0, () => {
    a.box('#ffbb54', [0, 1.95, -.42], [8.22, 3.9, 6.16])
    a.box(coral, [0, .43, 0], [8.38, .87, 7])
    a.box(cream, [0, .88, 0], [8.41, .14, 7.05])
    a.box(cream, [0, 4, -.06], [8.77, .26, 7.26])
    a.box(teal, [0, 4.26, -.08], [8.41, .29, 7.03])
    a.box(cream, [0, 4.46, -.08], [8.54, .117, 7.13])
    a.group([0, 0, -3.53], pi, () => {
      for (const x of [-2.72, 0, 2.72]) arch(a, x, 1.2, 0, .87, 1.3, cream)
    })
    for (const s of sides) {
      a.group([s * 4.14, 0, -.35], s * pi / 2, () => {
        for (const x of [-1.44, 1.44]) arch(a, x, 1.19, 0, .86, 1.34, cream)
      })
      a.box(coral, [s * 2.12, 4.51, 3.2], [1.54, .36, .51])
      a.box(cream, [s * 2.12, 4.73, 3.2], [1.66, .091, .59])
      a.box('#efa42d', [s * 1.21, 4.57, 3.22], [.77, .83, .49])
      a.box(cream, [s * 1.21, 5, 3.22], [.86, .115, .57])
      a.tube(cream, [s * 3.83, 1.97, 3.22], .231, 3.92, .86, 10)
      for (const y of [.28, .73, 2.45, 2.62, 3.86])
        a.tube(teal, [s * 3.83, y, 3.22], .273, .14)
      a.box(coral, [s * 3.81, 3.53, 3.32], [.76, 1.8, .72])
      for (const y of [3.19, 3.54, 3.89])
        a.box(gold, [3.81 * s, y, 3.72], [.27, .27, .056], [0, 0, pi / 4])
      for (let j = 0; j < 10; j++)
        a.gem(j % 4 === 0 ? cream : '#ff9232', [s * 3.49, 2.69 - j * .119, 3.32], [.116, .114, .124])
    }
    a.box(ink, [0, 1.86, 2.68], [6.85, 2.14, .15])
    a.box('#9b3429', [0, 1.817, 2.816], [6.6, .09, .32])
    for (let i = 0; i < 15; i++) {
      const x = i * .426 - 2.98
      a.tube([teal, coral, '#6ba6ae', gold, '#af4836'][i % 5], [x, 2.085, 2.845], .163, .432)
      a.tube(cream, [x, 2.3, 2.845], .174, .04)
      a.box(cream, [x, 2.09, 3.007], [.164, .145, .022])
      a.box(wood, [x, 2.107, 3.023], [.105, .025, .01])
    }
    a.box(teal, [0, .586, 3.12], [6.934, 1.17, .826])
    for (const y of [.17, .956]) a.box(cream, [0, y, 3.544], [6.91, .072, .04])
    for (let i = -5; i <= 5; i++) {
      a.box('#60cfbd', [.59 * i, .566, 3.55], [.417, .42, .035], [0, 0, pi / 4])
      a.box(cream, [.59 * i, .566, 3.586], [.209, .211, .032], [0, 0, pi / 4])
    }
    a.box(wood, [0, 1.125, 3.15], [7.15, .171, .985])
    a.bevel(cream, [0, 1.224, 3.15], [7.24, .078, 1.047])
    // Snack case, biscuits, tumblers and the steaming boiler.
    for (const y of [1.3, 1.61, 1.929]) {
      a.box(steel, [-2.21, y, 3.2], [2.05, .049, .786])
      if (y < 1.92) for (let j = 0; j < 5; j++) {
        const x = -2.97 + .377 * j
        a.tube(y > 1.5 ? '#de7231' : '#fcb52e', [x, y + .133, 3.32], .17, .193, y > 1.5 ? .12 : .78)
      }
    }
    for (const x of [-3.194, -1.22]) a.box(steel, [x, 1.613, 3.54], [.056, .67, .059])
    for (let i = -2; i < 7; i++) {
      a.tube(ink, [i * .286, 1.27, 3.358], .124, .014, .84)
      a.tube(steel, [i * .286, 1.425, 3.358], .095, .329, 1.23)
      a.tube(silver, [i * .286, 1.575, 3.358], .122, .032)
      a.tube(wood, [i * .286, 1.595, 3.358], .105, .016)
      a.box(silver, [i * .286 - .032, 1.465, 3.459], [.028, .15, .012], [.05, 0, 0])
    }
    a.tube(ink, [2.54, 1.368, 3.28], .382, .214)
    a.tube(steel, [2.54, 1.809, 3.28], .376, .744, .93, 16)
    for (const y of [1.55, 1.989, 2.06]) a.tube(silver, [2.54, y, 3.28], .38, .04, 1, 16)
    a.tube(silver, [2.54, 2.25, 3.28], .414, .178, .36, 16)
    a.tube(ink, [2.54, 2.344, 3.28], .088, .093)
    for (const s of sides) {
      a.box(ink, [2.54 + s * .441, 1.92, 3.28], [.218, .069, .101])
      a.box(wood, [2.54 + s * .503, 1.847, 3.28], [.07, .216, .096])
    }
    a.tube(gold, [2.54, 1.655, 3.724], .057, .298, 1, 8, flat)
    a.tube(wood, [2.54, 1.639, 3.86], .058, .193)
    a.box(teal, [0, 2.742, 3.32], [8.73, .148, 1.42], [.13, 0, 0])
    a.box('#33bcac', [0, 2.684, 4.039], [8.77, .097, .115])
    a.box(cream, [0, 2.581, 4.039], [8.77, .111, .114])
    garland(a, 8.19, 2.545, 4.02, 4)
    board(a, 0, 3.582, 3.8, 6.8, 1.412)
    disc(a, teal, 0, 4.85, 3.39, 1.119)
    disc(a, cream, 0, 4.85, 3.45, 1.022)
    disc(a, coral, 0, 4.85, 3.514, .933)
    for (let i = -3; i <= 3; i++) {
      const t = i * .54
      a.box(gold, [.772 * Math.sin(t), 4.85 + .772 * Math.cos(t), 3.587], [.072, .184, .04], [0, 0, -t])
    }
    a.tube(cream, [0, 4.614, 3.69], .371, .17, 1.34, 16)
    a.tube(gold, [0, 4.969, 3.68], .23, .59, 1.38, 16)
    a.tube(cream, [0, 5.247, 3.68], .339, .068, 1, 16)
    a.tube(wood, [0, 5.286, 3.68], .28, .013, 1, 16)
  })
}

function central(a: Maker) {
  const brick = '#bd3829'
  a.group([station.x, 0, station.z], pi, () => {
    platform(a, brick)
    a.box(brick, [0, 2.951, -.21], [17.82, 5.902, 4.64])
    a.box(cream, [0, 3.347, -.213], [18, .155, 4.88])
    a.box(cream, [0, 5.878, -.21], [18.14, .259, 4.96])
    for (const s of sides) {
      a.box('#944131', [0, 6.575, -.22 + s * 1.24], [17.991, .233, 2.8], [s * .43, 0, 0])
      a.box(coral, [s * 7.591, 3.525, -.068], [2.57, 7.1, 5.16])
      a.box(cream, [s * 7.61, 7.094, -.064], [2.811, .234, 5.54])
      a.tube('#8a332e', [s * 7.61, 8.134, 1.291], 1.893, 1.989, .186, 4, [0, pi / 4, 0])
      a.tube(gold, [s * 7.61, 9.163, 1.291], .081, .539, .08)
      arch(a, s * 7.61, .186, 2.563, 1.052, 2.948, cream)
      arch(a, s * 7.61, 4.75, 2.556, .767, 1.183, cream)
      for (let j = 0; j < 3; j++) {
        const x = s * (2.95 + j * 1.209)
        arch(a, x, .13, 2.178, .556, 2.252, cream)
        arch(a, x, 3.748, 2.178, .537, 1.046, cream)
      }
      a.group([s * 8.92, 0, -.196], s * pi / 2, () => {
        for (const x of [-1.196, 1.196]) arch(a, x, .31, 0, .726, 2.6, cream)
      })
    }
    a.box(brick, [0, 4.614, .377], [4.455, 9.228, 4.412])
    arch(a, 0, .168, 2.63, 1.317, 2.274, cream)
    for (const s of sides) {
      a.box(cream, [s * 2.04, 4.526, 2.604], [.236, 9.052, .21])
      for (const t of [-1, 1]) {
        const z = .38 + t * 2.04
        a.tube(cream, [s * 2.04, 9.736, z], .197, .796)
        a.tube(brick, [s * 2.04, 10.53, z], .326, .986, .045)
      }
    }
    for (const y of [5.491, 8.607, 9.232]) a.box(cream, [0, y, .381], [4.93, .232, 4.89])
    a.tube('#773337', [0, 11.33, .378], 3.164, 4.036, .06, 4, [0, pi / 4, 0])
    a.tube(gold, [0, 13.691, .378], .128, .965, .012)
    board(a, 4, 4.469, 3.149, 7.84, 1.412)
    for (let side = 0; side < 4; side++) {
      a.group([0, 0, .381], side * pi / 2, () => {
        disc(a, cream, 0, 7.058, 2.29, 1.288)
        disc(a, ink, 0, 7.058, 2.353, 1.12)
        disc(a, cream, 0, 7.058, 2.417, 1.057)
        for (let i = 0; i < 12; i++) {
          const t = pi * i / 6
          a.box(ink, [Math.sin(t) * .895, 7.058 + Math.cos(t) * .895, 2.465], [.052, .164, .037], [0, 0, -t])
        }
        a.box(ink, [-.247, 7.171, 2.51], [.634, .098, .059], [0, 0, -.431])
        a.box(ink, [.186, 7.348, 2.509], [.084, .806, .055], [0, 0, -.589])
        disc(a, ink, 0, 7.058, 2.543, .119)
      })
    }
  })
}

const walls = ['#f4a051', '#fd8b98', '#45c3b5', '#ffd451', '#84b6ee']
const trims = ['#ac3625', '#942657', '#085e68', '#cc572e', '#325092']

function storefront(a: Maker, w: number, sign: number) {
  const wares = ['#b23850', gold, '#55bdac', '#6e4aab', '#f65e23', cream]
  a.box(wood, [0, 1.42, 0], [w - .54, 2.84, .17])
  a.box(ink, [0, 1.27, .09], [w - .85, 2.54, .134])
  a.box(teal, [0, .365, .24], [w - .86, .73, .35])
  a.box(cream, [0, .761, .28], [w - .78, .099, .54])
  if (sign === 5) {
    a.sign(15, -1.36, 1.743, .196, 2.28, .8)
    for (let j = 0; j < 3; j++) {
      const x = .519 + j * .794
      a.tube(steel, [x, 1.156, .3], .339, .673, .98, 12)
      a.tube(silver, [x, 1.52, .3], .37, .144, .25, 12)
      a.tube(ink, [x, 1.64, .3], .078, .106)
    }
    garland(a, w - .2, 2.439, 1.137, 3)
  } else if (sign === 9) {
    for (let i = 0; i < 16; i++) {
      for (let j = 0; j < 6; j++) a.gem(j === 3 ? '#bf2c46' : [cream, gold, coral][i % 3],
        [(i - 7.5) * .273, 2.346 - j * .196, .271], [.124, .135, .137])
    }
  } else {
    // Stacks of folded silk, sweets and a bookshelf with individual coloured spines.
    for (const y of [.814, 1.369, 1.924]) {
      a.box(wood, [0, y, .327], [w - .88, .072, .33])
      if (sign === 7) {
        for (let j = 0; j < 27; j++) {
          const h = .301 + (j * 7 % 13) * .0137
          a.box(wares[(j + Math.floor(y * 10)) % 6], [(j - 13) * .185, y + h / 2 + .035, .309], [.148, h, .241])
        }
      } else for (let j = 0; j < 7; j++) {
        const x = (j - 3) * (w - 1.036) / 7
        const tint = wares[(j + Math.floor(y * 10)) % 6]
        if (sign === 8) {
          for (let k = 0; k < 3; k++) a.box(k === 1 ? gold : tint, [x, y + .117 + k * .137, .34], [.659, .112, .27])
        } else a.tube(tint, [x, y + .216, .33], .17, .375)
      }
    }
  }
  a.box(sign === 5 ? teal : '#963841', [0, 2.656, .48], [w, .16, 1.34], [.205, 0, 0])
  a.box(gold, [0, 2.536, 1.146], [w, .144, .098])
  board(a, sign, 3.212, .761, w - .57, 1.038)
}

// Bright plaster, wraparound bands, sunshades, curved balconies and terrace tanks.
export function building(a: Maker, rect: Rect, yaw: number, tint: number, sign?: number) {
  const { x, z, w, h, d } = rect
  if (rect === bookshop) sign = 7
  const trim = trims[tint]
  const color = walls[tint]
  const floors = Math.round(h / 3.3)
  a.group([x, 0, z], yaw, () => {
    a.box(color, [0, h / 2, 0], [w, h, d])
    a.box(trim, [0, .246, 0], [w + .047, .492, d + .047])
    for (let i = 0; i < floors; i++) {
      const y = i * h / floors
      const top = (i + 1) * h / floors
      a.box(trim, [0, top - .216, 0], [w + .263, .274, d + .263])
      a.box(cream, [0, top - .061, 0], [w + .331, .11, d + .331])
      for (const s of sides) {
        a.group([s * w / 2, y, 0], s * pi / 2, () => {
          for (const cx of [-d / 4, d / 4]) {
            a.box(trim, [cx, 1.679, .05], [1.769, 1.737, .11])
            a.box(ink, [cx, 1.679, .122], [1.553, 1.52, .077])
            for (const k of [-1, 0, 1]) a.box(cream, [cx + k * .437, 1.679, .181], [.05, 1.521, .041])
            a.box(cream, [cx, 2.581, .266], [2.108, .142, .659], [.171, 0, 0])
          }
        })
        a.group([0, y, -d / 2], pi, () => arch(a, w * s * .237, .833, 0, .8, 1.088, cream))
      }
      a.group([0, y, d / 2], 0, () => {
        if (i === 0 && sign !== undefined) return storefront(a, w, sign)
        for (const s of sides) arch(a, s * w * .305, .737, .053, .679, 1.286, cream)
        a.box(cream, [0, 1.263, .049], [1.554, 2.526, .181])
        a.box(trim, [0, 1.214, .165], [1.337, 2.428, .139])
        a.box(wood, [0, 1.076, .273], [1.106, 1.883, .097])
        a.box(gold, [.363, 1.246, .333], [.115, .115, .043])
        a.box(cream, [0, 2.703, .299], [1.836, .176, .866])
        if (i === 0) return
        for (const y of [.179, .891, 1.068]) {
          a.box(y === .891 ? trim : cream, [0, y, .98], [w - 1.39, .127, .17])
          for (const s of sides) a.box(cream, [s * (w - 1.39) / 2, y, .485], [.17, .127, 1.112])
        }
        a.box(cream, [0, .126, .55], [w - 1.124, .196, 1.086])
        for (let j = -5; j <= 5; j++)
          a.box(trim, [j * (w - 1.407) / 10, .539, .984], [.165, .654, .115])
        for (const s of sides) {
          const bx = s * (w - 2.27) / 2
          a.tube('#c1512b', [bx, .516, .639], .266, .678, 1.34)
          a.gem('#4c9944', [bx, 1.109, .641], [.493, .536, .419])
          for (let j = -1; j <= 1; j++)
            a.gem(j ? '#f73469' : gold, [bx + j * .226, 1.342 + Math.cos(j) * .147, .79], [.159, .144, .139])
        }
      })
    }
    a.box(color, [0, h + .303, 0], [w, .605, d])
    a.box(cream, [0, h + .676, 0], [w + .226, .142, d + .226])
    for (let i = 0; i < 3; i++) {
      a.box(trim, [0, h + .869 + i * .235, d / 2 - .157], [w * .653 - i * .794, .237, .391])
      a.box(cream, [0, h + .869 + i * .235, d / 2 + .083], [w * .603 - i * .818, .069, .121])
    }
    const cx = w * .24
    a.box(trim, [-cx, h + 1.285, -d * .204], [1.966, 1.314, 2.494])
    a.box(cream, [-cx, h + 1.967, -d * .204], [2.201, .187, 2.729])
    a.tube(ink, [cx, h + 1.474, -.477], .761, 1.49, 1, 12)
    for (let i = 1; i <= 4; i++) a.tube('#45495a', [cx, h + .807 + i * .346, -.477], .799, .082, 1, 12)
  })
}

function marketHall(a: Maker) {
  a.group([market.x, 0, market.z], pi, () => {
    a.box('#d9734b', [0, 1.673, -1.142], [10.847, 3.346, 4.305])
    a.box(ink, [0, 1.61, 1.065], [10.34, 3.212, .151])
    for (const x of [-5.259, -1.756, 1.756, 5.259]) a.box(teal, [x, 1.678, 3.127], [.162, 3.356, .17])
    for (let i = 0; i < 3; i++) {
      for (const s of sides) {
        const x = (i - 1) * 3.675 + s * .919
        a.box([teal, '#cd4035', teal][i], [x, 3.676, 0], [2.038, .182, 7.29], [0, 0, -s * .405])
        a.box(cream, [x, 3.676, 3.671], [2.038, .222, .222], [0, 0, -s * .405])
      }
    }
    for (let i = 0; i < 21; i++) {
      const tint = i % 2 ? cream : '#efa51c'
      a.box(tint, [(i - 10) * .528, 3.121, 3.496], [.529, .103, 1.338], [.314, 0, 0])
      a.box(tint, [(i - 10) * .528, 2.786, 4.111], [.529, .261, .092])
    }
    board(a, 2, 3.757, 4.12, 6.41, 1.214)
    for (let i = -4; i <= 4; i++) {
      const x = 1.092 * i
      const kind = (i + 4) % 5
      a.box(i % 2 ? '#356f98' : '#b6432c', [x, .45, 2.376], [1.047, .9, 1.543])
      a.box(wood, [x, .97, 2.444], [1.085, .185, 1.503], [.295, 0, 0])
      for (const y of [.129, .381, .649]) a.box('#dc9053', [x, y, 3.158], [1.035, .073, .034])
      a.box('#f9dc94', [x, .849, 3.176], [1.07, .054, .063])
      for (let j = 0; j < 12; j++) {
        const bx = x + (j % 3 - 1) * .332
        const y = 1.079 + Math.floor(j / 3) * .124
        const z = 3.023 - Math.floor(j / 3) * .353
        const color = ['#ff6325', '#8ecb42', '#f4261d', '#3b9841', '#87428a'][kind]
        const length = kind === 0 || kind === 3 ? .251 : .192
        a.gem(color, [bx, y, z], [.181, length, .192], [.54, j * .783, 0])
        if (kind === 2 || kind === 4) a.gem('#4c9134', [bx, y + .164, z], [.082, .077, .094])
      }
      if (i % 2) {
        for (let j = 0; j < 6; j++) a.gem(j % 3 ? gold : coral, [x, 2.26 + j * .175, 2.88], [.143, .118, .139])
      }
    }
  })
}

export function landmarks(a: Maker) {
  teaStall(a)
  central(a)
  marketHall(a)
  building(a, hotel, pi, 0, 5)
  a.group([shelter.x, 0, shelter.z], 0, () => {
    for (const s of sides) {
      for (const t of sides) a.tube(blue, [s * 2.927, 1.482, t * 2.261], .122, 2.964)
      a.group([s * 1.547, 0, .573], -.258, () => auto(a, '#ffb300', true))
    }
    a.box(blue, [0, 2.925, 0], [6.795, .186, 5.682])
    a.box(gold, [0, 3.177, 0], [6.47, .319, 5.525])
    a.box(cream, [0, 1.468, -2.434], [6.069, 2.936, .184])
    board(a, 1, 3.33, 2.909, 5.659, 1.113)
  })
  a.group([busStop.x, 0, busStop.z], -pi / 2, () => {
    for (const s of sides) {
      a.tube(coral, [s * 2.348, 1.392, -.453], .105, 2.784)
      a.box(ink, [s * 1.967, .225, 0], [.116, .45, .499])
    }
    a.box(coral, [0, 2.794, 0], [5.326, .166, 2.109])
    a.box(cream, [0, 2.919, 0], [5.351, .089, 2.137])
    a.box(steel, [0, 1.457, -.497], [4.674, 2.585, .105])
    a.box(coral, [0, .494, 0], [4.627, .18, .566])
    board(a, 3, 2.867, 1.061, 4.621, .931)
    a.sign(14, 0, 1.686, -.422, 3.626, .783)
  })
  a.group([33.78, 0, -10.4], -pi / 2, () => {
    a.tube(blue, [0, 1.32, 0], .093, 2.64)
    board(a, 6, 2.414, .14, 3.727, .948)
  })
  a.group([26.84, 0, 8.83], pi, () => {
    a.tube(wood, [0, 1.32, 0], .091, 2.64)
    disc(a, cream, 0, 2.374, .1, .51)
    disc(a, teal, 0, 2.374, .185, .448)
    for (const s of sides) a.box(cream, [s * .154, 2.381, .226], [.272, .312, .068], [0, 0, s * .164])
  })
}

// Chalk and coloured powder at the thresholds. Bake the curves into the
// pavement together with the scalloped sand line so they need no extra draws.
function kolam(ctx: CanvasRenderingContext2D, x: number, z: number, size: number) {
  ctx.save()
  ctx.translate(x, z)
  ctx.scale(size, size)
  ctx.strokeStyle = '#fff9d9'
  ctx.lineWidth = .036
  for (const color of ['#e5556a', '#f5b326']) {
    for (let j = 0; j < 8; j++) {
      ctx.rotate(pi / 4)
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.moveTo(0, .08)
      ctx.bezierCurveTo(.236, .26, .254, .603, 0, .935)
      ctx.bezierCurveTo(-.254, .603, -.236, .26, 0, .08)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#fff9d9'
      ctx.beginPath()
      ctx.arc(0, 1.035, .057, 0, pi * 2)
      ctx.fill()
    }
    ctx.rotate(pi / 8)
    ctx.scale(.61, .61)
  }
  ctx.restore()
}

export function decorateGround(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#ffda8f'
  ctx.fillRect(29.744, -56, 13, 112)
  // Keep the turning ends of the roads distinct from the promenade.
  ctx.fillStyle = '#48506b'
  for (const street of streets) ctx.fillRect(29.7, street - 3.5, 4.3, 7)
  for (const [x, color] of [[35.8, '#efbe74'], [36.5, '#fffad5'], [37, '#72d8cf'], [40, '#28b7ca'], [46, '#198eba']] as const) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(56, -56)
    for (let z = -56; z <= 56; z += .22)
      ctx.lineTo(x + Math.cos(z * .63) * .47 + Math.cos(z * 1.83) * .173, z)
    ctx.lineTo(56, 56)
    ctx.fill()
  }
  ctx.fillStyle = '#d890426b'
  for (let i = 0; i < 320; i++) {
    const z = (i * 2.118 % 68) - 34
    if (streets.some(sz => Math.abs(sz - z) < 3.7)) continue
    ctx.fillRect(33.13 + 3.21 * Math.sin(327 * i), z, .118, .068)
  }
  kolam(ctx, 0, -5.912, 1.238)
  kolam(ctx, 8, 6.089, 1.076)
  kolam(ctx, 0, 6.442, 1.059)
  for (const { rect, yaw } of lots) kolam(ctx, rect.x, rect.z + Math.cos(yaw) * (rect.d / 2 + 1.164), .901)
}

function parasol(a: Maker, x: number, z: number, color: string) {
  a.tube(wood, [x, 1.145, z], .061, 2.29)
  for (let k = 0; k < 12; k++) {
    const t = k * pi / 6
    const rim = (angle: number): XYZ => [x + Math.sin(angle) * 1.462, 1.88, z + Math.cos(angle) * 1.462]
    a.facet(k % 2 ? cream : color, [rim(t), rim(t + pi / 6), [x, 2.374, z]], true)
  }
  a.box(color, [x, .023, z], [2.41, .036, 1.158], [0, .274, 0])
}

export function coast(a: Maker) {
  a.box('#198eba', [73, -.127, 0], [76, .225, 186])
  // A red and white beacon, high balcony, lantern room and signal mast.
  a.group([35.92, 0, -29.5], -pi / 2, () => {
    a.box(cream, [0, 1.027, 0], [4.47, 2.054, 3.754])
    a.box(coral, [0, 2.141, 0], [4.765, .2, 3.961])
    for (let j = 0; j < 7; j++) {
      const r = 1.679 - j * .108
      a.tube(j % 2 ? cream : '#d43628', [0, j * 1.673 + 3.017, 0], r, 1.679, (r - .108) / r, 10)
      a.box(ink, [0, j * 1.673 + 3.017, r - .109], [.317, .684, .206])
    }
    a.tube(cream, [0, 13.962, 0], 1.531, .287, 1.06, 16)
    for (let i = 0; i < 16; i++) {
      const t = pi * i / 8
      a.box(ink, [1.464 * Math.sin(t), 14.42, 1.464 * Math.cos(t)], [.046, .695, .046])
      a.box(ink, [1.464 * Math.sin(t), 14.79, 1.464 * Math.cos(t)], [.595, .051, .051], [0, t, 0])
    }
    a.tube(ink, [0, 14.692, 0], .833, 1.061, 1, 12)
    a.tube('#ffdf53', [0, 15.547, 0], .817, .82, 1, 12)
    a.tube(coral, [0, 16.249, 0], 1.153, .753, .14, 12)
    a.tube(ink, [0, 17.27, 0], .049, 1.433)
  }, [1, .738, 1])
  for (const [i, z] of [-28, -16.4, -5.6, 6.3, 13.2, 26.5].entries())
    parasol(a, 35.197, z, [coral, gold, teal][i % 3])
  for (let j = 0; j < 7; j++) {
    a.group([38.531 + j % 2 * 4.4, 4.248 + j % 3 * 1.379, -15.1 + j * 5.217], -pi / 2, () => {
      const c = [gold, '#e43559', '#14b78b'][j % 3]
      a.facet(c, [[0, 0, .027], [.637, .979, 0], [0, 1.612, 0]], true)
      a.facet(cream, [[0, 0, .027], [0, 1.612, 0], [-.637, .979, 0]], true)
      for (let k = 0; k < 6; k++)
        a.box(k % 2 ? c : cream, [Math.sin(k * .85) * .12, -.103 - k * .173, 0], [.055, .223, .048],
          [0, 0, Math.cos(k * .85) * .596])
    })
  }
}

export function boats(a: Maker) {
  for (const [i, z] of [-28, -18, -4, 7, 16, 31].entries()) {
    const c = [coral, gold, '#207397'][i % 3]
    a.group([41.7 + (i * 7 % 5) * 2.874, 0, z], i % 2 ? .532 : -.277, () => {
      a.hull(1.76, 5.19)
      a.box(c, [0, .236, 0], [1.761, .643, 4.494])
      a.box(cream, [0, .61, 0], [1.81, .164, 4.633])
      a.box(ink, [0, .701, 0], [1.481, .049, 4.178])
      for (const s of sides) {
        a.box(c, [0, .572, s * 2.721], [1.746, .686, 1.45], [-s * .554, 0, 0])
        a.box(cream, [0, .949, s * 2.739], [1.828, .176, 1.567], [-s * .506, 0, 0])
        a.box(wood, [0, .76, s * 1.07], [1.748, .168, .419])
      }
      a.tube(wood, [0, 1.729, -1.49], .047, 2.073)
      a.facet(c, [[0, 2.766, -1.49], [0, 2.195, -1.49], [0, 2.381, -.403]], true)
    })
  }
}
