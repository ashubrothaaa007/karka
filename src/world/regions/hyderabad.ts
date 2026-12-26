import { district } from './district'
import { amber, arch, dark, finial, glass, ivory, park, sides } from './craft'
import { pi } from '../townArt'

const stone = '#f1c281', teal = '#086672', stucco = '#fff1c5'

export default district({
  course: 'te',
  native: ['ఇరానీ కేఫ్', 'ఆటో స్టాండ్', 'లాడ్ బజార్', 'బస్ స్టాప్', 'నాంపల్లి స్టేషన్', 'బిర్యానీ హౌస్', 'చార్మినార్', 'ముత్యాల దుకాణం'],
  shops: [['OSMANIA BISCUITS', 'ఉస్మానియా బిస్కెట్లు'], ['BANGLES', 'గాజులు'], ['BAKERY', 'బేకరీ'], ['MEDICINES', 'మందులు'], ['SILKS', 'పట్టు చీరలు']],
  drink: 'చాయ్', food: ['BIRYANI', 'బిర్యానీ'],
  sky: ['#3b9fdf', '#ffedd0'], walls: ['#ffd690', '#de8c72', '#8ed6c4', '#fbdb89', '#ffbda1'],
  trim: teal, canopy: '#22a7aa', blossom: '#ff9261',
  teaRoof(a) {
    for (const s of sides) for (const k of sides) {
      a.tube(teal, [s * 3.626, 4.44, k * 2.973], .364, 1.134, 1, 10)
      a.tube(amber, [s * 3.626, 4.851, k * 2.973], .438, .148)
      finial(a, s * 3.626, 4.961, k * 2.973, .512, ivory)
    }
    for (let i = -2; i <= 2; i++) {
      a.box(teal, [i * 1.216, 4.387, 2.98], [1.16, .93, .224])
      a.box('#4ed1bd', [i * 1.216, 4.427, 3.129], [.407, .407, .125], [0, 0, pi / 4])
      arch(a, ivory, [i * 1.216, 4.575, 3.029], .592, .84, .193, .254, true)
    }
    // Oversized porcelain Irani tea cup and saucer.
    a.tube(ivory, [0, 4.181, .169], 1.454, .144, 1.113, 16)
    a.tube('#2994ac', [0, 4.778, .169], .734, 1.181, 1.56, 16)
    a.tube(ivory, [0, 5.368, .169], 1.152, .155, 1, 16)
    a.tube('#913e1e', [0, 5.452, .169], 1.087, .031, 1, 16)
    a.tube(ivory, [1.152, 4.862, .171], .425, .17, 1, 14, [pi / 2, 0, 0])
    a.tube(teal, [1.152, 4.862, .186], .246, .183, 1, 12, [pi / 2, 0, 0])
  },
  stall(a) {
    for (let j = -1; j <= 1; j++) {
      const x = j * 1.41
      a.gem(dark, [x, 1.575, -.018], [.682, .581, .284])
      for (let i = -6; i <= 6; i++)
        a.gem(ivory, [x + .422 * Math.sin(i * .253), 1.819 - .402 * Math.cos(i * .253), .19], [.072, .076, .08])
      a.gem(amber, [x, 1.319, .194], [.106, .122, .097])
    }
  },
  landmark(a) {
    park(a, '#f6cd92')
    // Four independent openings surround a hollow court. The slight turn
    // shows all four minarets against the sky from the vendor's position.
    a.group([46.97, 0, -12], -pi / 2 + .348, () => {
      a.box(stone, [0, .238, 0], [12.583, .476, 12.583])
      for (let j = 0; j < 4; j++) a.group([0, .476, 0], j * pi / 2, () => {
        for (const s of sides) {
          a.box(stone, [s * 4.018, 3.712, 4.488], [2.358, 7.424, 1.84])
          a.box(stucco, [s * 2.919, 1.865, 5.447], [.244, 3.763, .177])
        }
        arch(a, stone, [0, 3.64, 4.49], 3.296, 3.995, 1.278, 1.871, true)
        arch(a, stucco, [0, 3.64, 5.472], 2.886, 3.723, .235, .247, true)
        a.box(stone, [0, 8.418, 4.496], [10.261, 2.137, 1.811])
        for (let k = -3; k <= 3; k++) {
          const x = 1.163 * k
          a.box(glass, [x, 8.68, 5.438], [.762, .971, .114])
          arch(a, stucco, [x, 8.86, 5.471], .455, .502, .127, .142, true)
          a.box(stucco, [x, 9.935, 5.33], [.634, .392, .52])
        }
        for (const y of [7.826, 9.418, 9.751]) a.box(stucco, [0, y, 4.956], [10.69, .192, 1.436])
      })
      for (const x of [-4.979, 4.979]) for (const z of [-4.979, 4.979]) {
        a.tube(stone, [x, 6.995, z], 1.214, 13.926, .684, 12)
        for (const y of [1.222, 4.311, 7.594, 10.4, 13.749]) {
          a.tube(stucco, [x, y, z], 1.324, .311, 1.081, 12)
          a.tube('#d49958', [x, y - .287, z], .971, .317, 1.437, 12)
        }
        for (let i = 0; i < 8; i++) a.tube(ivory, [x + .773 * Math.sin(i * pi / 4), 14.517, z + .773 * Math.cos(i * pi / 4)], .097, 1.329)
        finial(a, x, 15.149, z, 1.157, stucco)
      }
    })
  },
})
