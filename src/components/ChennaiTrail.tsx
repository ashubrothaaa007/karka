import { Auto, Palm } from './Scenery'

// The rail terminus and the striped Marina lighthouse frame the two edges.
// The centre stays clear for the winding trail, including on narrow screens.
function Central() {
  return (
    <g transform="translate(155 391)">
      <ellipse cy="2" rx="124" ry="12" fill="#073e42" opacity=".55" />
      <path d="M-105 0V-70H105V0Z" fill="#c85740" />
      <path d="M-110-64H110L93-93H-93Z" fill="#753c34" />
      <path d="M-106-64H106M-106-35H106" stroke="#ffd696" strokeWidth="6" />
      {[-88, -64, -40, 40, 64, 88].map((x) => (
        <path key={x} transform={'translate(' + x + ' 0)'}
          d="M-7-2V-19a7 9 0 0 1 14 0V-2ZM-6-40V-48a6 7 0 0 1 12 0V-40Z"
          stroke="#ffda98" strokeWidth="3" fill="#254449" />
      ))}
      {[-101, 101].map((x) => (
        <g key={x} transform={'translate(' + x + ' -62)'}>
          <path d="M-11 0V-27H11V0Z" fill="#e47d54" stroke="#ffde9a" strokeWidth="3" />
          <path d="M-15-28L0-60L15-28Z" fill="#57373a" />
          <circle cy="-61" r="3" fill="#ffcb56" />
        </g>
      ))}
      <path d="M-26 0V-119H26V0Z" fill="#ef7651" stroke="#ffdca9" strokeWidth="5" />
      <path d="M-34-119H34L0-181Z" fill="#633939" />
      <path d="M-24-122L0-174L-2-122Z" fill="#9b4940" />
      <path d="M0-178V-194" stroke="#ffd879" strokeWidth="4" />
      <circle cy="-195" r="5" fill="#ffd879" />
      <path d="M-32-120H32M-28-68H28M-28-43H28" stroke="#ffe2aa" strokeWidth="6" />
      <circle cy="-94" r="18" fill="#ffe8b9" stroke="#a54b3a" strokeWidth="4" />
      <path d="M-8-98L0-94L6-106" stroke="#203e43" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M-14 0V-19a14 14 0 0 1 28 0V0M-12-56H12" stroke="#ffe1ac" strokeWidth="5" fill="#193f46" />
    </g>
  )
}

function Lighthouse() {
  return (
    <g transform="translate(714 584)">
      <ellipse rx="65" ry="11" fill="#925635" opacity=".4" />
      <path d="M-31 0L-18-136H18L31 0Z" fill="#ffedc5" />
      <path d="M-29-17L-26-42H26L29-17ZM-24-67L-21-92H21L24-67ZM-19-116L-18-136H18L19-116Z" fill="#e25945" />
      <path d="M3 0V-136H18L31 0Z" fill="#632f3c" opacity=".2" />
      <path d="M-25-134V-161H25V-134Z" fill="#ffd868" stroke="#364d50" strokeWidth="6" />
      <path d="M-32-162L0-187L32-162ZM-34-139H34V-128H-34ZM-8 0V-21H8V0Z" fill="#233f45" />
      <path d="M-10-158V-137M10-158V-137" stroke="#364d50" strokeWidth="4" />
    </g>
  )
}

function Parasol({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') rotate(10)'}>
      <ellipse cy="38" rx="31" ry="5" fill="#995a42" opacity=".42" />
      <path d="M0-18V38" stroke="#6a4035" strokeWidth="5" />
      <path d="M-44 0Q0-50 44 0Z" fill={color} />
      <path d="M-20 0Q0-50 20 0Z" fill="#ffebb6" />
    </g>
  )
}

export default function ChennaiTrail({ variant }: { variant: number }) {
  return (
    <svg className="kj-land" viewBox="0 0 900 1140" preserveAspectRatio="none" aria-hidden>
      <path fill="#165554" d="M0 0H900V1140H0Z" />
      <path fill="#176664" d="M0 32Q122 157 204 404T63 727L263 1140H0Z" />
      <path fill="#226457" d="M244 0C249 226 462 334 396 510S249 721 329 830Q386 944 258 1140H623L709 0Z" />
      <path fill="#c99258" d="M604 0Q717 199 669 387T683 683Q731 761 651 955L605 1140H900V0Z" />
      <path fill="#f0bb77" d="M652 0Q786 248 712 399T730 666Q776 753 673 1028L646 1140H900V0Z" />
      <path fill="#267e89" stroke="#90d7c3" strokeWidth="9"
        d="M677-35Q846 183 778 392T777 651Q836 810 683 1165H954V-35Z" />
      <path fill="#1d6680" d="M719 0Q871 206 821 356T818 647Q876 788 741 1140H900V0Z" />
      <path d="M811 143l7 27M828 258l-2 22M794 451l-4 36M772 563l7 20M808 709l2 24M809 817l-7 43M753 1004l-10 29M838 903l-13 40M862 476l-5 21M853 195l-3 28"
        fill="none" stroke="#79d5cb" strokeWidth="6" strokeLinecap="round" />
      <g transform={'translate(853 ' + (variant % 2 ? 753 : 338) + ') rotate(19)'}>
        <ellipse cy="3" rx="49" ry="10" fill="#104851" opacity=".5" />
        <path d="M-56-18Q0-6 51-22L32-3H-39Z" fill="#ff8050" stroke="#ffcf76" strokeWidth="4" />
        <path d="M-14-19V-91L27-23Z" fill="#ffe9b9" />
        <path d="M-21-24V-69L-46-24Z" fill="#ee8c53" />
      </g>
      <path d="M-35 453Q110 422 105 578T109 945Q134 1030-54 1197" fill="none" stroke="#274a4e" strokeWidth="72" />
      <path d="M-35 453Q110 422 105 578T109 945Q134 1030-54 1197" fill="none" stroke="#c6aa77" strokeWidth="5" strokeDasharray="17 21" />
      {[...Array(21)].map((_, i) => (
        <path key={i} d="M-15 0q-5-16 9-3q0-28 6 0Q22-20 10 0Z"
          transform={'translate(' + ((i * 193) % 620) + ' ' + ((i * 129) % 1130) + ')'}
          fill="#9bc874" opacity=".42" />
      ))}
      <Palm x={44} y={309} s={0.85} lean={8} />
      <Central />
      <Palm x={45} y={434} s={0.61} lean={-6} />
      <Palm x={665} y={341} s={0.82} lean={19} />
      <Lighthouse />
      <Parasol x={714} y={694} color="#e45c43" />
      <Parasol x={731} y={797} color="#278b88" />
      <Auto />
      <Palm x={218} y={1024} s={0.83} lean={-18} />
      <Palm x={653} y={1080} s={0.85} lean={16} />
      <Palm x={692} y={1108} s={0.73} lean={-30} />
    </svg>
  )
}
