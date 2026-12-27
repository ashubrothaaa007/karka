import type { Course } from '../data/destinations'

export function Portrait({ index, course }: { index: number; course: Course }) {
  const longHair = [2, 4, 6].includes(index)
  const shirt = (course === 'ta'
    ? ['#da5132', '#b48758', '#128779', '#528ab0', '#30547f', '#fff2d6', '#977ac4', '#337c82']
    : ['#51b294', '#dd9346', '#cf555d', '#528ab0', '#419e9f', '#e67742', '#977ac4', '#de7b68']
  )[index]
  return (
    <svg className="kc-portrait" aria-hidden="true" viewBox="0 0 64 64">
      <rect width="64" height="64" fill="#ffdb8b" />
      {longHair && <ellipse cx="32" cy="33" rx="23" ry="28" fill="#291d22" />}
      <path fill={shirt} d="M3 68Q3 45 32 45T61 68" />
      <path fill="#935033" d="M25 36H39V49Q32 57 25 49Z" />
      <g fill={index % 3 === 1 ? '#af613c' : '#c27a4f'}>
        <ellipse cx="13" cy="30" rx="4" ry="6" />
        <ellipse cx="51" cy="30" rx="4" ry="6" />
        <rect x="13" y="9" width="38" height="38" rx="16" />
      </g>
      <g fill="#291d22">
        <path d="M13 29Q7 23 12 14C17 5 26 3 34 6C47 2 58 14 51 29Q50 17 44 15C33 21 23 20 18 18Z" />
        <ellipse cx="23" cy="29" rx="2" ry="3" />
        <ellipse cx="41" cy="29" rx="2" ry="3" />
        {!longHair && index !== 7 && <path d="M19 38Q27 31 32 34Q37 31 45 38Q37 40 32 37Q27 40 19 38" />}
      </g>
      <path d="M28 40Q32 44 36 40" fill="none" stroke="#6c3529" strokeWidth="1.6" strokeLinecap="round" />
      {longHair && (
        <g fill="#ffe28e">
          <circle cx="12" cy="36" r="2.5" />
          <circle cx="52" cy="36" r="2.5" />
        </g>
      )}
    </svg>
  )
}
