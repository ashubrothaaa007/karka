import type { CSSProperties } from 'react'
import type { Game } from '../services/game'
import type { Food } from '../services/quests'
import { Kili } from './Art'

type Scene = { game: Game; won: boolean; listening?: boolean; thinking?: boolean }

function Friend({ game, won, listening, thinking }: Scene) {
  return <div className="kq-friend">
    <Kili size={144} scarf={game.scarf} flower={game.accessory === 'bloom'}
      mood={won ? 'celebrating' : listening ? 'listening' : thinking ? 'thinking' : 'curious'} />
  </div>
}

function FoodShape({ food }: { food: Food }) {
  if (food === 'mango') return <>
    <path d="M61 22Q44 1 21 18Q6 30 12 48Q21 67 52 56Q75 47 61 22Z" fill="#ffbf36" />
    <path d="M61 22Q38 18 48 7Q57 3 61 22Z" fill="#73b846" />
    <path d="M19 32Q24 20 35 20" stroke="#fff095" strokeWidth="5" />
  </>
  if (food === 'banana') return <>
    <path d="M62 11L69 14Q65 61 26 56Q11 53 8 41L12 37Q50 53 62 11Z" fill="#ffdf56" />
    <path d="M23 47Q43 54 58 32" stroke="#efa136" />
  </>
  if (food === 'tea' || food === 'coffee') return <>
    <path stroke="#fffdf1" className="kq-steam" d="M34 18Q43 15 34 7M46 18Q55 15 46 7" />
    <path d="M58 30q18-6 13 7q-2 8-15 9" stroke="#8b5226" strokeWidth="6" />
    <path d="M19 24L25 55Q40 61 56 55L61 24" fill={food === 'coffee' ? '#c8e5de' : '#f47c45'} />
    <ellipse cx="40" cy="24" rx="21" ry="6" fill={food === 'tea' ? '#b75623' : '#603b28'} stroke="#fff5dd" />
    <path d="M25 34L28 48" stroke="#fff0bd" strokeWidth="4" />
  </>
  if (food === 'dosa') return <>
    <path d="M8 30L59 12Q77 16 72 36L24 56Q7 53 8 30Z" fill="#ef9f35" />
    <path stroke="#ffdc7a" strokeWidth="7" d="M18 32L57 18" />
    <ellipse cx="17" cy="43" rx="8" ry="13" transform="rotate(-28 17 43)" fill="#ac5622" stroke="#ffdc7a" />
  </>
  if (food === 'samosa' || food === 'shingara') return <>
    <path d="M8 52Q16 22 39 9Q68 28 70 51Q40 62 8 52Z" fill="#f6ab49" />
    <path d="M39 9L51 46L69 50L40 56Z" fill="#d17c21" />
    <path stroke="#ffe189" d="M21 42L32 24" strokeWidth="5" />
  </>
  if (food === 'khaman') return <>
    <path d="M10 30L37 13L67 20V46L45 57L10 54Z" fill="#ffcd32" />
    <path d="M10 30L47 34L67 20M47 34L45 57" />
    <path d="M30 18L47 27M40 16L34 24" stroke="#3f9e46" strokeWidth="5" />
  </>
  if (food === 'vada') return <>
    <rect x="8" y="32" width="64" height="25" rx="10" fill="#f9c681"/>
    <path d="M8 38Q28 12 71 33L70 44L12 45Z" fill="#e28821"/>
    <path d="M9 33Q5 5 40 10Q78 6 72 33Z" fill="#fac376"/>
    <path d="M14 34Q37 28 55 36T74 30" stroke="#47a374" strokeWidth="5"/>
  </>
  const light = food === 'appam' || food === 'idli'
  return <>
    <ellipse cx="40" cy="40" rx="32" ry="17" fill="#dc8838" />
    <ellipse cx="40" cy="34" rx="32" ry="18" fill={light ? '#fffcdf' : '#ffcb6c'} />
    {food === 'bara' ? <ellipse cx="40" cy="34" rx="9" ry="6" fill="#be6a33"/> :
      <path d="M21 35L23 34M32 29L34 28M41 41L44 41M52 32L55 33" stroke={light ? '#e7cc99' : '#ae5f31'} strokeWidth="4" />}
  </>
}

export function Table({ foods, counts, ...scene }: Scene & { foods: Food[]; counts: number[] }) {
  return <div className={'kq-art kq-table' + (scene.won ? ' solved' : '')} aria-hidden>
    <div className="kq-awning" />
    <Friend {...scene}/>
    <div className="kq-counter"/>
    <div className={'kq-plates' + (foods[0] === 'mango' ? ' kq-basket' : '')}>
      {foods.map((food, i) => <div className="kq-plate" key={food}>
        {Array.from({ length: counts[i] }, (_, n) =>
          <svg key={n} viewBox="0 0 80 64" fill="none" stroke="#8f4e25" strokeLinecap="round" strokeLinejoin="round"
            strokeWidth="3" style={{ animationDelay: n * .12 + 's' }}><FoodShape food={food}/></svg>)}
      </div>)}
    </div>
  </div>
}

function Sparks() {
  return <div className="kq-sparks">
    {Array.from({ length: 18 }, (_, i) => {
      const angle = i * Math.PI / 9
      const distance = 4 + i % 5
      return <i key={i} style={{ '--sx': distance * Math.cos(angle) + 'em', '--sy': distance * Math.sin(angle) + 'em' } as CSSProperties} />
    })}
  </div>
}

export function Crystal(scene: Scene) {
  return <div className={'kq-art kq-moon' + (scene.won ? ' solved' : '')} aria-hidden>
    <svg viewBox="0 0 640 220" preserveAspectRatio="none" className="kq-sky">
      <path d="M0 158Q95 55 197 110Q267 150 405 84T640 115V220H0Z" fill="#327380"/>
      <path d="M0 154Q135 115 329 136T640 117V220H0Z" fill="#195767"/>
      <path d="M0 191Q243 140 456 167T640 142" stroke="#78b9b3" strokeWidth="34" fill="none" />
      <path d="M0 199Q205 132 462 176T640 163L640 220H0Z" fill="#18404c"/>
      {Array.from({length: 17}, (_, i) =>
        <circle key={i} cx={(i * 113) % 640} cy={10 + i * 19 % 79} r={1 + i % 3} fill="#fff6b1"/>)}
    </svg>
    <Friend {...scene}/>
    <svg className="kq-crystal" viewBox="0 0 170 190" stroke="#d8ffff" strokeWidth="3" strokeLinejoin="round">
      <ellipse cx="87" cy="168" rx="73" ry="11" fill="#58e7e2" stroke="none" opacity=".55" />
      <path d="M18 123L23 76L68 112L71 166L36 159Z" fill="#299fce"/>
      <path d="M146 153L159 63L109 104L95 166Z" fill="#5fcaf0"/>
      <path d="M42 146L43 56L88 10L128 58L120 151L80 171Z" fill="#82eef6"/>
      <path d="M43 56L70 70L88 10L107 79L128 58L119 151L82 170Z" fill="#62bdea"/>
      <path d="M43 56L82 171L42 146ZM107 79L82 170L120 151Z" fill="#678de2"/>
      <path d="M70 70L107 79L82 171Z" fill="#b8f8ff"/>
      <path d="M118 33L121 45L134 49L121 52L118 66L114 52L101 49L114 45Z" fill="white"/>
      <path className="kq-crack" d="M88 9L72 65L87 102L57 110L50 150M129 61L105 90L87 102L95 120L73 133L83 170M95 120L128 133L146 153" strokeWidth="5" fill="none"/>
    </svg>
    {scene.won && <Sparks/>}
  </div>
}

export function Chest(scene: Scene) {
  return <div className={'kq-art kq-chest' + (scene.won ? ' solved' : '')} aria-hidden>
    <Friend {...scene}/>
    <svg className="kq-box" viewBox="0 0 180 182" stroke="#733e2f" strokeWidth="5" strokeLinejoin="round">
      <ellipse cx="92" cy="165" rx="85" ry="9" fill="#153734" stroke="none" opacity=".18"/>
      <g className="kq-lid">
        <path fill="#c66a36" d="M18 108V86Q18 48 53 48H128Q162 48 162 86V108Z"/>
        <path stroke="#ffe781" strokeWidth="13" d="M38 100V80Q38 63 49 55M142 100V80Q142 63 132 55"/>
      </g>
      {scene.won && [39,62,87,112,133].map((x,i) =>
        <circle cx={x} cy={98 - (i%2)*12} r={16} key={x} fill="#ffdb43" stroke="#e09a1c"/>)}
      <rect x="20" y="102" width="140" height="58" rx="10" fill="#e57b32"/>
      <path d="M39 105V156M140 105V156" stroke="#ffd54b" strokeWidth="15"/>
      <rect x="15" y="94" width="150" height="15" rx="5" fill="#ffe771"/>
      <rect x="72" y="89" width="36" height="42" rx="9" fill="#ffde53"/>
      <path d="M90 100V119" strokeWidth="7"/>
    </svg>
    {scene.won && <Sparks/>}
  </div>
}
