import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// A single isolated local authorisation, even after a restart or a new browser profile.
// Contains no user data, time, ID, headers, audio or transcript. Never auto-reset.
export function tamilPilotGate(directory: string) {
  const marker=join(directory,'tamil-shopping-pilot.used')
  return {
    spent:()=>existsSync(marker),
    claim(){
      try {
        mkdirSync(directory,{recursive:true})
        writeFileSync(marker,'reserved\n',{flag:'wx'})
        return true
      } catch { return false }
    },
  }
}
