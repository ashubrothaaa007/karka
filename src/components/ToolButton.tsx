import { createContext, useContext } from 'react'
import { Languages, ScanLine, BookMarked, LayoutGrid } from 'lucide-react'

export const toolNames = ['Instant Translate', 'Scan & Learn', 'Saved Phrasebook'] as const
export const toolIcons = [Languages, ScanLine, BookMarked]
export type HelpRequest = {
  mission: number
  step: number
  fromKili?: boolean
  purpose: 'paper' | 'meaning' | 'reply' | 'phrases' | 'diary'
  paperLine?: number
}
export type ToolRequest = { tab: number; seed?: string; help?: HelpRequest }
export const OpenTool = createContext<(options: ToolRequest) => void>(() => {})
export function ToolButton({ tab, seed, className = 'k-alt', disabled, label, help }: {
  tab?: number; seed?: string; className?: string; disabled?:boolean; label?: string; help?: HelpRequest
}) {
  const show = useContext(OpenTool)
  const Icon = tab == null ? LayoutGrid : toolIcons[tab]
  const name = label ?? (tab == null ? 'Language tools' : toolNames[tab])
  return <button type="button" aria-label={name} title={name} className={className} disabled={disabled}
    onClick={() => show({tab:tab ?? 0,seed,help})}>
    <Icon size={18}/>{tab != null && name}
  </button>
}
