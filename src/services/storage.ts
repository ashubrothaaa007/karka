import { tea, type Language } from '../data/tea'

export type Progress = {
  language: Language
  step: number
  completed: boolean
  simplified: boolean
}
const key = 'karka:guest:v1'
const initial: Progress = { language: 'en', step: 0, completed: false, simplified: false }

export function readProgress(): Progress {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!data) return initial
    return {
      language: data.language === 'ta' ? 'ta' : 'en',
      step: Number.isInteger(data.step) && data.step >= 0 && data.step <= tea.length ? data.step : 0,
      completed: data.completed === true,
      simplified: data.simplified === true,
    }
  } catch {
    return initial
  }
}

export function saveProgress(progress: Progress) {
  try {
    localStorage.setItem(key, JSON.stringify(progress))
    return true
  } catch {
    return false
  }
}

export const teaReward = 50

export function advance(progress: Progress): Progress {
  const step = Math.min(progress.step + 1, tea.length)
  return { ...progress, step, completed: progress.completed || step === tea.length }
}
