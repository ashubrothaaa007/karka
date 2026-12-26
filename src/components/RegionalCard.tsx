import type { Course } from '../data/destinations'

function Tree({x, y, flower}: {x:number; y:number; flower?:boolean}) {
  return <g transform={`translate(${x} ${y})`}>
    <path d="M0 5V-61m0 30 20-23M0-24-18-48" stroke="#774530" strokeWidth="7"/>
    <path d="M-31-33Q-54-60-27-72Q-19-109 12-89Q36-89 32-69Q62-35 16-30Z" fill={flower?'#de527b':'#166356'}/>
    <path d="M-35-45Q-50-68-25-77Q-10-106 17-87L27-67Q5-73-8-52Z" fill={flower?'#ffac9b':'#65b660'}/>
  </g>
}

function Tower({x, tall}: {x:number;tall:boolean}) {
  return <g transform={`translate(${x} ${tall ? 0 : 36})`}>
    <path d="M-15 152-10 48H10L15 152" fill="#efab60"/>
    <path d="M-10 152-8 49H2L6 152" fill="#ffdf98"/>
    <path d="M-13 47V35H13V47Z" fill="#873936"/>
    <path d="M-16 34Q-14 18 0 13Q14 18 16 34Z" fill="#ba553f"/>
    <path stroke="#99492b" strokeWidth="4" d="M0 6V17M-15 54H15M-15 78H15M-16 103H16"/>
    <path stroke="#fff3bd" strokeWidth="6" d="M-14 49H14M-14 73H14M-15 98H15"/>
  </g>
}
function Gate({course}: {course: Course}) {
  const india = course === 'hi', palace = course === 'te'
  return <g transform="translate(212 0)">
    <path fill="#b35e36" d="M-62 159V58H78V159H41V124Q0 42-30 124V159Z"/>
    <path fill={india?'#ed9853':'#ffc578'} d="M-71 158V60H66V158H34V117Q0 53-36 117V158ZM-77 85H73V96H-77Z"/>
    <path fill="#ffebac" d="M-79 52H72V62H-79ZM-75 80H70V88H-75ZM-80 146H-35V157H-80ZM33 146H74V157H33Z"/>
    {india ? <path fill="#e48846" d="M-55 52V41H51V52ZM-24 41V33H22V41Z"/> : <>
      {[-82,-57,54,79].map(x=><Tower key={x} x={x} tall={palace}/>)}
      {[-35,-12,11,34].map(x=><path key={x} transform={'translate('+x+' 60)'} d="M-7 17V8Q0-3 7 8V17Z" fill="#8c4434"/>)}
    </>}
    {course==='pa' && <g><path fill="#d44e35" d="M-47 48Q-40 25 0 13Q40 25 47 48Z"/><circle cy="67" r="12" fill="#fff7bf"/><path stroke="#593b29" strokeWidth="3" d="M0 58V67L7 70"/></g>}
  </g>
}
function TowerTemple({x,size}: {x:number;size:number}) {
  return <g transform={`translate(${x} 158) scale(${size})`}>
    <path fill="#af5237" d="M-59 0-40-80Q-26-132 0-130Q26-132 40-80L59 0Z"/>
    {Array.from({length:12},(_,i)=><path key={i} d={`M${-51+i*2.8} ${-6-i*10}h${102-i*5.6}`} stroke="#ec9044" strokeWidth="6"/>)}
    <path fill="#ffc36b" d="M-14 0-7-120H7L14 0ZM-23-121H23V-130H-23ZM-6-131H6L0-148Z"/>
    <path fill="#663635" d="M-15 0V-28L0-43L15-28V0Z"/>
  </g>
}

export function Vista({ course }: { course: Course }) {
  const river = ['bn','mr','gu'].includes(course), garden = course === 'kn'
  const sky = ({ hi:'#ffb58a', kn:'#adebdc', te:'#c2bbf4', pa:'#ffcb74', mr:'#f79891', od:'#ffb784', bn:'#fdc75e', gu:'#91dede' } as Partial<Record<Course,string>>)[course]
  return <>
    <path fill={sky} d="M0 0H440V220H0Z"/>
    <circle cx="343" cy="63" r="39" fill="#fff8c2"/>
    <path fill="#fff1d4" opacity=".65" d="M-6 60Q24 38 35 45Q69 15 81 48Q105 40 112 60ZM267 89Q281 71 296 79Q319 54 333 78Q359 68 379 89Z"/>
    {Array.from({length:20},(_,i)=><g key={i} transform={`translate(${i*23-6} ${83+i*47%51})`}><rect width="26" height="80" fill={river?'#557790':'#9b6065'} opacity=".63"/>
      <path stroke="#ffe5a0" strokeWidth="6" strokeDasharray="6 5" d="M7 6v34m11-34v34"/></g>)}
    <path fill={river?'#339baf':'#66ac63'} d="M0 142H440V220H0Z"/>
    {river && <path stroke="#b3e9d5" strokeLinecap="round" strokeWidth="4" d="M0 155h60m10 10h80m9-11h43m5 14h80m0-16h60m10 8h70"/>}
    {course==='bn' ? <g fill="none" stroke="#263e57" strokeWidth="6">
      <path d="M0 127L89 62L132 110H308L351 62L440 127M0 138H440M85 146V58H97V146M343 146V58H355V146"/>
      <path strokeWidth="4" d="M0 128L37 137L32 103L60 138L67 81L86 137L114 96L135 137L162 110L185 137L210 110L235 137L259 110L280 137L307 110L319 138L344 80L370 138L376 84L404 138L411 105L440 138"/>
    </g> : course==='od'? <><TowerTemple x={270} size={.6}/><TowerTemple x={190} size={.98}/><TowerTemple x={106} size={.53}/></> :
    garden ? <><path fill="#ffd08c" d="M85 155V104L186 48L287 104V155Z"/><path fill="#b24e49" d="M70 102L186 36L301 102H274L186 58L98 102Z"/>{[107,144,181,218,255].map(x=><rect key={x} x={x} y="102" width="16" height="52" fill="#215d55"/>)}</> :
    course==='gu'? <g fill="#9e393b"><path d="M0 126H440V139H0Z"/>{[0,70,140,210,280,350].map(x=><path key={x} transform={`translate(${x} 127)`} d="M0 0L40 -60L90 0Z" stroke={x%140?'#f96f42':'#ffdf62'} strokeWidth="9" fill="none"/>)}</g> : <Gate course={course}/>}
    <path fill={garden?'#fae2ae':'#f6bd7c'} d="M0 172Q181 193 440 166V220H0Z"/>
    <path fill="#af5651" d="M0 176L440 187V192L0 181Z"/>
    {!river && <><Tree x={39} y={179} flower={garden}/><Tree x={397} y={160}/></>}
    {garden && <><Tree x={295} y={173} flower/><Tree x={88} y={155}/></>}
    {['bn','mr'].includes(course) && <g transform="translate(44 131)">
      <path fill={course==='bn'?'#ffbe16':'#193644'} d="M0 63V34L22 29L40 9H102L118 29L146 39V63Z"/>
      <path fill="#ffcc26" d="M20 32L38 7H103L123 32Z"/><path fill="#365768" d="M33 29L42 12H66V29ZM71 29V12H99L111 29Z"/>
      {[31,116].map(x=><circle key={x} cx={x} cy="61" r="10" stroke="#202d37" strokeWidth="8" fill="#ffdfa1"/>)}</g>}
    {['pa','te','hi','od','gu'].includes(course) && <g transform="translate(49 124)">
      <path d="M7 74V14H91V74" stroke="#5b392f" fill="none" strokeWidth="7"/>
      <path fill="#d93838" d="M-6 21L4 0H94L104 21Z"/><path stroke="#fff7da" strokeWidth="12" d="M14 2L8 21M38 2L36 21M61 2L62 21M83 2L89 21"/>
      <path fill="#933d39" d="M0 48H99V75H0Z"/>{[16,38,60,82].map(x=><circle key={x} cx={x} cy="45" r="11" fill={x%4?'#ffb71a':'#72b845'}/>)}</g>}
  </>
}
