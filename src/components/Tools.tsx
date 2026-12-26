import { useEffect, useRef, useState } from 'react'
import { ArrowRightLeft, Bookmark, Camera, Check, Copy, FileText, ImagePlus, RotateCcw, ScanLine, X } from 'lucide-react'
import { cancelVoice } from '../audio/focus'
import { courses, destinations, type Course } from '../data/destinations'
import { editPhrasebook, progressFor, type Game, type Update, type SavedPhrase } from '../services/game'
import { guide, menuSample, printedMenu, readPage, studyPage, translate, validFile, validSource, unavailable } from '../services/tools'
import { sourceLimit, type DocumentStudy, type StudyPhrase } from '../../supabase/functions/tea/contract'
import { toolNames, toolIcons, type ToolRequest } from './ToolButton'
import { AudioLines, PracticePhrase } from './PracticePhrase'
import { Kili } from './Art'
import '../styles/tools.css'

type Props = {game:Game;update:Update;request:ToolRequest;close:()=>void}
type Context = Pick<Props,'game'|'update'> & { target: Course }
const phrase = ({native,roman,en}:StudyPhrase):SavedPhrase => ({native,roman,meaning:en})

function Entry({ctx,entry,book=false,copyNative=true,gloss}: {
  ctx:Context;entry:SavedPhrase;book?:boolean;copyNative?:boolean;gloss?:string
}) {
  const {target,game,update} = ctx
  const [practice,toggle] = useState(false)
  const [copied,notify] = useState('')
  const list = progressFor(game,target).phrases ?? []
  const saved = list.some(p=>p.native.normalize()===entry.native.normalize() && p.meaning===entry.meaning)
  const full = !saved && list.length>=80
  async function copy() {
    try { await navigator.clipboard.writeText(copyNative ? entry.native : entry.meaning); notify('Copied') }
    catch { notify('Select the text above to copy it.') }
  }
  return <article className="ku-entry">
    {practice ? <PracticePhrase target={target} entry={entry}/> : <>
      <b lang={target}>{entry.native}</b>
      {entry.roman && <i>{entry.roman}</i>}
      <p lang="en">{entry.meaning}</p>
      {gloss && gloss !== entry.meaning && <p className="ku-note">In this lesson · {gloss}</p>}
      <AudioLines target={target} text={entry.native}/>
    </>}
    <div className="ku-row">
      <button onClick={()=>{ cancelVoice(); toggle(!practice) }}>{practice ? 'Back to phrase' : 'Practise'}</button>
      <button disabled={!book && (saved || full)}
        onClick={()=>update(g=>editPhrasebook(g,target,entry,book))}>
        {saved && !book ? <Check/> : <Bookmark/>}
        {book ? 'Remove' : saved ? 'Saved' : full ? 'Phrasebook full' : 'Save'}
      </button>
      {!practice && <button onClick={copy}><Copy/> Copy</button>}
      {copied && <small role="status">{copied}</small>}
    </div>
  </article>
}

function useTask() {
  const [busy,stage] = useState('')
  const [error,fail] = useState('')
  const controller = useRef<AbortController|null>(null)
  useEffect(()=>()=>controller.current?.abort(),[])
  function stop() {
    controller.current?.abort()
    controller.current=null
    stage('')
    fail('')
  }
  async function run(title:string, action:(signal:AbortSignal)=>Promise<void>) {
    if (controller.current) return
    const token = new AbortController()
    controller.current=token
    fail('')
    stage(title)
    try { await action(token.signal) }
    catch (e) {
      if (!token.signal.aborted) fail(e instanceof Error && /^(Choose a PNG|Couldn’t read this|Please wait|The scan is taking)/.test(e.message)
        ? e.message : unavailable)
    } finally {
      if (!token.signal.aborted) { controller.current=null; stage('') }
    }
  }
  const status = <>
    {busy && <div className="ku-row" role="status"><b>{busy}</b><button onClick={stop}>Cancel</button></div>}
    {error && <p role="alert">{error}</p>}
  </>
  return {run, stop, busy:!!busy, status}
}

function Translator({ctx,seed}: {ctx:Context;seed?:string}) {
  const {target} = ctx
  const [value,set] = useState(seed ?? '')
  const [english,flip] = useState(!seed)
  const [result,show] = useState<{entry:SavedPhrase;gloss?:string}>()
  const {busy,run,status,stop} = useTask()
  const name = destinations[target].name
  const source = english ? 'en' : target
  const valid = validSource(value.trim(),source)
  function change(text:string) {
    stop()
    cancelVoice()
    set(text)
    show(undefined)
  }
  const submit = () => run('Translating…',async signal=>{
    const text=value.trim()
    const translated=await translate(text,target,english?'fromEnglish':'toEnglish',signal)
    const native=english?translated:text
    const line=await guide(native,target).catch(()=>undefined)
    signal.throwIfAborted()
    show({entry:{native,meaning:english?text:translated,roman:line?.roman ?? ''},gloss:line?.en})
  })
  return <section>
    <div className="ku-direction">
      <b>{english?'English':name}</b>
      <button aria-label="Swap languages" onClick={()=>{
        change(result ? (english?result.entry.native:result.entry.meaning).slice(0,sourceLimit) : '')
        flip(!english)
      }}><ArrowRightLeft/></button>
      <b>{english?name:'English'}</b>
    </div>
    <textarea lang={source} value={value} aria-label="Text to translate" maxLength={sourceLimit}
      placeholder={'Write in '+(english?'English':name)+'…'} onChange={e=>change(e.target.value)}/>
    <div className="ku-row">
      <button className="ku-cta" disabled={busy || !valid || !!result} onClick={submit}>Translate</button>
      <small>{value.length} / {sourceLimit}</small>
      {value.trim() && !valid && <small>Use {english?'English':name+' script'} and plain text.</small>}
    </div>
    {status}
    {result && <>
      <Entry ctx={ctx} entry={result.entry} gloss={result.gloss} copyNative={english}/>
      {!english && <details><summary>Hear English translation</summary>
        <AudioLines target="en" text={result.entry.meaning}/></details>}
    </>}
    <small>Mayura machine translation can miss context. Check names, prices and directions.</small>
  </section>
}

function Lesson({study,ctx}: {study:DocumentStudy;ctx:Context}) {
  const [pick,choose]=useState('')
  const good=pick===study.answer
  return <section>
    <p>{study.explanation}</p>
    <i>{study.roman}</i>
    <div className="ku-quiz">
      <h3>{study.question}</h3>
      <div className="ku-row">
        {study.choices.map(c=><button lang={ctx.target} key={c} aria-pressed={c===pick}
          disabled={good} onClick={()=>choose(c)}>{c}</button>)}
      </div>
      {pick && <p role="status">{good?'That’s right! Try saying the reply below.':'Look at the original again and try another word.'}</p>}
    </div>
    <h3>Practise conversation</h3>
    <Entry ctx={ctx} entry={phrase(study.practice)}/>
    <h3>Words on this page</h3>
    {study.words.map(item=><Entry ctx={ctx} entry={phrase(item)} key={item.native}/>)}
  </section>
}

function Scanner({ctx}: {ctx:Context}) {
  const {target}=ctx
  const [sample,setSample] = useState(false)
  const [file,setFile]=useState<Blob>()
  const [preview,setPreview]=useState('')
  const [consent,allow]=useState(false)
  const [ticket,remember]=useState('')
  const [text,set]=useState('')
  const [notice,note]=useState('')
  const [meaning,show]=useState('')
  const [study,teach]=useState<DocumentStudy>()
  const {run,busy,stop,status}=useTask()
  const upload=useRef<HTMLInputElement>(null)
  const camera=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    if (!file || file.type==='application/pdf') return
    const url=URL.createObjectURL(file)
    setPreview(url)
    return ()=>URL.revokeObjectURL(url)
  },[file])
  function reset() {
    stop();cancelVoice();setSample(false);allow(false);remember('');set('');note('');show('');teach(undefined);setFile(undefined);setPreview('')
  }
  function pick(input:HTMLInputElement) {
    const blob=input.files?.[0]
    input.value=''
    if (!blob) return
    note('')
    void run('Checking file…',async ()=>{validFile(blob);setFile(blob)})
  }
  const scan = () => run('Reading your page…', async signal=>{
    if (!file || !consent) return
    const result = await readPage(file,target,signal,remember,ticket)
    signal.throwIfAborted()
    set(result.text)
    note([result.status==='partial'?'Some text may be missing.':'',result.truncated?'Only the first part fits here.':'',
      'Check the text against your page. Correct any mistakes before translating.'].filter(Boolean).join(' '))
  })
  const printed = sample ? printedMenu(target) : ''
  const differs = sample && text.trim().replace(/\s+/g,' ') !== printed.replaceAll('\n',' ')
  const enough = new Set(text.trim().split(/\s+/).filter(w=>validSource(w,target))).size >= 2
  function correct(source:string) {
    cancelVoice()
    set(source)
    show('')
    teach(undefined)
    stop()
  }
  const learn = () => run('Preparing your lesson…',async signal=>{
    const translation = meaning || await translate(text.trim(),target,'toEnglish',signal)
    signal.throwIfAborted()
    show(translation)
    const result=await studyPage(text.trim(),translation,target,signal)
    signal.throwIfAborted()
    teach(result)
  })
  return <section>
    {!file ? <div className="ku-drop">
      <ScanLine size={42}/>
      <h3>Read a page in {destinations[target].name}</h3>
      <p>Try a menu from {destinations[target].city}, or choose a printed notice or ticket.</p>
      <button className="ku-cta" disabled={busy} onClick={()=>run('Drawing menu…',async signal=>{
        note('')
        const blob = await menuSample(target)
        signal.throwIfAborted()
        setSample(true)
        setFile(blob)
      })}><FileText/> Try sample menu</button>
      <input ref={upload} type="file" accept="image/png,image/jpeg,application/pdf" hidden onChange={e=>pick(e.target)}/>
      <input ref={camera} type="file" accept="image/jpeg,image/png" capture="environment" hidden onChange={e=>pick(e.target)}/>
      <div className="ku-row">
        <button disabled={busy} onClick={()=>upload.current?.click()}><ImagePlus/> Choose file</button>
        <button disabled={busy} onClick={()=>camera.current?.click()}><Camera/> Take photo</button>
      </div>
      <small>PNG, JPEG or simple single-page PDF · 2 MB max · up to 4096 px per side and 12 MP</small>
    </div> : <>
      <div className="ku-row"><b>Page preview</b><button onClick={reset}><RotateCcw/> Start over</button></div>
      {preview && <img src={preview} alt="Page to scan" onError={()=>{reset();note('This image cannot be displayed. Try another file.')}}/>}
      {file.type==='application/pdf' && <p><FileText/> {file instanceof File ? file.name : 'PDF'} · {Math.ceil(file.size/1024)} KB · PDF pages stay closed for safety.</p>}
      {!notice && <>
        <label className="ku-consent">
          <input type="checkbox" checked={consent} onChange={e=>allow(e.target.checked)} disabled={busy || !!ticket}/>
          <span>Send this page to Sarvam for reading and learning. Sarvam retains document jobs for 8 days.
          KARKA saves only phrases you choose. Remove personal details and embedded metadata, including photo location, first.</span>
        </label>
        <button className="ku-cta" disabled={!consent || busy} onClick={scan}>{ticket?'Check scan':'Scan page'}</button>
      </>}
    </>}
    {notice && <p className="ku-note">{notice}</p>}
    {notice && file && <>
      <label>Extracted text
        <textarea lang={target} value={text} maxLength={sourceLimit} disabled={busy}
          onChange={e=>correct(e.target.value)}/>
      </label>
      <div className="ku-row">
        {differs && <>
          <p className="ku-note">The scan differs from the printed sample. Check for missing words and prices.</p>
          <button disabled={busy} onClick={()=>correct(printed)}>Use printed sample text</button>
        </>}
        {!enough && <small>Add at least two different words from the page to make a quiz.</small>}
        {!study && <button className="ku-cta" disabled={busy || !enough || differs || !validSource(text.trim(),target)} onClick={learn}>
          {meaning?'Retry lesson':'Translate & learn'}
        </button>}
        {validSource(text.trim(),target) && <AudioLines target={target} text={text.trim()}/>}
      </div>
      {meaning && <article className="ku-entry"><h3>English meaning</h3><p>{meaning}</p>
        <small>AI study guide · Verify details against the original page.</small></article>}
      {study && <Lesson study={study} ctx={ctx}/>}
    </>}
    {status}
  </section>
}

export default function Tools({game,update,request,close}: Props) {
  const ref=useRef<HTMLDialogElement>(null)
  const [tab,select]=useState(request.tab)
  const [target,language]=useState(game.course)
  const ctx={game,update,target}
  const list=progressFor(game,target).phrases ?? []
  useEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>{cancelVoice(); dialog.close()}
  },[])
  function reset() {
    cancelVoice()
    ref.current?.scrollTo(0,0)
  }
  return <dialog className="ku" ref={ref} aria-label="Language tools" onCancel={e=>{e.preventDefault();close()}}>
    <header>
      <Kili size={55} scarf={game.scarf} flower={game.accessory==='bloom'}/>
      <div><small>KILI’S LANGUAGE TOOLS</small><h2>{toolNames[tab]}</h2></div>
      <button onClick={close} aria-label="Close tools"><X/></button>
    </header>
    <nav>
      {toolNames.map((title,i)=>{
        const Icon=toolIcons[i]
        return <button key={title} aria-pressed={tab===i} onClick={()=>{reset();select(i)}}><Icon/>{title}</button>
      })}
    </nav>
    <div className="ku-body" key={target+'-'+tab}>
      <label className="ku-row">Learning language
        <select aria-label="Learning language" value={target} onChange={e=>{reset();language(e.target.value as Course)}}>
          {courses.map(id=><option key={id} value={id}>{destinations[id].name} · {destinations[id].native}</option>)}
        </select>
      </label>
      {tab===0 ? <Translator ctx={ctx} seed={target===game.course ? request.seed : undefined}/> : tab===1 ?
        <Scanner ctx={ctx}/> : <section>
          <h3>{destinations[target].name} · {list.length} / 80</h3>
          {list.length ? list.map(item=><Entry key={JSON.stringify(item)} ctx={ctx} entry={item} book/>) :
            <div className="ku-drop"><Kili size={100} mood="curious" scarf={game.scarf}/>
            <h3>Your phrasebook is ready</h3>
            <p>Save useful phrases from a translation or a scanned page. Practise them here whenever you like.</p>
            <button className="ku-cta" onClick={()=>select(0)}>Translate a phrase</button></div>}
        </section>}
    </div>
  </dialog>
}
