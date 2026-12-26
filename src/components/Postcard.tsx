import { Vista } from './RegionalCard'
import { destinations, type Course } from '../data/destinations'
import { Boat, House, Palm } from './Scenery'

function Station() {
  return (
    <g transform="translate(264 12)">
      <path fill="#a83435" d="M0 100 26 71H169L195 99V149H0Z" />
      <path fill="#ec6a4b" d="M0 97H179V151H0Z" />
      <path fill="#ffe4b6" d="M0 97H182V103H0ZM0 121H180V125H0Z" />
      {[4, 21, 38, 55, 114, 131, 148, 165].map((x) => (
        <g transform={'translate(' + x + ' 0)'} key={x}>
          <path
            d="M0 119V112Q5 100 10 112V119ZM0 150V135Q5 122 10 135V150Z"
            fill="#563540"
            stroke="#ffd3a7"
            strokeWidth="2.5"
          />
        </g>
      ))}
      {[0, 155].map((x) => (
        <g key={x} transform={'translate(' + x + ' 53)'}>
          <path fill="#913c41" d="M0 25 12 1 25 25Z" />
          <path fill="#ef7650" d="M2 25H23V47H2Z" />
          <path d="M-1 25H26M0 46H26M8 29V41M16 29V41" stroke="#ffe6bb" strokeWidth="4" />
        </g>
      ))}
      <path fill="#6e3642" d="M68 44 88 8 107 44Z" />
      <path stroke="#6e3642" strokeWidth="2" d="M88 14V1" />
      <path fill="#d1493c" d="M67 44H109V150H67Z" />
      <path d="M67 44H109V150M67 44V150M65 77H111M65 111H111" stroke="#ffdcac" strokeWidth="5" fill="none" />
      <path fill="#503440" d="M79 149V128Q88 107 97 128V149Z" stroke="#ffe8c6" strokeWidth="4" />
      {[78, 87, 96].map((x) => (
        <path key={x} d={'M' + x + ' 86v17'} stroke="#673341" strokeWidth="5" />
      ))}
      <circle cx="88" cy="60" r="12" fill="#fff4ce" stroke="#873036" strokeWidth="2" />
      <path d="M88 52V60L94 63" fill="none" stroke="#533035" strokeWidth="2.5" />
    </g>
  )
}
function Auto() {
  return (
    <g transform="translate(126 192) rotate(-4)">
      <ellipse cy="15" rx="78" ry="6" fill="#a25d45" opacity=".55" />
      {[-38, 41].map((x) => (
        <g key={x}>
          <circle cx={x} cy="3" r="12" fill="#172f36" />
          <circle cx={x} cy="3" r="5" fill="#bfc7b8" />
        </g>
      ))}
      <path
        d="M-58 1V-54Q-56-70-39-70H16Q34-70 40-47L53-23 61-17V1H55C52-17 31-17 26 1H-24C-27-16-47-17-52 1Z"
        stroke="#422e2a"
        strokeWidth="3"
        fill="#ffb310"
      />
      <path d="M-58-49V-59Q-53-72-38-72H18Q30-71 38-54L33-49Z" fill="#17323a" />
      <path d="M-58-24H50V-20H-58ZM-21-51H9V-4H-21ZM-54-48H-28V-29H-54Z" fill="#17323a" />
      <path d="M-51-45H-31V-33H-51ZM15-47H33L45-26H15Z" fill="#6bcacf" stroke="#17323a" strokeWidth="3" />
      <path fill="#fff1af" d="M49-18H59L63-11H50Z" />
      <path d="M-57-16H-52V-8H-57Z" fill="#b83d2c" />
      <path d="M-15-17H3V-11H-15Z" fill="#ad6045" />
      <path d="M-13-71V-78H7V-71Z" fill="#ffe05a" stroke="#613f32" strokeWidth="2" />
    </g>
  )
}
function Marina() {
  return (
    <>
      <path fill="#ffad83" d="M0 0H440V220H0Z" />
      <circle cx="159" cy="91" r="60" fill="#ffd589" />
      <circle cx="159" cy="91" r="50" fill="#fff4b2" />
      <path
        fill="#ffe6ac"
        d="M0 37Q34 12 54 37Q90 21 98 44H0M218 59Q238 29 264 48Q282 28 300 58M340 32Q367 19 374 26Q399 2 432 18L440 18V32"
      />
      <path fill="#dd7b6b" d="M160 127H214V87H235V112H251V68H269V95H290V121H440V153H160Z" />
      <path fill="#239aa0" d="M0 117H440V175H0Z" />
      <path
        d="M0 128H45M85 132H176M111 123H166M182 139H220M5 144H77"
        stroke="#8ae0cb"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path fill="#fff2c2" d="M0 160Q90 147 173 147L351 125V220H0Z" />
      <path fill="#ffce76" d="M0 165Q100 153 194 153L353 128H440V220H0Z" />
      <g transform="translate(58 25)">
        <path fill="#faf3c6" d="M-9 38H10L15 115H-16Z" />
        <path fill="#df4432" d="M-9 38H10L11 54H-10ZM-12 70H12L13 87H-13ZM-15 100H14L16 115H-16Z" />
        <path d="M-16 31H16V38H-16ZM-10 29V15H10V29ZM-15 16L0 7 15 16Z" fill="#224247" />
        <path d="M-5 18H5V28H-5Z" fill="#ffd35b" />
      </g>
      <Station />
      <path d="M0 197Q180 169 440 163V220H0Z" fill="#cd774f" />
      <path d="M0 192Q180 165 440 161" fill="none" stroke="#fff3be" strokeWidth="5" />
      <Auto />
      <Palm x={449} y={161} lean={-18} s={0.8} />
      <path d="M17 216H42M253 198H286M388 190H434" stroke="#ffcf8c" strokeWidth="5" />
    </>
  )
}
function Backwaters() {
  return (
    <>
      <path fill="#82ddcf" d="M0 0H440V220H0Z" />
      <circle cx="262" cy="88" r="61" fill="#c0efc3" />
      <circle cx="262" cy="88" r="51" fill="#ffe487" />
      <path
        d="M0 55Q32 24 63 47Q91 25 117 59M224 60Q245 37 261 48Q301 10 321 43Q347 24 364 59"
        fill="#f7f9ce"
      />
      <path d="M0 105Q55 35 176 115Q229 72 279 103Q379 42 440 108V163H0Z" fill="#58b98b" />
      <path d="M0 126Q67 91 120 118Q195 91 262 121Q345 66 440 107V165H0Z" fill="#247e69" />
      <Palm x={282} y={130} s={0.56} lean={-18} />
      <House x={359} y={134} s={0.84} />
      <Palm x={438} y={130} s={0.77} lean={-28} />
      <path d="M0 137Q74 113 165 133H440V220H0Z" fill="#209f9d" />
      <path
        d="M18 155H86M216 150H309M240 159H273M258 193H393M29 176H51M122 201H217M245 210H366M355 145H404"
        stroke="#8ae0bc"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M0 112Q103 109 114 135Q110 146 0 157ZM260 139Q306 121 440 125V152Z" fill="#287457" />
      <Boat x={187} y={186} s={0.93} />
      <Palm x={-5} y={155} s={0.97} lean={21} />
      <Palm x={3} y={144} s={0.66} lean={-5} />
      <path
        d="M0 220V180Q27 171 49 204Q71 191 103 220ZM300 220Q327 179 360 206Q393 169 440 173V220Z"
        fill="#134e42"
      />
      <path d="M-15 220Q16 184 50 220M359 220Q386 186 401 205Q428 172 456 204V229Z" fill="#519c4e" />
    </>
  )
}
export function Postcard({ course }: { course: Course }) {
  return (
    <svg className="kd-postcard" viewBox="0 0 440 220" aria-hidden="true">
      {course === 'ta' ? <Marina /> : course === 'ml' ? <Backwaters /> : <Vista course={course} />}
      <path
        d="M125 53q8 -8 16 0q8 -9 16-3m17 -20q9-6 15 1q5-9 16-5M163 66q5-5 11 0q5-5 12-3"
        fill="none"
        stroke="#284442"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g transform="translate(350 164)">
        <path d="M-30 16V51M30 16V51" stroke="#643929" strokeWidth="5" />
        <rect
          x="-55"
          y="-13"
          width="110"
          height="35"
          rx="5"
          fill="#16403b"
          stroke="#fff0bb"
          strokeWidth="3"
        />
        <text x="0" y="10" fill="#fffdeb" textAnchor="middle" fontWeight="850" fontSize={course === 'od' || course === 'te' ? 15 : 18} lang={course}>
          {destinations[course].local}
        </text>
      </g>
    </svg>
  )
}
