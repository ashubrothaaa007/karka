import { district } from './district'
import { amber, arch, clock, dark, glass, ivory, park, sides, teak } from './craft'
import { pi } from '../townArt'

const steel = '#cededd', copper = '#db8544', brick = '#c14331'

export default district({
  course: 'kn',
  native: ['ಫಿಲ್ಟರ್ ಕಾಫಿ', 'ಆಟೋ ನಿಲ್ದಾಣ', 'ಕೆ. ಆರ್. ಮಾರುಕಟ್ಟೆ', 'ಬಸ್ ನಿಲ್ದಾಣ', 'ಮೆಟ್ರೋ ನಿಲ್ದಾಣ', 'ದರ್ಶಿನಿ', 'ಕಬ್ಬನ್ ಉದ್ಯಾನ', 'ಪುಸ್ತಕದ ಅಂಗಡಿ'],
  shops: [['BAKERY', 'ಬೇಕರಿ'], ['JASMINE FLOWERS', 'ಮಲ್ಲಿಗೆ ಹೂವು'], ['SILKS', 'ರೇಷ್ಮೆ ಸೀರೆಗಳು'], ['MEDICINES', 'ಔಷಧಿ ಅಂಗಡಿ'], ['FRUIT JUICE', 'ಹಣ್ಣಿನ ರಸ']],
  drink: 'ಕಾಫಿ', food: ['DOSA', 'ದೋಸೆ'],
  sky: ['#489ee3', '#d0f0e8'], walls: ['#ffcb74', '#a4ccaa', '#f18d75', '#d5cae7', '#a6d2db'],
  trim: '#1c5a49', canopy: '#e07635', blossom: '#eb8bb0',
  teaRoof(a) {
    // Pergola with flowering vines and a tumbler nested in its dabara.
    for (const s of sides) {
      a.box(teak, [s * 3.61, 4.315, 0], [.279, .646, 7.61])
      for (let i = 0; i < 8; i++) {
        a.gem('#46813a', [s * (3.942 - i * .374), 4.315 + .093 * Math.sin(i), 3.395], [.446, .395, .415])
        a.gem(i % 2 ? '#ec7191' : '#f58943', [s * (3.942 - i * .374), 4.425, 3.639], [.25, .26, .21])
      }
    }
    for (let j = -4; j <= 4; j++) a.box(teak, [0, 4.643, .829 * j], [8.654, .172, .357])
    a.tube(copper, [0, 4.97, 2.775], .986, .386, 1.151, 16)
    a.tube(amber, [0, 5.151, 2.775], 1.171, .099, 1, 16)
    a.tube(steel, [0, 5.635, 2.775], .511, 1.033, 1.235, 16)
    for (const y of [5.713, 5.812, 6.168]) a.tube('#8badaf', [0, y, 2.775], .653, .046, 1, 16)
    a.tube('#ae6039', [0, 6.226, 2.775], .567, .091, 1, 16)
  },
  landmark(a) {
    park(a, '#c09259')
    // Red public library beyond the lawns.
    a.group([50, 0, -12], -pi / 2, () => {
      a.box(brick, [0, 3.636, 0], [23.276, 7.374, 5.986])
      for (const y of [.592, 3.7, 7.331]) a.box(ivory, [0, y, 0], [23.662, .296, 6.37])
      for (let j = -5; j <= 5; j++) for (let i = 0; i < 2; i++) {
        const x = j * 2.078, y = 1.84 + 3.432 * i
        a.box(glass, [x, y, 3.037], [1.104, 1.948, .14])
        a.box(ivory, [x, y, 3.17], [.082, 1.959, .074])
        arch(a, ivory, [x, y + .916, 3.092], .647, .541, .14, .183)
      }
      a.box('#a22e27', [0, 4.12, 2.87], [5.747, 8.234, 3.85])
      for (let i = -2; i <= 2; i++) {
        a.tube(ivory, [1.133 * i, 3.508, 5.023], .177, 6.953)
        a.box(dark, [1.135 * i + .534, 1.769, 4.852], [.656, 3.193, .18])
      }
      a.box(ivory, [0, 7.008, 3.088], [6.281, .336, 4.762])
      a.facet(brick, [[-3.663, 7, 5.527], [3.663, 7, 5.527], [0, 9.694, 5.527]], true)
      clock(a, 0, 8.104, 5.559, .812)
      for (const s of sides) a.box(ivory, [s * 1.821, 8.323, 5.587], [4.706, .192, .283], [0, 0, -.631 * s])
    })
    // Cast-iron bandstand and shade trees in the park.
    a.group([42.17, 0, 6.178], 0, () => {
      a.tube('#b06337', [0, .244, 0], 3.755, .485)
      a.tube(ivory, [0, .563, 0], 3.836, .172)
      for (let i = 0; i < 8; i++) {
        const x = 3.31 * Math.sin(pi * i / 4), z = 3.31 * Math.cos(pi * i / 4)
        a.tube(dark, [x, 2.549, z], .117, 3.812)
        for (const y of [1.093, 3.894]) a.tube(amber, [x, y, z], .182, .158)
      }
      a.tube('#2e6056', [0, 5.45, 0], 4.325, 2.2, .072)
      a.tube(amber, [0, 6.782, 0], .116, .741, 0)
    })
    for (let k = 0; k < 16; k++) {
      const z = k * 3.8 - 25
      if (Math.abs(z + 12) < 6.2 || Math.abs(z - 6) < 6.3) continue
      a.tube(teak, [41.98, 2.528, z], .296, 5.055)
      a.gem(k % 2 ? '#64a43d' : '#42833e', [41.98, 5.287, z], [3.245, 3.056, 3.338])
      a.gem('#dd80ab', [40.662, 6.238, z], [2.234, 2.272, 2.745])
    }
  },
})
