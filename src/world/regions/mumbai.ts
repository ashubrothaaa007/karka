import { district } from './district'
import { amber, arch, dark, finial, ivory, sides, waterfront } from './craft'
import { pi, type Maker } from '../townArt'

const stone = '#c98948', basalt = '#a8683a', sandstone = '#edb964'

function gate(a: Maker) {
  a.box(basalt, [0, .174, 0], [18.779, .348, 7.713])
  for (const s of sides) {
    a.box(stone, [s * 4.918, 3.422, 0], [5.189, 6.302, 5.047])
    a.box(basalt, [s * 4.918, .714, 0], [5.437, .952, 5.366])
    for (let j = 0; j < 2; j++) {
      const x = s * (3.944 + 1.923 * j)
      a.box(dark, [x, 2.79, 2.562], [1.173, 3.636, .186])
      arch(a, sandstone, [x, 4.581, 2.671], .669, 1.308, .203, .228, true)
      a.box(basalt, [x, 4.817, 2.567], [1.104, .518, .143])
    }
    a.box(sandstone, [s * 4.918, 6.507, 0], [5.856, .38, 5.309])
    for (let k = 0; k < 8; k++) a.box(stone, [s * (2.68 + k * .661), 6.739, 2.421], [.462, .451, .536])
    for (const x of [3.158, 7.398]) for (const v of sides) {
      const h = x < 5 ? 9.837 : 7.074
      a.tube(basalt, [x * s, h / 2, 2.454 * v], .614, h, .756, 8)
      for (const y of [1.363, 6.384, h]) a.tube(sandstone, [x * s, y, 2.454 * v], .653, .257, 1.047)
      finial(a, x * s, h + .164, 2.454 * v, .474, stone)
    }
  }
  arch(a, stone, [0, 4.226, 0], 2.77, 3.91, 1.123, 5.262, true)
  arch(a, sandstone, [0, 4.226, 2.661], 2.362, 3.799, .211, .276, true)
  a.box(stone, [0, 8.83, 0], [6.179, 1.612, 5.157])
  a.box(sandstone, [0, 9.517, 0], [6.498, .213, 5.479])
  for (let k = -5; k <= 5; k++) {
    a.tube(basalt, [k * .484, 8.925, 2.604], .143, .104, 1, 8, [pi / 2, 0, 0])
    a.box(stone, [k * .484, 9.766, 2.409], [.277, .337, .382])
  }
}

export default district({
  course: 'mr',
  native: ['कटिंग चहा', 'टॅक्सी स्टँड', 'दादर बाजार', 'बस थांबा', 'चर्चगेट स्थानक', 'वडापावची गाडी', 'मरीन ड्राइव्ह', 'गेटवे ऑफ इंडिया'],
  shops: [['PAV BHAJI', 'पावभाजी'], ['FLOWERS', 'फुलांचे दुकान'], ['BOOKS', 'पुस्तकांचे दुकान'], ['PHARMACY', 'औषधांचे दुकान'], ['CLOTHES', 'कपड्यांचे दुकान']],
  drink: 'चहा', food: ['VADA PAV', 'वडापाव'],
  sky: ['#4593de', '#f6ded9'], walls: ['#ffd788', '#ffa07b', '#98c4d1', '#f3aba9', '#afded0'],
  trim: '#244b74', canopy: '#e74b34', blossom: '#ff7636',
  teaRoof(a) {
    // Streamlined cornices, portholes and a central stepped fin.
    for (let j = 0; j < 3; j++) {
      a.box(j === 1 ? '#4a99bd' : ivory, [0, 4.087 + .313 * j, 0], [8.747 - .18 * j, .327, 7.6 - .183 * j])
    }
    for (const s of sides) {
      a.tube('#223d5d', [s * 3.674, 4.455, 3.827], .427, .209, 1, 16, [pi / 2, 0, 0])
      a.tube(amber, [s * 3.674, 4.455, 3.956], .311, .048, 1, 16, [pi / 2, 0, 0])
    }
    for (let i = -2; i <= 2; i++) {
      const height = 1.387 - Math.abs(i) * .245
      a.box(i % 2 ? '#e77243' : '#d94d28', [i * .427, 4.731 + height / 2, 2.846], [.416, height, 1.613])
    }
  },
  landmark(a) {
    waterfront(a, true)
    // Stone promenade, interlocked sea defences and the monument plaza.
    a.box('#d5ad7f', [42.25, .081, 11.956], [16.12, .225, 21.737])
    a.group([43.79, .171, 11.948], -pi / 2 - .117, () => gate(a))
    for (let i = -31; i <= 30; i++) {
      if (i > 0 && i < 23) continue
      const z = i * 1.067
      a.group([35.158 + .24 * Math.cos(i * 2.91), .176, z], i * .921, () => {
        for (let j = 0; j < 3; j++) {
          const c = j === 1 ? '#8c9185' : '#9ba395'
          a.tube(c, [0, .21, 0], .349, 1.682, .615, 6, [j * 1.103, .322, -.637 + .393 * i])
        }
      })
    }
  },
  boats(a) {
    for (const [x, z] of [[41, -14], [51, -4], [57, 21]]) a.group([x, 0, z], .247, () => {
      a.hull(1.74, 5.13)
      a.box('#ef7742', [0, .192, 0], [1.74, .661, 5.123])
      a.box(ivory, [0, .603, 0], [1.82, .173, 5.359])
      a.box('#563623', [0, 3.431, 0], [.109, 5.636, .097])
      for (const s of sides) {
        a.facet(s > 0 ? '#ffca42' : ivory, [[0, 1.065, s * .14], [0, 5.79, s * .14], [0, 1.12, s * 2.312]], true)
      }
    })
  },
})
