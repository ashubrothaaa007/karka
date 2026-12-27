import type { Game } from '../services/game'
import type { Course } from '../data/destinations'
import { storyOrder } from '../../supabase/functions/tea/story'
import { type Answer, type CityActivity, type Picture, type shortFilm } from '../data/cityArcade'
import { Kili, type KiliMood } from './Art'
import { Portrait } from './NpcPortrait'
import { Vista } from './RegionalCard'
import { Boat, Palm, House } from './Scenery'

// Shared 440 × 220 stage. The coast and backwaters have their own horizons.
function Panorama({ course }: { course: Course }) {
  if (course !== 'ta' && course !== 'ml') return <Vista course={course} />
  const kochi = course === 'ml'
  return <>
    <path fill={kochi ? '#9ee5df' : '#ffab86'} d="M0 0H440V220H0Z" />
    <circle cx="319" cy="71" r="50" fill="#ffeaba" />
    <circle cx="319" cy="71" r="41" fill="#ffdf7e" />
    <path fill="#fff9df" opacity=".8" d="M28 54Q46 37 60 40Q80 16 107 46Q128 39 141 54ZM223 69Q241 56 250 59Q270 33 288 61Q304 60 315 69Z" />
    <path d="M163 37q7-6 12 2q7-6 12-2M194 24q9-4 12 1q7-6 13-2M203 49q7-5 11 1q7-6 11-1" fill="none" stroke="#23636c" strokeWidth="2" strokeLinecap="round" />
    {kochi && <>
      <path d="M0 102Q49 71 115 99Q159 80 219 99Q273 85 324 102Q380 71 440 91V121H0Z" fill="#39a68b" />
      <House x={365} y={104} s={.56} />
      <Palm x={391} y={106} s={.58} lean={-15} />
    </>}
    <path d="M0 105H440V220H0Z" fill={kochi ? '#288e89' : '#318eae'} />
    <path d="M2 118H97M52 129H187M203 117H240M331 127H418M311 112H394M106 145H258M18 136H54M290 140H387" stroke="#b5f5e1" opacity=".65" strokeWidth="3" strokeLinecap="round" />
    {kochi ? <g className="ca-wave">
      <Boat x={251} y={141} s={.74} />
    </g> : <>
      <path d="M89 106L96 42H110L116 106" fill="#fff3d1" />
      <path d="M91 85L93 71H113L115 85ZM94 59L96 46H110L111 59ZM90 42L103 28L116 42Z" fill="#d94230" />
      <path d="M89 45H117" stroke="#553f46" strokeWidth="4" />
      <path d="M130 130H236L214 143H154Z" fill="#914730" />
      <path d="M137 131H233" strokeWidth="6" stroke="#ffca52" />
      <path d="M186 73L184 126H150Z" fill="#fff8db" />
    </>}
    <path d="M0 124Q91 143 151 151Q356 170 440 138V220H0Z" fill={kochi ? '#a7cd6e' : '#ffdf96'} />
    <Palm x={13} y={151} s={.83} lean={7} />
    <Palm x={428} y={164} s={.6} lean={-21} />
  </>
}

function Starburst() {
  return <g className="ca-burst" fill="#fffabe" stroke="#ffb624" strokeWidth="1.7">
    {[-162,-120,-75,-25,14].map(angle => <path key={angle} transform={'rotate(' + angle + ') translate(53)'}
      d="M0-10Q0-1 8 0Q0 1 0 10Q0 1-8 0Q0-1 0-10Z" />)}
  </g>
}

function Rider({ game, mood, size }: { game: Game; mood: KiliMood; size: number }) {
  return <g transform={'translate(' + (-size / 2) + ' ' + (-size) + ')'}>
    <Kili size={size} mood={mood} scarf={game.scarf} flower={game.accessory === 'bloom'} />
  </g>
}

function Rickshaw({ game, stage, mood }: { game: Game; stage: number; mood: KiliMood }) {
  // The axle travels 104 units per stop. Match wheel rotation to distance.
  const distance = stage * 104
  const yellow = ['ta', 'ml', 'te'].includes(game.course)
  return <>
    <path fill="#495865" d="M0 165H440V220H0Z" />
    <path stroke="#fbeab9" strokeWidth="4" strokeDasharray="28 18" d="M0 211H440" />
    <path stroke="#fff3b5" strokeWidth="4" d="M0 165H440" />
    {[1, 2, 3].map(n => <g key={n} transform={'translate(' + (74 + n * 104) + ' 89)'}>
      <path stroke="#293d41" strokeWidth="5" d="M0 0V75" />
      <circle r="15" fill={stage >= n ? '#58ba4a' : '#214654'} stroke="#fff9e9" strokeWidth="3" />
      {stage >= n ? <path className="ca-stamp" d="M-7 0L-2 5L7-5" stroke="#fff" fill="none" strokeWidth="4" /> :
        <text fill="#fff" textAnchor="middle" y="5" fontWeight="900" fontSize="15">{n}</text>}
    </g>)}
    <g className="ca-travel" style={{ transform: 'translate(' + (64 + distance) + 'px,188px)' }}>
      <ellipse cy="11" rx="57" ry="7" fill="#172d38" opacity=".6" />
      <path d="M-54-10V-61Q-54-81-31-81H17Q35-81 44-38L55-23V-6H-54Z" fill="#193740" stroke="#102826" strokeWidth="3" />
      <path d="M-49-64Q-48-79-28-79H18Q27-79 33-65Z" fill="#ffbf36" />
      <path d="M14-60H32L40-38H14Z" fill="#92d7c8" />
      <path d="M20-58L30-42" stroke="#e2fff0" strokeWidth="4" />
      <g transform="translate(-20 -9)"><Rider game={game} mood={mood} size={57} /></g>
      <path d="M-55-25H10V-35H44L58-25V-6H-55Z" fill={yellow ? '#f7aa22' : '#219657'} stroke="#163238" strokeWidth="2" />
      <path d="M-54-21H7M15-30H43" stroke="#ffe277" strokeWidth="4" />
      <path d="M-51-12H53M-53-63H32" stroke="#141f30" strokeWidth="3" />
      <rect x="45" y="-26" width="13" height="9" rx="3" fill="#fffaaf" />
      <rect x="-55" y="-22" width="7" height="8" rx="2" fill="#f3483e" />
      {[-33, 37].map(x => <g key={x} transform={'translate(' + x + ' 0)'}>
        <g className="ca-travel" style={{ transform: 'rotate(' + (distance / 12) + 'rad)' }}>
          <circle r="12" fill="#15242e" /><circle r="8" fill="#a3bebc" />
          <path d="M0-7V7M-7 0H7" stroke="#374853" strokeWidth="3" />
          <circle r="3.5" fill="#fff4bc" />
        </g>
      </g>)}
      {mood === 'celebrating' && <g transform="translate(-14 -61)"><Starburst /></g>}
    </g>
  </>
}

function River({ game, stage, mood }: { game: Game; stage: number; mood: KiliMood }) {
  return <>
    <path fill="#16898f" d="M0 145Q105 154 217 146T440 143V220H0Z" />
    <path d="M0 154H140M170 157H224M298 153H405M34 198H78M110 207H144M212 199H259M284 209H368" stroke="#8ae5cf" strokeLinecap="round" strokeWidth="3" />
    <path fill="#88503c" d="M0 171H64V220H0ZM376 171H440V220H376Z" />
    <path d="M0 171H64M376 171H440" stroke="#99ce4e" strokeWidth="10" />
    {[0, 1, 2].map(n => <g key={n} transform={'translate(' + (64 + n * 104) + ' 171)'}>
      {n < stage ? <g className="ca-build" stroke="#713f2e" strokeWidth="2.5">
        <path d="M0 0H104V13H0Z" fill="#d0844c" />
        <path d="M-4 2V-27H4V2ZM100 2V-27H108V2Z" fill="#f4b34e" />
        <path d="M0-21Q52-4 104-21" fill="none" strokeWidth="4" />
        {[0, 1, 2, 3].map(i => <rect key={i} x={i * 26} y="-3" width="26" height="9" rx="3" fill="#ffcb72" />)}
      </g> : <path d="M3 0H101" stroke="#c3f2ee" strokeLinecap="round" strokeWidth="4" strokeDasharray="2 8" />}
    </g>)}
    <g className="ca-cross" style={{ transform: 'translate(' + (stage === 3 ? 401 : 39) + 'px,169px)' }}>
      <Rider game={game} mood={mood} size={81} />
      {stage === 3 && <g transform="translate(-12 -44)"><Starburst /></g>}
    </g>
  </>
}

function Snack({ course }: { course: Course }) {
  if (course === 'ta') return <>
    <path fill="#e55338" d="M5 6L9 3L13 6L18 3L23 6L29 3L35 6V34L30 37L24 34L19 37L13 34L9 37L5 34Z" />
    <path stroke="#fff0c4" strokeWidth="4" d="M6 11H34M6 29H34" />
    <circle cx="20" cy="20" r="9" fill="#f7be61" />
    <path stroke="#914125" strokeWidth="3" strokeLinecap="round" d="M17 18h.1m4 6h.1m3-6h.1" />
  </>
  if (course === 'hi' || course === 'bn') return <>
    <path fill="#f6aa31" d="M2 29L17 5Q21 1 25 7L38 32Q19 40 2 29Z" />
    <path fill="#d37b2b" d="M18 6L23 27L37 31L21 34Z" />
  </>
  if (course === 'gu') return <>
    <ellipse cx="20" cy="30" rx="19" ry="6" fill="#c6f4e9" />
    <rect x="5" y="12" width="30" height="17" rx="3" fill="#ffcf38" />
    <path stroke="#448242" strokeWidth="3" d="M9 15l7-3m6 6l6-7m-2 7 7 1" />
  </>
  if (course === 'mr') return <>
    <path d="M3 18Q6 4 20 4Q34 4 37 18L33 32H7Z" fill="#f0a74d" />
    <path stroke="#ffef92" strokeWidth="7" d="M3 21H37" />
  </>
  if (course === 'ml') return <path fill="#e9a729" d="M3 26L27 5Q35-1 38 10L14 35Q3 40 3 26Z" />
  return <>
    <circle cx="20" cy="20" r="15" fill={course === 'te' ? '#efc485' : '#df9134'} />
    {(course === 'kn' || course === 'od') ? <circle cx="20" cy="20" r="6" fill="#fff2c5" /> :
      <path stroke="#9c5425" strokeWidth="3" strokeLinecap="round" d="M12 18h.1m8-6h.1m4 7h.1m-6 7h.1" />}
  </>
}

function ObjectArt({ picture, course }: { picture: Picture; course: Course }) {
  return <g stroke="#663b2b" strokeWidth="1.7" strokeLinejoin="round">
    {picture === 'bus' ? <>
      <rect x="2" y="6" width="36" height="25" rx="6" fill="#f29832" />
      <path fill="#8cdad7" d="M5 11H12V20H5ZM15 11H22V20H15ZM25 11H37V20H25Z" />
      <path stroke="#fff4ca" strokeWidth="3" d="M3 25H37" />
      <circle cx="10" cy="31" r="4" fill="#334048" /><circle cx="30" cy="31" r="4" fill="#334048" />
    </> : picture === 'snack' ? <Snack course={course} /> :
      picture === 'orange' || picture === 'apple' ? <>
        <circle cx="20" cy="23" r="14" fill={picture === 'orange' ? '#ff971b' : '#ed4339'} />
        <path d="M19 11Q19 1 32 3Q29 12 19 11Z" fill="#68b844" />
        <path d="M10 22Q10 17 15 16" stroke="#ffecbc" strokeWidth="3" fill="none" />
      </> : picture === 'water' ? <>
        <path d="M7 4H33L29 35H11Z" fill="#ddf7ff" />
        <path d="M10 14Q18 10 30 15L27 32H13Z" stroke="none" fill="#42b7df" />
      </> : <>
        <path d="M12 10Q16 7 13 4M23 10Q27 7 24 4" fill="none" stroke="#905840" strokeLinecap="round" />
        <path d="M26 18Q43 14 33 27L25 28" fill="none" strokeWidth="3.5" />
        <path d="M4 16Q18 12 31 16L27 32Q17 39 8 32Z" fill={course === 'bn' ? '#d97851' : course === 'kn' ? '#a9c4c6' : '#fff2cd'} />
        <ellipse cx="17.5" cy="16" rx="13" ry="3" fill="#a76437" />
        <path d="M9 22L11 29" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </>}
  </g>
}

export function Illustration({ course, choice }: { course: Course; choice: Answer }) {
  const count = choice.count ?? 1
  if (!choice.picture) return null
  return <svg aria-hidden="true" className="ca-icon" viewBox="0 0 84 52">
    {Array.from({ length: count }, (_, i) => <g key={i}
      transform={'translate(' + ((i + .5) * 84 / count) + ' 26) scale(' + Math.min(1.25, 2.1 / count) + ') translate(-20 -20)'}>
      <ObjectArt picture={choice.picture!} course={course} />
    </g>)}
  </svg>
}

function Tray({ game, stage, mood }: { game: Game; stage: number; mood: KiliMood }) {
  const { course } = game
  const order = storyOrder(course)
  const count = stage ? order.quantity : order.quantity === 2 ? 3 : 2
  const sugar = stage < 2 ? 3 : order.sugar === 'No sugar' ? 0 : 1
  return <>
    <path d="M0 146H440V220H0Z" fill="#945334" />
    <path d="M0 146H440V182H0Z" fill="#f8bf72" />
    <g transform="translate(62 162)"><Rider game={game} mood={mood} size={107} /></g>
    <svg x="339" y="60" width="85" height="85" viewBox="0 0 64 64"><Portrait index={4} course={course} /></svg>
    <g className="ca-travel" style={{ transform: 'translate(' + (stage === 3 ? 166 : 98) + 'px,169px)' }}>
      <ellipse rx="130" ry="11" cx="126" cy="8" fill="#88522e" opacity=".4" />
      <rect width="250" height="12" rx="6" fill="#226c68" />
      <rect width="250" height="6" rx="3" fill="#91e4c5" />
      {Array.from({ length: count }, (_, i) => <g key={i} transform={'translate(' + (5 + 40 * i) + ' -36)'}>
        <ObjectArt picture="drink" course={course} />
      </g>)}
      <path d="M132-18H176L166 0H142Z" fill="#fff2cd" stroke="#653b28" strokeWidth="2" />
      {Array.from({ length: sugar }, (_, i) => <rect key={i} x={149 + [0, -11, 11][i]} y={i === 0 && sugar === 3 ? -39 : -29}
        width="11" height="11" rx="2" fill="white" stroke="#966542" strokeWidth="1.7" />)}
      {!sugar && <path d="M139-34L169-2" stroke="#c13631" strokeLinecap="round" strokeWidth="5" />}
      <g transform="translate(192 -44) scale(1.2)"><ObjectArt picture={stage === 3 ? 'snack' : 'apple'} course={course} /></g>
    </g>
    {stage === 3 && <g transform="translate(357 90)"><Starburst /></g>}
  </>
}

type Film = ReturnType<typeof shortFilm>
function Prop({ course, prop }: { course: Course; prop: Film['prop'] }) {
  if (prop === 'tea') return <ObjectArt picture="drink" course={course} />
  if (prop === 'ticket') return <>
    <rect x="3" y="8" width="34" height="24" rx="5" fill="#ffdc75" stroke="#633527" strokeWidth="2" />
    <path d="M12 10V30M17 17H32M17 23H29" stroke="#ac4234" strokeWidth="2" />
  </>
  if (prop === 'arrow') return <path d="M4 15H21V6L38 20L21 34V25H4Z" fill="#308967" stroke="#144d42"
    strokeWidth="2" transform={course === 'hi' ? 'translate(40) scale(-1 1)' : undefined} />
  if (prop === 'ride') return <g fill="#ffd558" stroke="#954425" strokeWidth="2">
    <circle cx="20" cy="20" r="15" />
    <text x="20" y="27" fontSize="18" textAnchor="middle" fill="#633a1c" stroke="none">₹</text>
  </g>
  if (prop === 'flowers') return <g transform="translate(20 20)">
    {[0,60,120,180,240,300].map(angle => <ellipse key={angle} transform={'rotate(' + angle + ')'} rx="6" ry="10" cy="-8" fill="#fffef1" stroke="#eba14c" />)}
    <circle r="5" fill="#ffbd3a" />
  </g>
  if (prop === 'bangles') return <g fill="none" stroke="#1c9856" strokeWidth="4">
    <circle cx="16" cy="20" r="12" /><circle cx="24" cy="20" r="12" />
  </g>
  return <>
    <ellipse cx="20" cy="24" rx="19" ry="10" fill="#d2efe8" stroke="#225e50" />
    <ellipse cx="20" cy="20" rx="15" ry="10" fill={course === 'pa' ? '#eca44a' : '#fffeea'} stroke="#9d6832" />
    <path d="M12 19L18 23M20 15L27 19M23 24L26 22" stroke="#768b35" strokeWidth="3" />
  </>
}

export function Scene({ game, id, stage, mood, film, frame = 0 }: {
  game: Game; id: CityActivity; stage: number; mood: KiliMood; film?: Film; frame?: number
}) {
  const { course } = game
  const kiliTurn = film?.frames[frame].speaker === 'Kili'
  return <svg className="ca-scene" aria-hidden="true" viewBox="0 0 440 220">
    <Panorama course={course} />
    {id === 'auto' && <Rickshaw game={game} stage={stage} mood={mood} />}
    {id === 'bridge' && <River game={game} stage={stage} mood={mood} />}
    {id === 'order' && <Tray game={game} stage={stage} mood={mood} />}
    {id === 'catch' && <>
      <g transform="translate(220 209)"><Rider game={game} mood={mood} size={152} /></g>
      {[-1, 1].map(k => <g key={k} transform={'translate(' + (220 + k * 92) + ' 120) scale(' + k + ' 1)'}>
        <path className="ca-echo" d="M0-16Q12 0 0 16M12-24Q33 0 12 24M24-32Q53 0 24 32"
          fill="none" stroke="#fffde4" strokeWidth="6" strokeLinecap="round" />
      </g>)}
    </>}
    {id === 'cinema' && film && <>
      <ellipse cx="235" cy="202" rx="185" ry="12" fill="#583622" opacity=".22" />
      <g className="ca-actor" style={{ transform: 'translate(' + (kiliTurn ? 121 : 103) + 'px,204px)' }}>
        <Rider game={game} mood={mood} size={kiliTurn ? 149 : 138} />
      </g>
      <g className="ca-actor" style={{ transform: 'translate(' + (kiliTurn ? 285 : 268) + 'px,' + (kiliTurn ? 98 : 83) + 'px)' }}>
        <svg width="119" height="119" viewBox="0 0 64 64"><Portrait index={film.mission} course={course} /></svg>
      </g>
      <g key={frame} transform={'translate(' + (kiliTurn ? 190 : 202) + ' 71) scale(1.6)'}>
        <g className="ca-prop">
          <path d={kiliTurn ? 'M5 25L-4 40L17 34' : 'M35 25L44 40L23 34'} fill="#fffef1" />
          <circle cx="20" cy="20" r="23" fill="#fffef1" />
          <Prop course={course} prop={film.prop} />
        </g>
      </g>
    </>}
  </svg>
}
