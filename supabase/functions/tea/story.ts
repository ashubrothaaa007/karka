import type { Course } from './languages.ts'
import { missionsFor, type Line, type Mission, type Turn } from './missions.ts'
import { stories, type Phrase, type Reply } from './storyData.ts'

export type StoryPaper = {
  title: string
  lines: { native: string; roman: string; meaning: string; question?: string }[]
  question: string
  focus: number
}

export function storyOrder(course: Course) {
  const { item, quantity, slip } = stories[course]
  return { item, quantity, sugar: slip[1][2], extra: slip[2][2] }
}

export function storyPapers(course: Course): Partial<Record<number, StoryPaper>> {
  const { slip, board, transport, shopping, receiptQuestion, menu, checks } = stories[course]
  function paper(title: string, question: string, focus: number, rows: Phrase[]): StoryPaper {
    return { title, question, focus, lines: rows.map(([native, roman, meaning]) => ({ native, roman, meaning })) }
  }
  const order = paper('Order slip', 'How many drinks does the team need?', 0, slip)
  // Match the highlighted line to the kiosk shopkeeper’s spoken question.
  order.lines.forEach((row, i) => { row.question = checks[i][2] })
  return {
    4: order,
    3: paper(transport?.title ?? 'Bus ticket',
      transport?.question ?? 'Which destination should you check with the conductor?', 0, board),
    2: paper(receiptQuestion ? 'Market receipt' : 'Shopping list',
      receiptQuestion ?? 'How much of the first item do you need?', 0, shopping),
    5: paper('Today’s menu', 'Which dish will you ask about first?', 0, menu),
  }
}

export function storyLead(course: Course, index: number): string {
  return stories[course].lead[index] ?? ''
}

function line([ml, roman, en, ta = ml]: Phrase): Line {
  return { ml, roman, en, ta }
}

function exchange(goal: string, owner: Line, [reply, ...alternatives]: Reply, tip: string): Turn {
  return { goal, owner, reply: line(reply), alternatives, tip }
}

// The city and the tutor read the same script. Keep the original mission IDs,
// locations and rewards. The new directions turn comes after the old finale,
// so an existing checkpoint still refers to the same question.
export function storyMission(course: Course, index: number): Mission {
  const base = missionsFor(course)[index]
  const s = stories[course]
  if (index === 1) {
    const taxi = course === 'bn' || course === 'mr'
    const place = course === 'kn' ? 'coffee shop' : course === 'te' ? 'Irani café' : 'tea shop'
    const turns = [...base.turns]
    turns[0] = exchange('Ask for a ride to the ' + place, s.greeting ? line(s.greeting) : turns[0].owner, s.ride, s.rideTip)
    if (s.fare) {
      const { offer, counter } = s.fare
      turns[1] = counter
        ? exchange(counter.goal, line(offer), counter.ask, counter.tip)
        : { ...turns[1], owner: line(offer), goal: 'Ask to use the meter instead of the flat fare' }
    }
    if (s.ridePrompt) {
      const [step, prompt] = s.ridePrompt
      turns[step] = { ...turns[step], owner: line(prompt) }
    }
    return {
      ...base, turns, title: taxi ? 'Your First Taxi Ride' : 'Your First Auto Ride',
      objective: 'Ask for a ride to the ' + place + ' and negotiate the fare.',
      personality: s.driver ?? base.personality,
      goodbye: s.rideExit ? line(s.rideExit) : base.goodbye,
    }
  }
  if (index === 4 || index === 0) {
    const [drink, sugar, extra] = s.slip
    const order = [drink, sugar, extra].map(p => p[2]).join(', ')
    const details = 'The team’s written order requires ' + order + '. The drink count matters. Accept equivalent local expressions.'
    if (index === 4) {
      const turns = s.checks.map((prompt, i) => {
        const [spoken, ...variants] = s.answers[i]
        const [native, roman] = s.slip[i]
        return exchange(
          ['Tell them the drink and quantity', 'Explain how sweet to make the drinks', 'Name the snack and quantity'][i],
          line(prompt), [spoken, native, roman, ...variants], s.tips[i],
        )
      })
      return {
        ...base, turns, title: 'The Missing Order', goodbye: line(s.thanks),
        role: course === 'bn' ? 'Tram stop kiosk shopkeeper' : 'Station kiosk shopkeeper',
        objective: 'Read the slip and tell the shopkeeper the order.',
        personality: s.guide + ' ' + details,
      }
    }
    const price = base.turns[2]
    const [drinkReply, ...drinkVariants] = s.answers[0]
    const [sugarReply, ...sugarVariants] = s.answers[1]
    const [amount, pay, ...other] = s.bill
    return {
      ...base, title: 'Speak Like a Local',
      personality: s.seller + ' ' + details + ' The full bill including the snack is ' + amount[2],
      objective: 'Order the drinks for the team, confirm the sweetness, ask the total and pay.',
      turns: [
        exchange('Order the right number of drinks', line(s.countCheck),
          [s.request, drink[0], drink[1], drinkReply[0], drinkReply[1], ...drinkVariants, ...s.counts], s.tips[0]),
        exchange('Confirm the sugar preference from the slip', line(s.sugarCheck),
          [s.preference, sugar[0], sugar[1], sugarReply[0], sugarReply[1], ...sugarVariants], s.tips[1]),
        { ...price, goal: 'Ask how much you owe', owner: line(s.packed) },
        exchange('Pay the full bill and say thanks', line(amount), [pay, ...other], 'Match the total you heard and thank the person at the counter.'),
      ],
    }
  }
  if (index === 3) {
    const [first, ...rest] = base.turns
    const timetable = s.transport?.title === 'Bus timetable'
    return {
      ...base, title: 'The Bus Ticket',
      personality: base.personality + ' The printed ' + (timetable ? 'timetable' : 'ticket') + ' shows '
        + s.board.map(row => row[2]).join(', ') + '.',
      turns: [{ ...first, goal: 'Ask about the bus to the destination on the ' +
        (timetable ? 'timetable' : 'ticket') }, ...rest],
    }
  }
  if (index === 2) {
    const title = 'The Local Market'
    const personality = base.personality + ' The customer has a ' + (s.receiptQuestion ? 'previous receipt' : 'shopping list')
      + ' showing ' + s.shopping.map(row => row[2]).join(', ') + '.'
    if (!s.market) return { ...base, title, personality }
    const [first, second, third] = base.turns
    return {
      ...base, title, personality, objective: s.market.objective,
      turns: [
        exchange(s.market.goal, first.owner, s.market.ask, s.market.tip),
        { ...second, owner: line(s.market.price) }, third,
      ],
    }
  }
  if (index === 5) {
    const [first, ...rest] = base.turns
    const { prompt, goal, ask, tip, answer } = s.directions
    const opening = s.meal ? exchange(s.meal.goal, first.owner, s.meal.ask, s.meal.tip) : first
    return {
      ...base, title: 'A Day on Your Own',
      objective: 'Order from the menu, answer follow-up questions and ask for directions.',
      personality: base.personality + ' The menu includes ' + s.menu.map(row => row[2]).join(', ')
        + '. Give directions only after the customer asks.',
      turns: [opening, ...rest, exchange(goal, line(prompt), ask, tip)],
      goodbye: line(answer),
    }
  }
  return base
}
