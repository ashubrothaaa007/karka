import { busStop, hotel, market, shelter, station, tea, type Rect } from './layout'
import { Maker, pi } from './townArt'
import { auto, platform } from './streets'

export const course = 'ml'
export const labels = [
  ['BIJU’S TEA HOUSE', 'ബിജുവിന്റെ ചായക്കട', '#08594c', '#ffdf81'],
  ['KOCHI AUTO STAND', 'ഓട്ടോ സ്റ്റാൻഡ്', '#243c41', '#ffcb31'],
  ['BROADWAY MARKET', 'ബ്രോഡ്‌വേ മാർക്കറ്റ്', '#157b61', '#ffdf72'],
  ['JETTY BUS STOP', 'ജെട്ടി ബസ് സ്റ്റോപ്പ്', '#155f97', '#fff7b8'],
  ['ERNAKULAM STATION', 'എറണാകുളം സ്റ്റേഷൻ', '#fbc143', '#26373c'],
  ['HOTEL MALABAR', 'ഹോട്ടൽ മലബാർ', '#af3428', '#ffedae'],
  ['MARINE DRIVE', 'മറൈൻ ഡ്രൈവ്', '#0c657c', '#ffde6d'],
  ['LOTUS LANE', 'താമര വീഥി', '#813c61', '#ffd6a8'],
  ['COCHIN BAKERY', 'കൊച്ചിൻ ബേക്കറി', '#af4339', '#fff7c8'],
  ['SPICE TRADERS', 'സുഗന്ധവ്യഞ്ജനങ്ങൾ', '#71382c', '#ffdb62'],
  ['COIR & CRAFT', 'കയർ ഉൽപ്പന്നങ്ങൾ', '#064f69', '#fff7a1'],
  ['CITY PHARMACY', 'മെഡിക്കൽ സ്റ്റോർ', '#158773', '#fffddd'],
  ['KAVERI SILKS', 'കാവേരി സിൽക്സ്', '#883468', '#ffdeb3'],
  ['CHAI  ₹10', 'ചായ', '#183e39', '#fff4bc'],
  ['FORT KOCHI', 'ഫോർട്ട് കൊച്ചി', '#fcf7cd', '#462521'],
  ['VEG MEALS', 'ഊണ്', '#f8f2cc', '#12714c'],
]

export function coast(a: Maker) {
  a.box('#29b9c0', [74, -.13, 0], [85, .21, 175])
  for (let i = 0; i < 24; i++) {
    const angle = i * pi / 12
    const east = Math.cos(angle) > .42
    a.gem(i % 2 ? '#569c90' : '#458b81',
      [Math.cos(angle) * (east ? 99 : 77), -3, Math.sin(angle) * 81],
      [east ? 16 : 27, (east ? 7 : 15) + (east ? 5 : 12) * Math.sin(i * 4) ** 2, 23])
  }
  // A line of distant waterfront towers, islands and the silhouettes of the shore nets.
  for (let i = -10; i < 11; i++) {
    const x = 69 + 6 * Math.cos(i * 4.47)
    const z = i * 5.3
    a.gem(i % 2 ? '#278473' : '#368e73', [x, -.2, z], [6, 2.2 + Math.sin(i), 6.4])
    if (i % 4 === 2 || i % 5 === -2) {
      const height = 5 + (i * i % 8)
      a.box('#eae6cf', [x + 4, height / 2, z], [5, height, 5])
      for (let j = 0; j < 4; j++) a.box('#528291', [x + 1.42, height - 1 - j * 1.41, z], [.29, .57, 4.6])
    }
  }
  for (const z of [-6, 9, 27]) {
    a.group([35.6, 0, z], 0, () => {
      a.box('#845335', [0, .62, 0], [3.6, .27, 3.6])
      for (let i = -5; i <= 5; i++) {
        a.box(i % 2 ? '#955938' : '#ac7141', [i * .32, .779, 0], [.303, .056, 3.57])
      }
      for (const s of [-1, 1]) {
        a.box('#513831', [1.46, .42, s * 1.55], [.24, 1.6, .24])
        a.box('#5a4134', [1.42, 2.94, s * .68], [.14, 5.29, .17], [s * .28, 0, .07])
        a.box('#76432a', [2.64, 2.12, s * 1.14], [5.83, .114, .14], [0, -s * .33, -.44])
        for (const h of [.99, 1.075, 1.16]) a.box('#d8b47c', [1.46, h, s * 1.55], [.302, .064, .302])
      }
      a.box('#583e36', [1.61, 2.21, 0], [.19, .19, 4.31])
      a.box('#56372b', [3.35, 3.11, 0], [6.52, .056, .055], [0, 0, -.83])
      for (let k = -5; k <= 5; k++) {
        a.box('#486e6d', [4.07, .56 + k * k * .016, k * .358], [2.3, .028, .032], [0, 0, -.08])
        a.box('#486e6d', [4.07 + k * .223, .68 - k * .017, 0], [.027, .029, 3.74])
      }
    })
  }
}

export function boats(a: Maker) {
  for (let j = 0; j < 4; j++) {
    a.group([42 + j % 2 * 7, 0, j * 17 - 22], j % 2 ? .24 : -.39, () => {
      a.hull(2.02, 6.75)
      a.box('#784332', [0, .22, 0], [2.02, .82, 5.92])
      a.box('#ffecb6', [0, .68, 0], [2.16, .19, 6.19])
      for (let i = -3; i <= 3; i++) a.box(i % 2 ? '#b2683d' : '#c3864e', [0, .786, i * .84], [1.897, .065, .819])
      a.box('#903b26', [0, 3.1, 0], [.13, 5.2, .13])
      for (const s of [-1, 1]) {
        a.box('#824127', [0, .32, s * 3.17], [2.02, .71, 1.1], [-s * .59, 0, 0])
        a.box('#ffecb6', [0, .78, s * 3.36], [2.17, .17, .72], [-s * .31, 0, 0])
        a.box('#f27e32', [s * 1.028, .4, 0], [.06, .126, 5.93])
        a.box('#5c3428', [s * 1.043, .823, 0], [.096, .12, 6.16])
        a.box('#f4d1a0', [0, 3.209, s * 1.569], [.046, 5.684, .046], [-s * .59, 0, 0])
        for (let k = -2; k <= 2; k++) a.tube('#393637', [s * 1.09, .52, k * 1.26], .174, .16, 1, 8, [0, 0, pi / 2])
      }
      a.box('#612e23', [0, 1.23, 0], [.079, .077, 5.77])
      a.facet('#ee5b2c', [[0, 5.65, 0], [0, 5.34, -.94], [0, 5.2, 0]], true)
      a.facet(j % 2 ? '#ffde83' : '#fff6d9', [[0, 1.28, 2.82], [0, 5.65, 0], [0, 1.28, 0]], true)
      a.facet(j % 2 ? '#f67235' : '#15968c', [[0, 1.25, -2.83], [0, 5.1, 0], [0, 1.25, 0]], true)
    })
  }
}

const cream = '#fff1bf'
const wood = '#9c5130'
const teak = '#60302a'
const sea = '#137665'
const emerald = '#075248'
const red = '#e74830'
const glass = '#26424d'
const bronze = '#dd8831'
const roofColors = ['#c74425', '#e05625', '#e46330', '#c53e21', '#ed5927']
const walls = ['#ffce69', '#ffaa7e', '#87d5c0', '#ffe2a1', '#b8cfe2']
const trim = ['#417d72', '#8d4351', '#126769', '#486693', '#813d51']

function roof(a: Maker, width: number, depth: number, y: number, ornate = false) {
  const angle = ornate ? .46 : .39
  const length = depth / (2 * Math.cos(angle))
  const rise = Math.sin(angle) * length
  const tiles = Math.ceil(width / (ornate ? .227 : .35))
  for (const s of [-1, 1]) {
    a.box(teak, [0, y + rise / 2, s * depth / 4], [width, .21, length], [s * angle, 0, 0])
    a.box('#b73625', [0, y + rise / 2 + .12, s * depth / 4], [width, .1, length], [s * angle, 0, 0])
    for (let i = 0; i < tiles; i++) {
      const x = (i - tiles / 2 + .5) * width / tiles
      a.box(roofColors[(i * 3) % 5], [x, y + rise / 2 + .17, s * depth / 4],
        [width / tiles * .64, .12, length + .12], [s * angle, 0, 0])
    }
    if (ornate) {
      for (let i = 1; i < 7; i++) {
        a.box('#ad381b', [0, y + rise * i / 7 + .22, s * (1 - i / 7) * depth / 2],
          [width, .039, .045], [s * angle, 0, 0])
      }
    }
    a.facet(wood, [[s * (width / 2 - .55), y - .1, -depth / 2],
      [s * (width / 2 - .55), y - .1, depth / 2], [s * (width / 2 - .55), y + rise, 0]], true)
  }
  a.tube('#f4652f', [0, y + rise + .19, 0], .175, width + .3, 1, 8, [0, 0, pi / 2])
}

function awning(a: Maker, w: number, y: number, z: number, color: string, scallops = false) {
  const count = Math.ceil(w * 2.25) | 1
  const step = w / count
  for (let i = 0; i < count; i++) {
    const x = (i + .5) * step - w / 2
    const c = i % 2 ? cream : color
    a.box(c, [x, y + .18, z - .65], [step + .001, .088, 1.45], [.3, 0, 0])
    a.box(c, [x, y - .097, z], [step + .001, .24, .103])
    if (scallops) a.tube(c, [x, y - .16, z], step / 2, .09, 1, 10, [pi / 2, 0, 0])
  }
}

function plaque(a: Maker, label: number, w: number, y: number, z: number, h = 1.12) {
  a.box(teak, [0, y, z], [w + .19, h + .16, .16])
  a.box(cream, [0, y, z + .08], [w + .1, h + .08, .089])
  a.sign(label, 0, y, z + .132, w, h)
}

function windows(a: Maker, width: number, y: number, accent: string) {
  const count = Math.max(2, Math.round(width / 2.45))
  for (let i = 0; i < count; i++) {
    const x = width * ((i + .5) / count - .5)
    a.box(accent, [x, y, .06], [1.47, 1.89, .14])
    a.box(glass, [x, y, .14], [1.28, 1.67, .055])
    a.box('#447288', [x, y + .26, .175], [1.24, .99, .026])
    a.box(accent, [x, y, .21], [.07, 1.72, .07])
    a.box(accent, [x, y + .33, .21], [1.33, .08, .07])
    a.box(cream, [x, y - .99, .11], [1.71, .13, .45])
    a.box(cream, [x, y + 1.05, .19], [1.82, .16, .71], [.12, 0, 0])
  }
}

export function building(a: Maker, rect: Rect, yaw: number, tint: number, sign?: number) {
  const { x, z, w, h, d } = rect
  const accent = trim[tint]
  a.group([x, 0, z], yaw, () => {
    const floors = Math.round(h / 3.35)
    a.box(walls[tint], [0, h / 2, 0], [w, h, d])
    a.box(accent, [0, .43, 0], [w + .07, .86, d + .07])
    for (let i = 0; i < floors; i++) {
      const floor = h * i / floors
      const floorTop = h * (i + 1) / floors
      const y = (floorTop + floor) / 2
      a.box(cream, [0, floorTop - .215, 0], [w + .21, .2, d + .21])
      a.box(accent, [0, floorTop - .065, 0], [w + .31, .115, d + .31])
      for (const s of [-1, 1]) {
        a.group([s * w / 2, 0, 0], s * pi / 2, () => windows(a, d, y, accent))
        a.box(cream, [s * (w / 2 - .11), y, d / 2 - .08], [.28, floorTop - floor - .5, .24])
      }
      a.group([0, 0, -d / 2], pi, () => windows(a, w, y, accent))
      a.group([0, 0, d / 2], 0, () => {
        if (i === 0 && sign !== undefined) {
          a.box(teak, [0, 1.4, .06], [w - .9, 2.72, .14])
          a.box(glass, [0, 1.2, .14], [w - 1.2, 2.4, .08])
          for (let j = -2; j <= 2; j++) {
            a.box(wood, [j * .87, 1.17, .21], [.09, 2.35, .15])
          }
          awning(a, w - .11, 2.47, 1.3, sign === 5 ? sea : red)
          plaque(a, sign, w - .78, 3.44, .59, 1.02)
          for (const s of [-1, 1]) a.box(accent, [s * (w / 2 - .6), .47, .24], [.54, .94, .4])
          if (sign === 5) {
            a.sign(15, -1.45, 1.7, .31, 1.93, .68)
            a.box(wood, [1.46, .72, .28], [1.8, .86, .37])
            a.box('#f2b46f', [1.46, 1.18, .3], [1.99, .11, .53])
            for (let j = 0; j < 3; j++) {
              const x = .88 + .57 * j
              a.tube('#b4ccbf', [x, 1.4, .31], .216, .35, 1.1, 10)
              a.tube('#eff7e4', [x, 1.6, .31], .26, .09, .55, 10)
              a.tube(teak, [x, 1.66, .31], .07, .06)
            }
          } else if (sign === 8) {
            for (const s of [-1, 1]) {
              for (const y of [.82, 1.32]) {
                a.box(wood, [s * 1.54, y, .29], [1.91, .084, .29])
                for (let j = 0; j < 4; j++) {
                  a.gem(j % 2 ? '#ed973c' : '#ffbd63', [s * (.9 + j * .43), y + .19, .31], [.216, .17, .137])
                }
              }
            }
          }
        } else {
          windows(a, w, y, accent)
          if (i === 0) {
            a.box(cream, [0, 1.23, .16], [1.44, 2.46, .37])
            a.box(accent, [0, 1.15, .35], [1.16, 2.3, .09])
            a.gem(bronze, [.39, 1, .43], [.082, .082, .08])
            a.box(wood, [0, 2.52, .39], [1.91, .16, .94], [.22, 0, 0])
          } else if (i === floors - 1) {
            a.box(cream, [0, floor + .33, .57], [w - .6, .22, 1.18])
            for (let j = -7; j <= 7; j++) a.box(accent, [j * (w - .83) / 14, floor + .85, 1.11], [.064, .92, .08])
            a.box(accent, [0, floor + 1.29, 1.11], [w - .59, .12, .14])
            for (const s of [-1, 1]) {
              a.box(accent, [s * (w / 2 - .4), floor + 1.29, .57], [.09, .13, 1.14])
              a.box(wood, [s * 1.46, floor + .6, .7], [1.18, .33, .46])
              for (let j = -2; j <= 2; j++) {
                a.gem(j % 2 ? '#52a538' : '#2c8950', [s * 1.46 + j * .24, floor + .92, .74], [.3, .24, .27])
                a.gem(j % 2 ? '#ff6283' : '#ff9b26', [s * 1.46 + j * .24, floor + 1.11, .88], [.13, .14, .16])
              }
            }
          }
        }
      })
    }
    if (sign === undefined || sign === 5 || sign === 10) roof(a, w + 1.03, d + .88, h)
    else {
      a.box(cream, [0, h + .12, 0], [w + .56, .22, d + .54])
      a.box(walls[tint], [0, h + .45, 0], [w, .52, d])
      a.box(cream, [0, h + .74, 0], [w + .18, .11, d + .16])
      a.box(accent, [-1.4, h + 1, -.8], [2.1, 1.3, 2.3])
      a.tube('#314248', [-1.4, h + 2.3, -.8], .76, 1.4)
      a.tube('#465664', [-1.4, h + 3, -.8], .8, .19, .82)
    }
  })
}

function chai(a: Maker) {
  a.group([tea.x, 0, tea.z], 0, () => {
    a.box('#ffcd61', [0, 1.98, -.7], [8.2, 3.96, 5.7])
    a.box(emerald, [0, .52, -.7], [8.3, 1.04, 5.81])
    a.box('#d29a68', [0, .1, 0], [8.55, .2, 7.23])
    a.box('#fff4c4', [0, .21, 0], [8.59, .11, 7.28])
    for (const s of [-1, 1]) {
      a.group([s * 4.1, 0, -.7], s * pi / 2, () => windows(a, 5.7, 1.96, emerald))
      a.box(teak, [s * 3.95, 1.97, 3.28], [.25, 3.6, .25])
      for (const y of [.39, .67, 2.4, 2.52]) a.box(bronze, [s * 3.95, y, 3.28], [.33, .08, .33])
      a.box(wood, [s * 3.57, 2.38, 3.28], [.16, 1.14, .14], [0, 0, s * .8])
    }
    a.group([0, 0, -3.55], pi, () => windows(a, 8, 1.95, emerald))
    a.box(wood, [0, 1.97, 2.17], [6.9, 2.12, .18])
    a.box('#412524', [0, 1.95, 2.29], [6.55, 1.97, .11])
    a.box('#213f40', [0, 1.89, 2.39], [5.79, 1.54, .125])
    a.box(sea, [0, .73, 3.05], [6.66, .93, .88])
    for (let i = -11; i <= 11; i++) a.box(i % 2 ? '#16897b' : sea, [i * .279, .7, 3.52], [.233, .82, .059])
    a.box(teak, [0, 1.16, 3.07], [6.98, .19, 1.18])
    a.bevel('#f0b470', [0, 1.27, 3.1], [7.07, .078, 1.17])
    a.box(bronze, [0, .34, 3.56], [6.83, .115, .078])
    a.box(wood, [0, 1.92, 2.55], [6.48, .082, .45])
    // Tins, a brass samovar, a row of filled tea glasses and hanging plantains.
    for (let i = -6; i <= 6; i++) {
      a.tube([bronze, red, sea, '#a44034'][(i + 6) % 4], [i * .44, 2.17, 2.54], .16, .45)
      a.tube(cream, [i * .44, 2.39, 2.54], .17, .074)
      a.box(cream, [i * .44, 2.16, 2.702], [.171, .124, .022])
    }
    for (let i = 0; i < 4; i++) {
      a.tube(i % 2 ? '#ea9738' : '#ac5228', [-2.91 + i * .47, 1.57, 3.38], .19, .55)
      a.tube(cream, [-2.91 + i * .47, 1.83, 3.38], .205, .077)
      a.tube('#c1dbd3', [.94 + i * .25, 1.47, 3.37], .085, .32, 1.22)
      a.tube(cream, [.94 + i * .25, 1.613, 3.37], .112, .023)
      a.tube('#c4763c', [.94 + i * .25, 1.636, 3.37], .096, .014)
      for (let j = 0; j < 3; j++) {
        a.gem(i % 2 ? '#ffce18' : '#ffe343', [-3.34 + j * .11, 2.47 - i * .14, 2.92],
          [.115, .148, .172], [.6, j, .4])
      }
    }
    a.tube(teak, [2.54, 1.4, 3.27], .36, .19)
    a.tube('#d68830', [2.54, 1.82, 3.27], .36, .72, .9, 12)
    for (const y of [1.51, 1.59, 2, 2.15]) a.tube('#ffc65f', [2.54, y, 3.27], .37, .049)
    a.tube(bronze, [2.54, 2.23, 3.27], .37, .14, .4)
    a.tube(teak, [2.54, 2.35, 3.27], .07, .09)
    a.tube('#edb546', [2.54, 1.73, 3.68], .057, .34, 1, 8, [pi / 2, 0, 0])
    a.tube('#edb546', [2.54, 1.69, 3.86], .061, .18)
    awning(a, 8.62, 2.7, 3.92, red, true)
    a.group([0, 0, -.32], 0, () => roof(a, 9.4, 7.68, 3.83, true))
    plaque(a, 0, 6.32, 3.58, 3.8, 1.27)
    for (const s of [-1, 1]) {
      a.tube('#ffdd70', [s * 3.65, 3.56, 3.56], .21, .38, .94, 10)
      a.tube(teak, [s * 3.65, 3.8, 3.56], .29, .16, .54, 10)
    }
    // Three-dimensional kettle emblem above the fascia.
    a.tube(emerald, [0, 4.72, 3.05], .93, .25, 1, 24, [pi / 2, 0, 0])
    a.tube('#ffbb38', [0, 4.72, 3.2], .84, .14, 1, 24, [pi / 2, 0, 0])
    a.tube(cream, [0, 4.59, 3.25], .29, .47, 1.45, 12)
    a.tube(wood, [0, 4.83, 3.25], .34, .025)
    a.tube(cream, [0, 4.36, 3.25], .52, .05, 1.12, 12)
    a.tube(cream, [.38, 4.61, 3.4], .164, .1, 1, 10, [pi / 2, 0, 0])
    a.tube('#ffb731', [.38, 4.61, 3.46], .087, .015, 1, 10, [pi / 2, 0, 0])
  })
}

export function landmarks(a: Maker) {
  chai(a)
  building(a, hotel, pi, 0, 5)
  a.group([shelter.x, 0, shelter.z], 0, () => {
    for (const x of [-3, 0, 3]) {
      a.box(emerald, [x, 1.6, -2], [.19, 3.2, .21])
      a.box(emerald, [x, 1.6, 2], [.19, 3.2, .21])
    }
    a.box('#ffd024', [0, 3.1, 0], [7, .27, 5.12])
    a.box(emerald, [0, 3.3, 0], [7.05, .13, 5.16])
    a.box('#bfcaa5', [0, 1.5, -2], [6, 3, .18])
    plaque(a, 1, 5.32, 3.56, 2.54)
    for (const x of [-1.57, 1.51]) a.group([x, 0, .66], -.23, () => auto(a, '#ffbb12'))
  })
  a.group([busStop.x, 0, busStop.z], -pi / 2, () => {
    for (const x of [-2.48, 2.48]) a.box('#19496a', [x, 1.32, -.52], [.16, 2.64, .16])
    a.box('#2c89ac', [0, 2.69, 0], [5.55, .18, 2.15], [.1, 0, 0])
    a.box('#ece3cc', [0, 1.26, -.55], [4.94, 2.44, .14])
    a.box('#235973', [0, .42, 0], [4.61, .19, .6])
    for (const x of [-2, 2]) a.box('#19496a', [x, .2, 0], [.13, .4, .45])
    plaque(a, 3, 4.7, 2.93, 1.01, .96)
    a.sign(14, 0, 1.58, -.47, 3.8, .8)
  })
  a.group([market.x, 0, market.z], pi, () => {
    a.box('#ffc85f', [0, 1.67, -.94], [10.64, 3.34, 4.5])
    a.box(teak, [0, 1.5, 1.34], [10.34, 2.9, .09])
    for (const x of [-5.26, -1.76, 1.76, 5.26]) a.box(wood, [x, 1.73, 2.97], [.17, 3.46, .17])
    roof(a, 11.79, 7.39, 3.24)
    awning(a, 11, 2.54, 3.65, sea, true)
    plaque(a, 2, 6.19, 3.32, 3.94, 1.15)
    for (let i = -4; i <= 4; i++) {
      const x = i * 1.1
      a.box(i % 2 ? wood : bronze, [x, .52, 2.51], [1.05, .91, 1.36])
      a.box(teak, [x, 1, 2.51], [1.09, .21, 1.39], [.21, 0, 0])
      for (let j = 0; j < 10; j++) {
        a.gem(['#e03d25', '#ffd420', '#91bf25', '#f78523', '#298637'][(i + 4) % 5],
          [x + Math.sin(j * 3.73) * .39, 1.22 + j * .015, 3 - j * .11], [.19, .185, .2])
      }
      a.tube(bronze, [x, 2.44, 2.03], .17, .6, .5)
    }
  })
  a.group([station.x, 0, station.z], pi, () => {
    platform(a, emerald)
    a.box('#e8b87f', [0, 2.41, -.4], [17.89, 4.82, 4.62])
    roof(a, 18.81, 5.82, 4.67)
    a.box('#f6d89f', [0, 3.18, .27], [5.2, 6.36, 4.58])
    a.box(cream, [0, 6.22, .27], [5.68, .39, 4.98])
    for (let i = -3; i <= 3; i++) {
      const z = Math.abs(i) <= 1 ? 2.62 : 1.96
      a.box(cream, [i * 2.52, 1.72, z], [2.28, 3.44, .22])
      a.box(glass, [i * 2.52, 1.59, z + .14], [1.85, 3.18, .17])
      a.box('#5d8fa3', [i * 2.52, 2.68, z + .24], [1.61, .69, .04])
      a.box(teak, [i * 2.52, 1.57, z + .29], [.11, 3.14, .1])
    }
    plaque(a, 4, 7.82, 3.91, 2.98, 1.31)
    a.tube(teak, [0, 5.46, 2.67], .73, .13, 1, 20, [pi / 2, 0, 0])
    a.tube(cream, [0, 5.46, 2.76], .62, .08, 1, 20, [pi / 2, 0, 0])
    a.box(teak, [.18, 5.58, 2.83], [.49, .07, .04], [0, 0, .6])
    a.box(teak, [-.09, 5.61, 2.83], [.076, .42, .04], [0, 0, .56])
  })
  for (const [x, z, index, yaw] of [[33.78, -10.4, 6, -pi / 2], [26.84, 8.83, 7, pi]]) {
    a.group([x, 0, z], yaw, () => {
      a.tube(emerald, [0, 1.32, 0], .082, 2.64)
      plaque(a, index, 3.25, 2.32, .1, .79)
    })
  }
}
