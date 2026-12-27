import type { Course } from '../destinations'

// A public build uses only the reviewed bilingual text. Do not import the
// private WAV files here, even inside a conditional, as Vite can emit them.
const directory = import.meta.env.KARKA_WELCOME_DIR

type Cue = readonly [startSeconds: number, text: string]
type Track = { url: string; cues: readonly Cue[] }
export type Welcome = {
  seconds: number
  english: Track
  local: Track
  credit: string
  prompts: Partial<Record<number, string>>
}

// Only register supplied, reviewed pairs. These are asset URLs, never film
// dubs or provider requests. Cue starts follow the pauses in each WAV.
export const welcomes: Partial<Record<Course, Welcome>> = {
  ta: {
    seconds: 17.568,
    english: {
      url: directory ? directory + 'chennai-intro-en.wav' : '',
      cues: [
        [0, 'Welcome to Chennai!'],
        [1.74, 'I am Kili, your little language companion.'],
        [5.44, 'Today we are going on an adventure through the streets of Chennai.'],
        [10.40, 'Let’s find an auto, visit a tea shop'],
        [13.43, 'and learn to speak Tamil together.'],
        [15.99, 'Ready? Let’s go!'],
      ],
    },
    local: {
      url: directory ? directory + 'chennai-intro-ta.wav' : '',
      cues: [
        [0, 'சென்னைக்கு வரவேற்கிறேன்!'],
        [2.38, 'நான் கிளி, உங்கள் குட்டி மொழித் தோழி.'],
        [5.64, 'இன்று நாம் சென்னைத் தெருக்களில் ஒரு சாகசப் பயணம் போகப் போகிறோம்.'],
        [10.47, 'ஒரு ஆட்டோ பிடித்து, தேநீர் கடைக்குப் போய்,'],
        [13.50, 'ஒன்றாகத் தமிழ் பேசக் கற்போம்.'],
        [15.89, 'தயாரா? போகலாம்!'],
      ],
    },
    credit: 'Tamil dub · Sarvam Content Studio',
    prompts: {
      0: 'Listen for தேநீர் (tea). At the stall you’ll also hear டீ.',
      1: 'Listen for ஆட்டோ (auto). Where does Kili want to go?',
    },
  },
}

export function welcomeCaption(track: Track, seconds: number) {
  let index = 0
  while (index + 1 < track.cues.length && seconds >= track.cues[index + 1][0]) index++
  return track.cues[index][1]
}
