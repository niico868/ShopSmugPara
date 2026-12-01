import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Todo } from '../types'

const PANE = 'smugpara-dock'
const TITLE = 'Smug Para dock'

const todos = atom({ plugin: 'smugpara-dock', key: 'todos' } as const, [], { shape: 'todos-1' })
// Bumped every minute so the countdown redraws.
const tick = atom({ plugin: 'smugpara-dock', key: 'tick' } as const, 0)

// The weekly cargo run, in Trinidad time (UTC-4), same as src/lib/dropSchedule.ts on the site.
const HOUR = 60 * 60 * 1000
const WEEK = 7 * 24 * HOUR
const FIRST_LANDING = Date.UTC(2026, 10, 11, 16, 0, 0) // Wed 11 Nov 2026, 12pm TT
const LAST_LANDING = Date.UTC(2026, 11, 23, 16, 0, 0) // Wed 23 Dec 2026, 12pm TT
const LAST_CLOSE = Date.UTC(2026, 11, 25, 3, 59, 59) // Thu 24 Dec 2026, 11:59pm TT

const two = (n: number) => String(n).padStart(2, '0')

function left(ms: number): string {
  const mins = Math.max(0, Math.floor(ms / 60000))
  const d = Math.floor(mins / 1440)
  const h = Math.floor((mins % 1440) / 60)
  const m = mins % 60
  return d > 0 ? `${d}d ${h}h ${m}m` : `${h}h ${m}m`
}

type Dock = { lines: string[] }

export function dock(now: number): Dock {
  if (now < FIRST_LANDING) return { lines: ['The cargo run has not started yet.', `Cargo 01 lands in ${left(FIRST_LANDING - now)}.`] }
  if (now > LAST_CLOSE) return { lines: ['The cargo run is over for this year.', 'Faith Rewards The Brave.'] }

  const n = Math.floor((now - FIRST_LANDING) / WEEK) + 1
  const landed = FIRST_LANDING + (n - 1) * WEEK
  const lines = [`On the dock: Cargo ${two(n)}`]

  // The cargo before this one sells until 11:59pm on the day this one landed.
  const prevClose = landed + 12 * HOUR - 1000
  if (n > 1 && now < prevClose) lines.push(`Cargo ${two(n - 1)} leaves the dock in ${left(prevClose - now)}`)

  if (landed >= LAST_LANDING) {
    lines.push(`Last cargo of the year. Leaves Christmas Eve 11:59pm, in ${left(LAST_CLOSE - now)}`)
  } else {
    const next = landed + WEEK
    lines.push(`Cargo ${two(n + 1)} lands Wed 12pm, in ${left(next - now)}`)
    lines.push(`Cargo ${two(n)} leaves Wed 11:59pm, in ${left(next + 12 * HOUR - 1000 - now)}`)
  }
  return { lines }
}

// The steps of a weekly drop, added to the dock's to-do by /newdrop.
const DROP_STEPS = [
  'Photos: front + back, white studio flat-lay, 4:5',
  'Name, price (TTD), colours and sizes confirmed',
  'Product added on a branch + pull request opened',
  'Preview checked on phone and desktop',
  'Pull request merged (site deploys)',
  'Go-live SQL run in Supabase',
  'Announce: Instagram, WhatsApp group, top banner',
]

function kickoff(name: string): string {
  return [
    `Start a new Smug Para drop${name ? ` called "${name}"` : ''} (the /newdrop kickoff).`,
    '',
    'Follow the repo CLAUDE.md rules (shop facts, go-live SQL, previews). Then:',
    '1. Ask me, as short multiple-choice questions where you can: the drop name, which cargo number and Wednesday it lands, price in TTD, tee type and colours, sizes, print colours, and whether I have photos to attach.',
    '2. Once I answer, add the product on a new branch, open a pull request, and write the re-runnable go-live SQL file (supabase/ and the next number in /mnt/project-files/go-live/).',
    '3. Save phone and desktop preview screenshots and give me a numbered "Your next steps" list with links.',
  ].join('\n')
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'dock', description: 'Open the Smug Para dock panel (cargo countdown + to-do)' })
    await $.command.register({ name: 'newdrop', description: 'Start a new Smug Para drop: adds the drop steps to the dock, then Claude asks the details' })
    await $.command.register({ name: 'todo', description: 'Add a shop to-do to the dock panel: /todo restock black tees' })
    $.clock.every(60_000, () => {
      void update($, tick, t => t + 1)
    })
    void $.ui.open({ id: PANE, title: TITLE })
    return next(e)
  })

  on('command.run', { command: 'dock' }, async $ => {
    await $.ui.open({ id: PANE, title: TITLE })
    return { text: 'Dock panel opened.' }
  })

  on('command.run', { command: 'newdrop' }, async ($, e) => {
    const name = e.args.trim()
    const tag = name ? `[${name}] ` : ''
    const stamp = Date.now()
    await update($, todos, list => [
      ...list,
      ...DROP_STEPS.map((step, i) => ({ id: `d${stamp}-${i}`, text: tag + step, isDone: false })),
    ])
    await $.ui.open({ id: PANE, title: TITLE })
    void $.prompt.submit({ text: kickoff(name) })
    return { text: `New drop${name ? ` "${name}"` : ''}: ${DROP_STEPS.length} steps added to the dock. Claude will ask the details next.`, isTextDisplayOnly: true }
  })

  on('command.run', { command: 'todo' }, async ($, e) => {
    const text = e.args.trim()
    if (text === '') return { text: 'Type the task after it, like: /todo restock black tees' }
    await update($, todos, list => [...list, { id: `t${Date.now()}`, text, isDone: false }])
    await $.ui.open({ id: PANE, title: TITLE })
    return { text: `Added to the dock: ${text}` }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Input } = $.ui.resolve(e)
    await read($, tick)
    const now = await $.clock.now()
    const list = await read($, todos)
    const open = list.filter(t => !t.isDone)
    const done = list.filter(t => t.isDone)

    const add = (value: string) => {
      const text = value.trim()
      if (text === '') return
      void update($, todos, l => [...l, { id: `t${Date.now()}`, text, isDone: false }])
    }
    const toggle = (id: string) => {
      void update($, todos, l => l.map(t => (t.id === id ? { ...t, isDone: !t.isDone } : t)))
    }
    const clearDone = () => {
      void update($, todos, l => l.filter(t => !t.isDone))
    }

    return (
      <Box flexDirection="column" gap={1}>
        <Box flexDirection="column">
          <Text bold>Cargo countdown (Trinidad time)</Text>
          {dock(now).lines.map((line, i) => (i === 0 ? <Text bold>{line}</Text> : <Text>{line}</Text>))}
        </Box>
        <Box flexDirection="column">
          <Text bold>To-do</Text>
          {list.length === 0 && <Text dimColor>Nothing yet. Add one below.</Text>}
          {open.map((t: Todo) => (
            <Button key={`todo-${t.id}`} onPress={() => toggle(t.id)}>○ {t.text}</Button>
          ))}
          {done.map((t: Todo) => (
            <Button key={`todo-${t.id}`} onPress={() => toggle(t.id)}><Text dimColor>✓ {t.text}</Text></Button>
          ))}
          <Input key="todo-new" placeholder="Add a task, then Enter" submitLabel="add" value="" onSubmit={add} />
          {done.length > 0 && <Button key="todo-clear" onPress={clearDone}>Clear finished</Button>}
        </Box>
      </Box>
    )
  })
}
