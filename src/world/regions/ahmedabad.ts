import { district } from './district'
import { amber, brass, ivory, teak, waterfront } from './craft'
import type { Maker } from '../townArt'

const magenta = '#ae284c', teal = '#11847b', yellow = '#ffbd25'

function kite(a: Maker, color: string, scale: number, angle: number) {
  a.group([0, 0, 0], angle, () => {
    a.facet(color, [[0, 1.034, 0], [-1, 0, 0], [0, -.863, 0], [1, 0, 0]], true)
    a.facet(amber, [[0, -.863, 0], [-.295, -1.167, 0], [.295, -1.167, 0]], true)
    a.box(ivory, [0, .056, .017], [.052, 1.934, .039])
    a.box(ivory, [0, 0, .017], [1.964, .052, .031])
  }, [scale, scale, scale])
}

export default district({
  course: 'gu',
  native: ['ચાની કીટલી', 'રિક્ષા સ્ટેન્ડ', 'માણેક ચોક', 'બસ સ્ટોપ', 'કાલુપુર સ્ટેશન', 'ગુજરાતી થાળી', 'સાબરમતી રિવરફ્રન્ટ', 'પતંગની દુકાન'],
  shops: [['FAFDA & JALEBI', 'ફાફડા જલેબી'], ['SPICES', 'મસાલા'], ['COTTON CLOTH', 'સુતરાઉ કાપડ'], ['MEDICINES', 'દવાની દુકાન'], ['HANDICRAFTS', 'હસ્તકલા']],
  drink: 'ચા', food: ['THALI', 'થાળી'],
  sky: ['#639bdf', '#ffd5ac'], walls: ['#fdb567', '#ff9771', '#82c4bc', '#facc7c', '#ffae97'],
  trim: '#833524', canopy: '#cf3063', blossom: '#ffcf47',
  teaRoof(a) {
    // A carved timber gallery over a traditional pol house.
    a.box('#e89a57', [0, 4.902, -.92], [7.37, 1.986, 5.04])
    a.box(teak, [0, 4.263, 2.194], [7.85, .282, 1.89])
    a.box(teak, [0, 6.138, .017], [8.64, .162, 7.3], [.087, 0, 0])
    for (let i = -3; i <= 3; i++) {
      a.box(i % 2 ? teal : magenta, [i * 1.013, 5.083, 1.783], [.824, 1.33, .38])
      a.box(teak, [i * 1.175, 5.111, 3.076], [.161, 1.732, .151])
      a.box(brass, [i * 1.175, 5.678, 3.076], [.243, .122, .198])
      if (Math.abs(i) % 2) a.group([i * 1.112, 5.2, 3.221], 0, () => kite(a, i < 0 ? teal : magenta, .398, .115))
    }
  },
  stall(a) {
    for (let i = -2; i <= 2; i++) {
      a.group([i * 1.024, 1.824, .044], 0, () => kite(a, [magenta, yellow, teal][(i + 2) % 3], .502, -.125))
      a.tube(i % 2 ? amber : magenta, [i, 1.264, .118], .162, .459, 1, 8, [0, 0, 1.571])
    }
  },
  landmark(a) {
    waterfront(a, false)
    // Faceted fabric panels over a river crossing. The span tapers into
    // the distance and its twin trusses sway outwards at the middle.
    a.group([35, 0, -15], .315, () => {
      for (let i = 0; i < 14; i++) {
        const x = i * 2.461
        const w = 2.167 + 2.629 * Math.sin(i * .237)
        const color = [teal, '#e03f56', '#ffa826', '#effbf5'][(i + 2) % 4]
        a.box(teak, [x, 1.859, 0], [2.468, .416, 2 * w])
        if (i % 4 === 0) a.box('#d7bc94', [x, .493, 0], [1.769, 2.545, w * 1.32])
        for (const s of [-1, 1]) {
          a.box(ivory, [x, 3.619, s * w], [.175, 3.669, .147], [.217 * s, 0, 0])
          a.box(ivory, [x, 5.875, s * w / 2], [.214, .191, w + .955], [.421 * s, 0, 0])
          a.box(color, [x, 5.762, s * w / 2], [2.405, .077, w + .748], [.425 * s, 0, 0])
          a.box(ivory, [x, 3.59, s * (w + .217)], [.154, 4.242, .157], [.214 * s, 0, (i % 2 ? .637 : -.637)])
        }
      }
    })
    for (let j = -5; j < 8; j++) {
      const x = 43 + 6 * Math.cos(j * 1.53), y = 9.7 + 4.28 * Math.sin(j * 4.718)
      a.group([x, y, j * 4.94], -1.487, () => {
        kite(a, [teal, ivory, magenta, yellow][(j + 5) % 4], 1.09, j * .25)
        a.box('#583a54', [0, -4.245, 0], [.024, 6.72, .024])
      })
    }
  },
})
