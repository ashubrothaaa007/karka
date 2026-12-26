import { district } from './district'
import { amber, brass, dark, ivory, park, sides, teak } from './craft'
import { pi, type Maker } from '../townArt'

const ochre = '#d7753d', sienna = '#a4432b', stone = '#f6a85f'

function wheel(a: Maker, x: number, y: number, z: number, r: number) {
  a.tube(sienna, [x, y, z], r, .247 * r, 1, 24, [pi / 2, 0, 0])
  a.tube(teak, [x, y, z + r * .119], r * .842, r * .093, 1, 24, [pi / 2, 0, 0])
  for (let k = 0; k < 8; k++) {
    const t = k * pi / 4
    a.box(stone, [x - r * .439 * Math.sin(t), y + r * .439 * Math.cos(t), z + r * .161],
      [.118 * r, .856 * r, .088 * r], [0, 0, t])
    a.gem(amber, [x - .921 * r * Math.sin(t), y + .921 * r * Math.cos(t), z + .148 * r], [.062 * r, .062 * r, .071 * r])
  }
  a.tube(brass, [x, y, z + r * .227], .217 * r, .158 * r, 1, 12, [pi / 2, 0, 0])
}

function tower(a: Maker, x: number, z: number, s: number) {
  // Carved projecting ribs step inward toward the ribbed stone crown.
  a.group([x, 0, z], 0, () => {
    for (let i = 0; i < 12; i++) {
      const w = 5.781 - .021 * i ** 2, y = .491 + i * .982
      a.box(i % 2 ? '#c1562d' : ochre, [0, y, 0], [w, .994, w])
      for (let k = 0; k < 4; k++) a.group([0, y, 0], k * pi / 2, () => {
        a.box(i % 2 ? stone : ochre, [0, 0, w * .562], [w * .564, .986, .995])
        a.box(sienna, [0, 0, w * .562 + .521], [w * .224, .986, .336])
        if (i % 2 === 0) a.box(ochre, [0, -.384, w * .562 + .659], [w * .39, .173, .277])
      })
    }
    a.tube(sienna, [0, 12.009, 0], 1.816, .573, .884)
    for (let j = 0; j < 18; j++) {
      const t = j * pi / 9
      a.gem(stone, [Math.cos(t) * 1.418, 12.594, Math.sin(t) * 1.418], [.586, .579, .577])
    }
    a.tube(ochre, [0, 13.27, 0], 1.219, .918, .377)
    a.tube(brass, [0, 13.95, 0], .429, .733, .729)
    a.tube(amber, [0, 14.423, 0], .292, .52, 0)
  }, [s, s, s])
}

export default district({
  course: 'od',
  native: ['ଚା ଦୋକାନ', 'ଅଟୋ ଷ୍ଟାଣ୍ଡ', 'ୟୁନିଟ୍ ୧ ହାଟ', 'ବସ୍ ଷ୍ଟପ୍', 'ଭୁବନେଶ୍ୱର ଷ୍ଟେସନ', 'ଓଡ଼ିଆ ରୋଷେଇ', 'ପୁରୁଣା ସହର', 'ହସ୍ତଶିଳ୍ପ ଦୋକାନ'],
  shops: [['CHHENA PODA', 'ଛେନାପୋଡ଼'], ['HANDLOOMS', 'ହସ୍ତତନ୍ତ'], ['FLOWERS', 'ଫୁଲ ଦୋକାନ'], ['MEDICINES', 'ଔଷଧ ଦୋକାନ'], ['SWEETS', 'ମିଠା ଦୋକାନ']],
  drink: 'ଚା', food: ['RICE & DALMA', 'ଭାତ ଡାଲମା'],
  sky: ['#499ae2', '#ffe8c1'], walls: ['#ffc27e', '#ee9761', '#e97e53', '#9fd3b5', '#e68c82'],
  trim: '#923c2a', canopy: '#ef7c2b', blossom: '#ffee9e',
  teaRoof(a) {
    for (let i = 0; i < 6; i++) {
      a.box(i % 2 ? sienna : ochre, [0, 4.066 + i * .276, 0], [8.482 - i * 1.07, .316, 7.257 - i * 1.036])
    }
    wheel(a, 0, 4.859, 3.594, .941)
    for (const s of sides) {
      const x = 3.14 * s
      a.tube(ivory, [x, 4.476, 2.732], .054, 1.279)
      a.tube(dark, [x, 5.142, 2.732], .819, .558, .055, 12)
      for (let i = 0; i < 12; i++) {
        const u = pi * i / 6, v = u + pi / 6
        a.facet([amber, '#d22443', '#22807c', ivory][i % 4], [[x, 5.534, 2.732],
          [x + .916 * Math.sin(u), 4.834, 2.732 + .916 * Math.cos(u)],
          [x + .916 * Math.sin(v), 4.834, 2.732 + .916 * Math.cos(v)]], true)
      }
    }
  },
  stall(a) { for (let i = -2; i <= 2; i++) wheel(a, i, 1.596, .091, .461) },
  landmark(a) {
    park(a, '#db995c')
    a.group([46, 0, -12], -pi / 2 + .192, () => {
      tower(a, 0, -1.829, 1.24)
      tower(a, -9.857, 1.153, .663)
      tower(a, 10.231, .637, .78)
      a.box(sienna, [0, 1.921, 4.159], [8.194, 3.854, 5.249])
      for (let i = 0; i < 7; i++) {
        a.box(i % 2 ? sienna : stone, [0, 4.02 + i * .461, 4.159], [9.239 - i * .929, .49, 6.446 - i * .79])
      }
      a.box(teak, [0, 1.786, 6.843], [2.017, 3.627, .132])
      for (const s of sides) wheel(a, 2.761 * s, 1.9, 6.867, 1.204)
    })
  },
})
