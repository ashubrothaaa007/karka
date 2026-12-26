import { arch, amber, brass, park, sides, teak } from './craft'
import { district } from './district'
import { pi } from '../townArt'

const sandstone = '#d69056', red = '#b44a32', pale = '#ffcb8d'

export default district({
  course: 'hi',
  native: ['दिल्ली चाय', 'ऑटो स्टैंड', 'चाँदनी चौक', 'बस स्टॉप', 'मेट्रो स्टेशन', 'चाट का कोना', 'इंडिया गेट', 'किताबों की दुकान'],
  shops: [['PARATHA HOUSE', 'पराठा घर'], ['OLD DELHI SPICES', 'पुरानी दिल्ली के मसाले'], ['KULFI', 'कुल्फ़ी'], ['CHEMIST', 'दवा की दुकान'], ['FLOWERS', 'फूलों की दुकान']],
  drink: 'चाय', food: ['CHAAT', 'चाट'],
  sky: ['#51a7ec', '#ffdfbf'], walls: ['#f5be79', '#ec7c53', '#f39c69', '#d6dca1', '#ffdba4'],
  trim: '#833526', canopy: '#eb5126', blossom: '#ffbd25',
  teaRoof(a) {
    // Red sandstone parapet, brass lanterns and scalloped chhatris.
    a.box(sandstone, [0, 4.194, 0], [8.32, .506, 7.326])
    for (const s of sides) {
      for (let i = -7; i <= 7; i++) {
        a.box(red, [i * .556, 4.514, 3.47 * s], [.429, .358, .31])
        a.tube(pale, [i * .556, 4.744, 3.47 * s], .284, .237, 0, 4)
      }
      for (const x of [-3.58, 3.58]) {
        const z = 2.936 * s
        for (const u of sides) for (const v of sides)
          a.tube(teak, [x + .419 * u, 4.978, z + .418 * v], .082, 1.11)
        a.box(pale, [x, 5.494, z], [1.416, .168, 1.416])
        a.tube(red, [x, 5.739, z], .68, .396, .754)
        a.tube(red, [x, 6.016, z], .52, .223, .187)
        a.tube(amber, [x, 6.254, z], .095, .42, 0)
      }
      for (let k = 0; k < 5; k++) {
        const x = s * (3.07 - .177 * k)
        a.gem(k % 2 ? amber : '#e77423', [x, 2.599 - .047 * k, 3.742], [.143, .138, .13])
      }
    }
  },
  landmark(a) {
    park(a, '#d7ac84')
    a.group([46.5, 0, -12], -pi / 2, () => {
      for (let i = 0; i < 3; i++) a.box(i % 2 ? red : pale, [0, .119 + i * .235, 0], [17.5 - i, .243, 8.4 - i])
      for (const s of sides) {
        const x = s * 4.367
        a.box(sandstone, [x, 4.943, 0], [3.613, 8.495, 4.956])
        a.box(red, [x, 1.519, 0], [4.162, 1.681, 5.421])
        for (let j = 0; j < 5; j++) a.box('#d57c4d', [x, 2.62 + j * .883, 0], [3.655, .043, 4.995])
        for (const y of [2.345, 6.881, 7.215, 9.034, 9.602]) {
          a.box(pale, [x, y, 0], [3.909, .18, 5.208])
        }
        for (const u of sides) a.box('#ebac73', [x + u * 1.443, 4.739, 2.5], [.328, 4.374, .141])
        a.tube(brass, [x, 10.223, 2.58], .582, .184, 1, 16, [pi / 2, 0, 0])
      }
      arch(a, '#e5a466', [0, 6.587, 0], 2.68, 3.387, 2.159, 4.963)
      arch(a, pale, [0, 6.587, 2.504], 2.608, 2.916, .258, .126)
      a.box(sandstone, [0, 10.129, 0], [12.293, 2.091, 5.012])
      a.box(pale, [0, 11.174, 0], [12.891, .335, 5.345])
      a.box(red, [0, 11.569, 0], [13.136, .446, 5.546])
      a.box(sandstone, [0, 12.345, 0], [11.911, 1.253, 4.902])
      a.box(pale, [0, 13.038, 0], [12.048, .188, 5.052])
      a.tube(red, [0, 13.238, 0], 1.851, .233, 1.118, 20)
      a.tube(amber, [0, 13.386, 0], 2.159, .146, 1.038, 20)
      for (const x of [-8, 8]) for (let j = 0; j < 4; j++)
        a.gem('#48a551', [x, 1.06, j * 2.724], [1.324, 1.44, 1.284])
    })
  },
})
