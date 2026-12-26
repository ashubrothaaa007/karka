import { district } from './district'
import { amber, arch, ferry, ivory, sides, teak, waterfront } from './craft'
import { pi } from '../townArt'

const steel = '#44566a', light = '#91a2b1'

export default district({
  course: 'bn',
  native: ['চায়ের দোকান', 'ট্যাক্সি স্ট্যান্ড', 'গড়িয়াহাট বাজার', 'বাস স্টপ', 'ট্রাম স্টপ', 'বাঙালি রান্নাঘর', 'হাওড়া ব্রিজ', 'মিষ্টির দোকান'],
  shops: [['SANDESH', 'সন্দেশ'], ['FLOWER MARKET', 'ফুলের বাজার'], ['BOOKS', 'বইয়ের দোকান'], ['MEDICINES', 'ওষুধের দোকান'], ['SAREES', 'শাড়ির দোকান']],
  drink: 'চা', food: ['RICE & FISH', 'মাছ ভাত'],
  sky: ['#54a0d4', '#ffe3bc'], walls: ['#ffcb59', '#e78565', '#b9cd87', '#fac69d', '#f09d92'],
  trim: '#1b5c4d', canopy: '#c44036', blossom: '#fd855b',
  teaRoof(a) {
    // Gabled tea cabin with timber shutters and a ridge of terracotta cups.
    for (const s of sides) {
      a.box('#ab4235', [0, 4.794, s * 1.926], [8.983, .221, 4.291], [s * .413, 0, 0])
      for (let i = -8; i <= 8; i++)
        a.box('#d76536', [i * .516, 4.913, s * 1.926], [.157, .11, 4.287], [s * .413, 0, 0])
      a.facet('#e6a052', [[s * 4.124, 3.891, -3.786], [s * 4.124, 3.891, 3.786], [s * 4.124, 5.612, 0]], true)
      a.box('#237155', [s * 3.424, 1.671, 2.969], [.496, 1.798, .122], [0, -.662 * s, 0])
    }
    a.tube(teak, [0, 5.763, 0], .132, 8.99, 1, 10, [0, 0, pi / 2])
    arch(a, amber, [0, 4.371, 2.8], 1.341, .997, .153, .185)
    for (let j = -1; j <= 1; j++) {
      a.tube('#b64c24', [j * .624, 4.61, 3.29], .191, .485, 1.5)
      a.tube('#fb9d57', [j * .624, 4.838, 3.29], .317, .09)
    }
  },
  stall(a) {
    for (let i = -2; i <= 2; i++) {
      a.tube(ivory, [i, 1.09, -.02], .498, .082)
      for (let k = 0; k < 7; k++) {
        const x = i + .311 * Math.cos(k * 1.028)
        a.gem(i % 2 ? '#f18b24' : ivory, [x, k === 6 ? 1.514 : 1.286, .16 * Math.sin(k * 1.028)],
          [.167, .165, .161])
      }
    }
  },
  landmark(a) {
    waterfront(a, false)
    // Through-truss silhouette with tall twin cantilevers, alternating
    // diagonals, vertical hangers and a low roadway above the Hooghly.
    a.group([48, 0, -8], -pi * .5 + .177, () => {
      a.box('#5d6776', [0, 4.23, 0], [67, .468, 5.178])
      for (const x of [-16, 16]) {
        a.box('#ab9574', [x, 1.087, 0], [3.539, 4.788, 6.435])
        a.box('#dfb991', [x, 3.684, 0], [4.296, .612, 7.461])
        for (const s of sides) a.box(steel, [x, 10.142, s * 2.445], [.681, 12.095, .655])
        a.box(light, [x, 16.171, 0], [.72, .601, 5.605])
      }
      for (const s of sides) {
        const z = 2.425 * s
        a.box(steel, [0, 5.627, z], [66, .197, .324])
        for (let i = -8; i < 8; i++) {
          const x = i * 4
          const high = (u: number) => 16.178 - Math.abs(Math.abs(u) - 16) * .481
          const y = high(x), y2 = high(x + 4)
          a.box(steel, [x + 2, (y + y2) / 2, z], [4.631, .442, .399], [0, 0, Math.atan2(y2 - y, 4)])
          a.box(light, [x, (y + 4.38) / 2, z], [.162, y - 4.38, .249])
          const rise = (i % 2 ? y : y2) - 5.624
          a.box(steel, [x + 2, 5.624 + rise / 2, z], [Math.hypot(4, rise), .242, .242],
            [0, 0, Math.atan2(rise * (i % 2 ? -1 : 1), 4)])
          if (s === 1) a.box(light, [x, y, 0], [.214, .228, 5.293])
        }
      }
    })
  },
  boats(a) { ferry(a, 40, -10, '#ce5838') },
})
