import { Kili } from './Art'
import type { GameId } from '../data/arcade'

// Small original illustrations for the selection cards. No game engines, requests or media on this screen.
const palettes: Record<GameId,string[]> = {
  auto:['#ffe194','#e8a959'], order:['#ffbba9','#f98067'], magic:['#c8b7fe','#9180d6'],
  glass:['#afe7fc','#64b2df'], detective:['#f8d596','#e5a854'], bridge:['#96e0ce','#45ada1'],
  catch:['#ffafc8','#df79a6'], cinema:['#a8c5ff','#778cd2'], talk:['#bcea83','#7ccc8b'],
}
export function ArcadeArt({id,scarf,flower}:{id:GameId;scarf:string;flower:boolean}) {
  const [sky,hill] = palettes[id]
  const navy='#173940', gold='#ffc543', cream='#fff9e7', green='#27886a', coral='#fa684b'
  return <div className="ka-art" style={{background:sky}} aria-hidden="true">
    <svg viewBox="0 0 320 105" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
      <circle cx="224" cy="53" r="40" fill={cream} opacity=".63"/>
      <path d="M0 71Q38 40 111 73T244 64Q293 28 320 53V105H0" fill={hill} opacity=".63"/>
      <path d="M0 80Q75 60 170 81T320 75V106H0" fill={hill}/>
      <path d="M30 50h44q5-9-8-8-10-21-24-3-12-1-12 11M235 30h45q2-9-11-8-9-20-22-2-13-2-12 10" fill={cream} opacity=".8"/>
      <ellipse cx="159" cy="94" rx="66" ry="5" fill={navy} opacity=".18"/>
      <g stroke={navy} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill={cream}>
        {id==='auto' && <>
          <path d="M94 83V42q0-19 20-19h63q17 0 25 38l20 9v14Z" fill={gold}/>
          <path d="M95 38q0-16 14-16h71l11 14Z" fill={navy}/>
          <path d="M106 41h60v29h-60zM176 41h15l9 19h-24z" fill="#94dbe5"/>
          <path d="M94 68h106l21 7v9H94Z" fill={green}/>
          <path d="M203 68h12v7h-12z" fill={cream}/>
          {[117,200].map(x=><g key={x}><circle cx={x} cy="84" r="11" fill={navy}/><circle cx={x} cy="84" r="5"/></g>)}
        </>}
        {id==='order' && <>
          <path d="M120 41h28q20 0 11 18-3 6-17 7" fill="none" strokeWidth="6"/>
          <ellipse cx="125" cy="82" rx="44" ry="7"/>
          <path d="M96 40h56l-5 28q-2 15-21 15t-24-15Z" fill="#fffbec"/>
          <ellipse cx="124" cy="40" rx="28" ry="6" fill="#b96c3a"/>
          <path d="M114 29q7-3 1-10M129 28q9-5 0-13" fill="none" stroke="white"/>
          <g transform="rotate(10 194 53)">
            <path d="M170 15h48v73l-9-5-9 5-9-5-9 5-12-5z"/>
            <path d="M179 28h29M179 40h21M179 51h25"/>
            <path d="m183 66 7 6 13-13" stroke={green} strokeWidth="5" fill="none"/>
          </g>
        </>}
        {id==='magic' && <g transform="rotate(18 160 54)">
          <path d="M158 64h11v29h-11z" fill={navy}/>
          <rect x="144" y="8" width="38" height="58" rx="19" fill={gold}/>
          <path d="M134 45a29 29 0 0 0 58 0M146 93h34M145 29h11M145 40h11M170 29h11M170 40h11" fill="none" strokeWidth="5"/>
        </g>}
        {id==='glass' && <>
          <path d="M130 92 105 62l4-24 25 14M187 90l27-28-3-28-24 21" fill="#44afc8"/>
          <path d="m122 34 36-28 36 28-16 57h-39Z" fill="#98fff0"/>
          <path d="M158 6l12 30-12 55-13-56z" fill="#f2ffff"/>
          <path d="m122 34 23 1m25 1 24-2m-6 24-19 4 8 10-10 3" fill="none"/>
        </>}
        {id==='detective' && <>
          <g transform="rotate(-10 146 55)">
            <path d="M104 23h80v61h-80z"/>
            <path d="M114 36h57M114 48h38M114 60h51M114 72h13" strokeWidth="4"/>
          </g>
          <path d="m187 61 25 23" strokeWidth="14"/><path d="m188 61 24 22" strokeWidth="8" stroke={coral}/>
          <circle cx="177" cy="45" r="28" fill={coral}/><circle cx="177" cy="45" r="21" fill="#bef6f3"/>
          <path d="m167 46 7 6 12-14" strokeWidth="5" stroke={green} fill="none"/>
        </>}
        {id==='bridge' && <>
          <path d="M0 87q39-5 69 0t77 0 90 0 84 0v22H0z" fill="#368f9b" stroke="none"/>
          <path d="M82 74h156v11H82z" fill={gold}/>
          <path d="M72 74q24-24 45-46 40 64 84 0 23 24 46 46M91 58v16m47-21v20m21-13v13m21-19v20m44-22v22" fill="none"/>
          {[112,196].map(x=><rect key={x} x={x} y="22" width="10" height="68" fill={coral}/>)}
          <path d="M128 94h18m32 4h32" stroke={cream}/>
        </>}
        {id==='catch' && <>
          <path d="M117 63V49a43 41 0 0 1 86 0v14" fill="none" strokeWidth="10"/>
          {[106,188].map(x=><rect key={x} x={x} y="45" width="26" height="43" rx="10" fill={gold}/>)}
          <path d="M142 56v10m9-20v29m9-38v46m9-38v29m9-18v9" strokeWidth="5"/>
        </>}
        {id==='cinema' && <>
          <rect x="114" y="35" width="100" height="56" fill={navy} rx="8"/>
          <path d="M114 36V23l97-16 2 13Z" fill={navy}/>
          <path d="M116 44h96M121 28l13-2m14-2 13-2m14-2 13-2m11-2 7-1" strokeWidth="6" strokeDasharray="12 12" stroke={cream}/>
          <path d="m154 54 21 13-21 13z" fill={gold} stroke={gold}/>
        </>}
        {id==='talk' && <g><path d="M182 11h44q11 0 11 12v19q0 10-12 10h-31l-15 10 3-10q-10-1-10-12V23q0-12 10-12Z"/>
          <path d="M188 28v6m8-12v18m8-22v26m8-20v14m8-11v7" strokeWidth="4" stroke={green}/></g>}
        {[78,237].map((x,i)=><path key={x} transform={'translate('+x+' '+(i?67:33)+')'} stroke="none" d="M0-10 3-3 10 0 3 3 0 10 -3 3 -10 0 -3-3Z"/>)}
      </g>
      {(id==='talk'||id==='auto') && <g transform={id==='auto'?'translate(117 30)':'translate(87 4)'}><Kili size={id==='auto'?45:94} scarf={scarf} flower={flower}/></g>}
    </svg>
  </div>
}
