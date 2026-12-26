import { district } from './district'
import { amber, arch, brass, clock, dark, finial, ivory, park, sides, teak } from './craft'
import { pi, type Maker } from '../townArt'

const pink = '#d73766', saffron = '#ff9b27', red = '#b84a2d'

function phulkari(a: Maker, x: number, y: number, z: number, color: string) {
  a.box(color, [x, y, z], [.844, 1.193, .06])
  for (const s of sides) {
    a.box(amber, [x, y + .48 * s, z + .041], [.858, .081, .022])
    for (const v of sides) a.box(ivory, [x + .18 * s, y + .18 * v, z + .048], [.174, .174, .047], [0, 0, pi / 4])
  }
  a.box(amber, [x, y, z + .059], [.227, .227, .043], [0, 0, pi / 4])
}

export default district({
  course: 'pa',
  native: ['ਚਾਹ ਦੀ ਦੁਕਾਨ', 'ਆਟੋ ਸਟੈਂਡ', 'ਹਾਲ ਬਾਜ਼ਾਰ', 'ਬੱਸ ਅੱਡਾ', 'ਅੰਮ੍ਰਿਤਸਰ ਜੰਕਸ਼ਨ', 'ਪੰਜਾਬੀ ਢਾਬਾ', 'ਵਿਰਾਸਤੀ ਮਾਰਗ', 'ਫੁਲਕਾਰੀ ਦੀ ਦੁਕਾਨ'],
  shops: [['LASSI', 'ਲੱਸੀ'], ['PUNJABI JUTTI', 'ਪੰਜਾਬੀ ਜੁੱਤੀ'], ['KULCHA', 'ਕੁਲਚਾ'], ['MEDICINES', 'ਦਵਾਈਆਂ'], ['BANGLES', 'ਚੂੜੀਆਂ']],
  drink: 'ਚਾਹ', food: ['DAL & ROTI', 'ਦਾਲ ਰੋਟੀ'],
  sky: ['#418be2', '#ffe0b2'], walls: ['#ffd59b', '#dc845f', '#ffae77', '#e4a795', '#f0ce81'],
  trim: '#932449', canopy: '#f89129', blossom: '#ffa348',
  teaRoof(a) {
    a.box('#e8824a', [0, 4.363, -.2], [8.31, .824, 7.193])
    for (let i = -3; i <= 3; i++) {
      const x = 1.194 * i
      a.box(teak, [x, 4.867, 2.66], [.1, 1.172, .124])
      if (Math.abs(i) === 3) finial(a, x, 4.606, 2.693, .742, ivory)
      else phulkari(a, x, 5.047, 2.971, i % 2 ? pink : '#1b8578')
    }
    a.box(brass, [0, 5.727, 2.943], [6.122, .155, .194])
    finial(a, 0, 4.738, -.745, 1.214, '#ffd173')
    for (const s of sides) {
      for (let k = 0; k < 8; k++) {
        a.gem(k % 2 ? saffron : pink, [s * (3.384 + .123 * Math.sin(k)), 2.677 - .189 * k, 3.347],
          [.155, .142, .147])
      }
    }
  },
  stall(a) {
    for (let j = -2; j <= 2; j++) phulkari(a, j, 1.707, 0, [pink, '#276e76', '#c64126'][(j + 2) % 3])
  },
  landmark(a) {
    park(a, '#edb077')
    // Heritage Street, patterned shopfronts and a central clock pavilion.
    a.group([46.58, 0, -12], -pi / 2, () => {
      for (let i = -3; i <= 4; i++) {
        if (!i) continue
        const x = i * 7.483, h = 6.8 + (i % 2) * 1.05
        a.box(i % 2 ? red : '#e67444', [x, h / 2, 0], [7.421, h, 5.871])
        for (const y of [3.327, h]) a.box(ivory, [x, y, 0], [7.455, .247, 6.247])
        for (const j of [-1, 0, 1]) {
          const pos = x + 2.312 * j
          a.box(dark, [pos, 1.373, 2.99], [1.889, 2.747, .182])
          a.box(teak, [pos, 4.519, 2.99], [1.699, 1.785, .182])
          arch(a, ivory, [pos, 5.205, 3.109], .873, .879, .196, .286, true)
          a.box(j % 2 ? saffron : pink, [pos, 2.957, 3.768], [2.293, .193, 1.731], [.273, 0, 0])
        }
        finial(a, x, h + .094, 1.479, .824, ivory)
      }
      a.box('#f6b274', [0, 5.368, 0], [7.577, 10.736, 6.581])
      a.box(red, [0, 6.433, 2.135], [5.843, 12.81, 2.653])
      a.box(teak, [0, 2.17, 3.501], [4.146, 4.337, .29])
      arch(a, ivory, [0, 4.27, 3.645], 2.108, 2.626, .37, .517, true)
      for (const y of [7.18, 10.8, 12.72]) a.box(ivory, [0, y, .118], [7.994, .297, 7.511])
      for (const s of sides) {
        a.tube(ivory, [s * 3.186, 5.964, 3.456], .325, 11.917)
        finial(a, s * 3.186, 11.861, 3.456, .823, ivory)
      }
      clock(a, 0, 8.955, 3.55, 1.486)
      finial(a, 0, 12.889, -.341, 2.206, ivory)
    })
  },
})
