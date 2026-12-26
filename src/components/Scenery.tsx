import { Vista } from './RegionalCard'
import { lazy, Suspense } from 'react'
import type { Course } from '../data/destinations'

const ChennaiTrail = lazy(() => import('./ChennaiTrail'))

// Illustrations share simple, reusable shapes with two palettes, from the
// waterfront at sunset to the quieter colours around the learning trail.
export function Palm({ x, y, s = 1, lean = 0 }: { x: number; y: number; s?: number; lean?: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + s + ') rotate(' + lean + ')'}>
      <path d="M-7 2Q-18-68 15-134L19-131Q-6-73 6 0Z" fill="#7d5436" />
      <path d="M-5-9Q-16-64 15-134Q-10-65-1-11Z" fill="#ce9460" />
      <g transform="translate(17 -130)">
        {[-101, -57, -14, 34, 76, 124].map((a, i) => (
          <path
            key={a}
            transform={'rotate(' + a + ')'}
            fill={['#309567', '#6cb94f', '#8acf62', '#45ac65', '#288862', '#16664d'][i]}
            d="M0 0Q17-50 74-24Q51-27 30-12L34-22L24-10L15-6L18-15L9-3Z"
          />
        ))}
        <path fill="#258553" d="M0-2Q-5 39-41 49l14-16-8 1q10-6 16-16l-1 9L-8 2Z" />
        <g fill="#b88f39">
          <circle r="6" />
          <circle cx="9" cy="3" r="5" />
        </g>
      </g>
    </g>
  )
}

export function House({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'}>
      <rect x="-71" y="-65" width="142" height="65" rx="3" fill="#ffe9b0" />
      <rect x="-7" y="-59" width="78" height="59" fill="#d08f53" />
      <path d="M-90-54L-61-95H48L91-54Z" fill="#994335" />
      <path d="M-90-58L-61-99H44L2-58Z" fill="#f4754c" />
      <path d="M2-58L44-99L83-58Z" fill="#fbcc86" stroke="#692f2b" strokeWidth="5" />
      {[-56, -46, -36, -26, -16, -6, 4, 14, 24, 34].map((p) => (
        <path key={p} d={'M' + p + ' -95l-30 39'} strokeWidth="3" stroke="#ce5538" />
      ))}
      <circle cx="42" cy="-69" r="6" fill="#904538" />
      <path fill="#194342" d="M-61-38H-22V-12H-61ZM11-38H36V0H11ZM47-38H63V-13H47Z" />
      <path fill="#f9b14f" d="M-57-34H-46V-16H-57ZM-42-34H-26V-16H-42ZM51-34H59V-17H51Z" />
      <path d="M-77-47H73L80-31H-86Z" fill="#a1332c" />
      {[-74, -46, -18, 10, 38, 66].map((p) => (
        <path key={p} d={'M' + p + ' -47l-5 16h12l4-16Z'} fill="#ffe8ab" />
      ))}
      <path d="M-76 0H76" stroke="#714b36" strokeWidth="6" />
    </g>
  )
}
export function Boat({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + s + ')'}>
      <ellipse rx="86" ry="6" fill="#a1dac7" opacity=".6" />
      <path d="M-58-11Q-56-63-20-59H28Q58-59 58-9Z" fill="#d18535" />
      <path d="M-60-29Q-52-66-8-59H31Q50-57 61-29Z" fill="#f6c362" />
      <path d="M-48-28h23v16h-23zm30 0H7v16h-25zm32 0h24v16H14z" fill="#235052" />
      <path d="M-94-33Q-48 4 94-30L76-8Q45 2-56-2Z" fill="#603c35" />
      <path d="M-88-26Q-47 1 87-24" stroke="#ffb345" strokeWidth="4" fill="none" />
      <path d="M-5-56V-77l24 8-23 7" fill="#ff8051" stroke="#773021" strokeWidth="2" />
    </g>
  )
}
export function Auto() {
  return (
    <g transform="translate(117 820) rotate(-7)">
      <ellipse rx="85" ry="13" fill="#062a2b" opacity=".5" />
      <path
        d="M-74-27V-87Q-71-105-36-104H29Q50-101 61-54L68-42V-16H-69Z"
        fill="#0b242b"
        stroke="#236966"
        strokeWidth="5"
      />
      <path d="M-74-47H59L73-32V-17H-73Z M-73-86Q-59-109-31-104H33Q47-98 47-87Z" fill="#ffbd42" />
      <path d="M-60-77H-27V-55H-60ZM13-77H40L53-51H13Z" fill="#72bcb3" />
      <path d="M-20-80H5V-22H-20Z" fill="#0f3335" />
      <path d="M54-44H66L72-36H54Z" fill="#ffe9ab" />
      {[-47, 45].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="-12" r="16" fill="#0a2027" />
          <circle cx={cx} cy="-12" r="7" fill="#a5c5ad" />
        </g>
      ))}
    </g>
  )
}

export function Coast() {
  return (
    <svg className="kp-coast" viewBox="0 0 420 530" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <path fill="#8adfce" d="M0 0h420v530H0z" />
      <circle cx="247" cy="199" r="91" fill="#ffe8a7" />
      <circle cx="247" cy="199" r="74" fill="#ffce66" />
      <path
        d="M-2 143H143Q132 123 111 126Q77 66 38 115Q-2 114-2 143M273 113H456V36Q408 37 387 81Q343 61 331 92Q298 86 273 113"
        fill="#eff8d7"
      />
      <path d="M0 217Q78 150 155 233Q202 176 245 232Q323 132 420 195V305H0Z" fill="#65b693" />
      <path d="M0 239Q138 202 231 269Q302 211 451 215V303H0Z" fill="#28826b" />
      <path d="M0 280H420V510H0Z" fill="#259c98" />
      <path
        d="M29 299h59m58 19h52m110-22h43M23 367h107m160-4h103M1 382h51m259-46h46M88 338h15"
        strokeWidth="5"
        strokeLinecap="round"
        stroke="#81d8b9"
      />
      <path
        d="M187 126q8 -8 16 0q8 -9 16-3m46 -26q9-6 15 1q5-9 16-5M225 145q5-5 11 0q5-5 12-3"
        fill="none"
        stroke="#24615b"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <Palm x={323} y={277} s={0.56} lean={-17} />
      <House x={368} y={280} s={0.64} />
      <Boat x={75} y={326} s={0.63} />
      <Palm x={-9} y={329} s={1.35} lean={15} />
      <Palm x={417} y={350} s={1.08} lean={-29} />
      <path d="M0 397L420 382V530H0Z" fill="#bd6c45" />
      {[398, 419, 451, 489, 529].map((y) => (
        <path key={y} d={'M0 ' + y + 'l423 -13'} stroke="#f7ae67" strokeWidth="15" />
      ))}
      {[-20, 388].map((x) => (
        <g key={x} transform={'translate(' + x + ' 490)'}>
          <path d="M0 0Q0-79 64-135Q60-82 48-63Q75-98 119-82Q88-68 75-34Q121-58 145 2Z" fill="#286d49" />
          <path d="M-50 95Q-52-111 49-76L20-45Q45-65 99-22L52-6Q120 7 121 76Z" fill="#41a466" />
        </g>
      ))}
    </svg>
  )
}
export function Landscape({ variant, course = 'ml' }: { variant: number; course?: Course }) {
  if (course === 'ta') return (
    <Suspense fallback={null}>
      <ChennaiTrail variant={variant} />
    </Suspense>
  )
  return (
    <svg className="kj-land" viewBox="0 0 900 1140" preserveAspectRatio="none" aria-hidden>
      <path fill="#18544b" d="M0 0H900V1140H0Z" />
      <path fill="#14645a" d="M0 0H500Q274 145 359 300T196 635Q383 759 315 861T413 1140H0Z" />
      <path fill="#226450" d="M900 300Q702 240 641 540T551 890Q722 1024 557 1140H900Z" />
      <path
        fill="#217052"
        d="M0 350Q136 384 152 305T343 385Q315 512 0 494M900 440Q734 396 716 615Q867 533 900 636Z"
      />
      <path
        d="M830-110C1044 156 684 230 804 478S747 704 782 898Q815 1058 901 1160"
        fill="none"
        stroke="#468d6c"
        strokeWidth="132"
      />
      <path
        d="M830-110C1044 156 684 230 804 478S747 704 782 898Q815 1058 901 1160"
        fill="none"
        stroke="#196677"
        strokeWidth="108"
      />
      <path
        d="M780 369h32m-42 23h16m13-109h47m-30 221h28m-80 330h36m51 243h35m-120-170h35M858 640h26"
        stroke="#479999"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M0 638Q60 692 102 792T61 1140" stroke="#315c55" fill="none" strokeWidth="66" />
      <path
        d="M0 638Q60 692 102 792T61 1140"
        stroke="#529379"
        fill="none"
        strokeWidth="4"
        strokeDasharray="16 20"
      />
      {[...Array(36)].map((_, i) => (
        <g
          key={i}
          transform={'translate(' + ((i * 217) % 880) + ' ' + ((i * 127) % 1130) + ')'}
          fill="#87b95f"
          opacity=".45"
        >
          <path d="M-12 0q-8-18 7-2q1-19 5 0Q16-17 6 0Z" />
          <circle cx="15" cy="7" r="2" />
        </g>
      ))}
      <g opacity=".92">
        {course !== 'ml' ? <>
          <svg x="22" y="112" width="288" height="144" viewBox="0 0 440 220"><Vista course={course}/></svg>
          <svg x="587" y="830" width="288" height="144" viewBox="0 0 440 220"><Vista course={course}/></svg>
          <Auto />
        </> : <>
        <Palm x={41} y={252} s={0.91} lean={12} />
        <Palm x={213} y={389} s={0.71} lean={-9} />
        <House x={131} y={407} s={0.98} />
        <Palm x={622} y={626} s={1} lean={14} />
        <Palm x={709} y={649} s={0.59} lean={-24} />
        <Boat x={797} y={variant % 2 ? 819 : 428} s={0.59} />
        <Palm x={213} y={989} s={0.68} lean={-11} />
        <Auto />
        <House x={686} y={1060} s={0.68} />
        <Palm x={55} y={1102} s={1.04} lean={5} />
        </>}
      </g>
    </svg>
  )
}
