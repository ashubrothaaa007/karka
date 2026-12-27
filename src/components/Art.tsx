import { avatars, tint } from '../services/game'

export type KiliMood =
  | 'happy'
  | 'thinking'
  | 'listening'
  | 'speaking'
  | 'encouraging'
  | 'celebrating'
  | 'curious'
  | 'surprised'
  | 'concerned'

export function Kili({
  size = 88,
  scarf = 'teal',
  flower = false,
  mood = 'happy',
}: {
  size?: number
  scarf?: string
  flower?: boolean
  mood?: KiliMood
}) {
  const bright = mood === 'celebrating' || mood === 'encouraging'
  const thoughtful = mood === 'thinking' || mood === 'concerned'
  return (
    <svg
      className={'kili kili-' + mood}
      viewBox="0 0 120 116"
      width={size}
      height={size}
      fill="#f49824"
      aria-hidden
    >
      <ellipse cx="61" cy="108" rx="39" ry="6" fill="#062023" opacity=".2" />
      <g className="kili-breathe">
        <g className="kili-tail">
          <path d="M62 91C99 81 69 31 102 30c23 0 27 72-26 74" stroke="#934225" strokeWidth="3" />
          <path d="M83 76q25 5 32-13l-1 9q-5 15-34 14M84 54q23 3 30-10l-3-6q-5 11-25 9" fill="#934225" />
        </g>
        <ellipse cx="53" cy="83" rx="25" ry="26" stroke="#934225" strokeWidth="3" />
        <ellipse cx="53" cy="88" rx="16" ry="18" fill="#ffe8ad" />
        {[1, -1].map((s) => (
          <g key={s} transform={'translate(53 0) scale(' + s + ' 1)'}>
            <path d="M12 25Q36 -10 42 20T31 45" stroke="#934225" strokeWidth="3" />
            <ellipse cx="31" cy="25" rx="8" ry="12" fill="#873c2b" transform="rotate(30 31 25)" />
            <ellipse cx="17" cy="105" rx="12" ry="5" stroke="#934225" strokeWidth="2" />
            <g className={s === -1 || mood === 'celebrating' ? 'kili-hand' : ''}>
              <ellipse
                cx="22"
                cy="81"
                rx="7"
                ry="12"
                transform="rotate(35 22 81)"
                fill="#ffb836"
                stroke="#934225"
                strokeWidth="1.5"
              />
            </g>
          </g>
        ))}
        <path fill={tint(scarf)} stroke="#143d46" strokeWidth="2" d="M29 59q-7 22 26 19l16 15 6-24-6-11z" />
        <g className="kili-head">
        <path
          d="M51 17q-6-6-15-4 6-10 17-3l-1-6q11 2 13 13 22 4 26 22 12 31-37 31Q7 70 15 42q4-22 36-25Z"
          fill="#ffb635"
          stroke="#934225"
          strokeWidth="3"
        />
        <path d="M54 44C38 23 18 34 19 50s26 18 35 18c21 0 35-6 35-18S71 22 54 44" fill="#fff2cf" />
        {[34, 73].map((x) => (
          <g key={x}>
            {thoughtful && (
              <path
                d={x === 34 ? 'M28 35l9 -4' : 'M70 31l9 4'}
                stroke="#71371f"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            )}
            {bright ? (
              <path
                d={'M' + (x - 6) + ' 48q6 -12 12 0'}
                fill="none"
                stroke="#162a2e"
                strokeLinecap="round"
                strokeWidth="4"
              />
            ) : (
              <g className="kili-eye">
                <ellipse cx={x} cy="45" rx="7.1" ry="8.5" fill="#162a2e" />
                <circle cx={x - 2} cy="42" r="2.7" fill="white" />
              </g>
            )}
            <ellipse cx={x} cy="56" rx="6" ry="3" fill="#ff9175" />
          </g>
        ))}
        <ellipse cx="54" cy="50" rx="5" ry="3.6" fill="#472520" />
        {thoughtful || mood === 'listening' ? (
          <path
            d={mood === 'concerned' ? 'M50 60q4 -3 8 0' : 'M49 57q5 5 10 0'}
            strokeWidth="2.6"
            strokeLinecap="round"
            stroke="#702f27"
            fill="none"
          />
        ) : mood === 'surprised' ? (
          <ellipse cx="54" cy="59" rx="4" ry="5" fill="#5b241e" />
        ) : (
          <g className="kili-mouth">
            <path d="M48 55q6 5 12 0c0 11-12 11-12 0" fill="#702f27" />
            <path d="M50 61q4-4 8 0-4 4-8 0" fill="#ff8066" />
          </g>
        )}
        {flower && (
          <g transform="translate(81 22)">
            {[0, 72, 144, 216, 288].map((r) => (
              <circle key={r} cy="-7" r="6" fill="#ff709c" transform={'rotate(' + r + ')'} />
            ))}
            <circle r="6" fill="#ffd64c" />
          </g>
        )}
        </g>
      </g>
    </svg>
  )
}

export function Avatar({ shirt, avatar = 0 }: { shirt: string; avatar?: number }) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden>
      <circle cx="30" cy="30" r="30" fill="#ffebbe" />
      <path d="M4 60C7 33 53 33 56 60" fill={tint(shirt)} />
      <ellipse cx="30" cy="27" rx="17" ry="18" fill={avatars[avatar].skin} />
      <path d="M13 29C4 20 12 4 25 6 34-1 57 10 47 29L42 19Q26 24 22 17L18 24Z" fill="#342123" />
      {avatar === 1 && <circle cx="31" cy="8" r="8" fill="#342123" />}
      {avatar === 3 && (
        <g fill="#342123">
          <circle cx="17" cy="11" r="8" />
          <circle cx="43" cy="11" r="8" />
        </g>
      )}
      {avatar === 2 && (
        <>
          <path d="M10 21a20 18 0 0 1 40 0Z" fill="#158474" />
          <path d="M12 20h39l5 4H8Z" fill="#ffbc48" />
        </>
      )}
      <g fill="#21191f">
        <circle cx="23" cy="28" r="2.1" />
        <circle cx="37" cy="28" r="2.1" />
      </g>
      <path d="M26 35q4 4 8 0" stroke="#602f22" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  )
}
