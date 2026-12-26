import { useEffect, useLayoutEffect, useRef } from 'react'
import type { Course } from '../data/destinations'
import { level, type Game } from '../services/game'
import { achievements } from '../services/study'
import { cancelVoice, setVoiceContext, subscribeFocus } from './focus'
import { subscribeSound } from './preferences'
import { Mixer } from './mixer'
import type { Cue } from './synthesis'

let mixer: Mixer | undefined
let course: Course = 'ml'
let page = 'Welcome'
export function cue(name: Cue, delay = 0) {
  mixer?.cue(name, delay)
}
export function soundFrame(...args: Parameters<Mixer['frame']>) {
  mixer?.frame(...args)
}

export function installAudio() {
  let ctx: AudioContext | undefined
  const sync = () => mixer?.balance()
  const unwatch = [subscribeSound(sync), subscribeFocus(sync)]
  function unlock(event: Event) {
    if (!event.isTrusted || document.hidden) return
    if (!ctx) {
      const Audio =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Audio) return
      try {
        ctx = new Audio({ latencyHint: 'interactive' })
        mixer = new Mixer(ctx)
        setVoiceContext(ctx)
        mixer.screen(course, page)
      } catch {
        // A blocked or unsupported device still has a playable text path.
        void ctx?.close().catch(() => {})
        ctx = undefined
        return
      }
    }
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  }
  const toggle = (hidden: boolean) => {
    mixer?.visibility(hidden)
    if (hidden) cancelVoice()
  }
  function close() {
    cancelVoice()
    setVoiceContext(undefined)
    mixer?.dispose()
    mixer = undefined
    ctx = undefined
  }
  // A back-forward cache entry may be resumed without re-mounting React.
  const onPageHide = (event: PageTransitionEvent) => (event.persisted ? toggle(true) : close())
  const onVisibility = () => toggle(document.hidden)
  const tap = (event: MouseEvent) => {
    const button = event.target instanceof Element && event.target.closest('button,summary')
    if (button && event.isTrusted && !button.closest('[data-sound-toggle]')) cue('tap')
  }
  const gestures = ['pointerdown', 'keydown', 'touchend', 'click']
  gestures.forEach((k) => document.addEventListener(k, unlock, true))
  document.addEventListener('click', tap)
  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', onPageHide)
  window.addEventListener('pageshow', onVisibility)
  return () => {
    gestures.forEach((k) => document.removeEventListener(k, unlock, true))
    document.removeEventListener('click', tap)
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pagehide', onPageHide)
    window.removeEventListener('pageshow', onVisibility)
    unwatch.forEach((stop) => stop())
    close()
  }
}

export function useCityAudio(game: Game, nextPage: string) {
  const previous = useRef(game)
  useLayoutEffect(() => {
    const switching = course !== game.course
    if (switching) cancelVoice()
    course = game.course
    page = nextPage
    mixer?.screen(course, page)
    if (page === 'Missions' || page === 'Talk') cue('mission')
    if (page === 'Kili') cue('encourage')
  }, [game.course, nextPage])
  useEffect(() => {
    const old = previous.current
    previous.current = game
    if (old === game || old.course !== game.course || nextPage === 'Progress' || !game.profileReady) return
    const reward = game.xp > old.xp
    if (game.discovered.length > old.discovered.length) cue('discover')
    if (reward) {
      const mission = game.completed.length > old.completed.length
      if (mission) cue('finish')
      cue('xp', 0.12)
      if (game.coins > old.coins) cue('coin', 0.24)
      cue(mission ? 'celebrate' : 'treat', 0.39)
      if (level(game) > level(old)) cue('level', 0.62)
    }
    if (
      reward ||
      game.history !== old.history ||
      game.discovered !== old.discovered ||
      game.words !== old.words ||
      game.activity !== old.activity
    ) {
      const prior = achievements(old)
      if (achievements(game).some((badge, i) => badge.earned && !prior[i].earned))
        cue('achievement', reward ? 0.85 : 0.19)
    }
  }, [game, nextPage])
}
