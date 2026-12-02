import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

// Smug Para: the site's clean white and signal red by day, a dark night dock by night.
export const { theme, problems } = makeColors({
  label: 'Smug Para',
  roles: { accent: '#F34949', danger: '#c0392b', success: '#2f8f5b', warning: '#c8871a', pro: '#3b6fd8' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#f6f6f4',
        'surface-1': '#fbfbfa',
        'surface-2': '#ffffff',
        'surface-3': '#ffffff',
        'text-primary': '#1c1c1c',
        'text-secondary': '#3d3d3d',
        'text-muted': '#5e5e5e',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#121214',
        'surface-1': '#19191c',
        'surface-2': '#202024',
        'surface-3': '#27272b',
        'text-primary': '#f4f2ee',
        'text-secondary': '#cfccc6',
        'text-muted': '#a8a49d',
      },
    },
  },
})

const LOOK: ThemeSetArgs = {
  colors: theme,
  style: {
    Heading: { fontWeight: 'bold', letterSpacing: 0.5 },
    UserMessage: { backgroundColor: '#F34949', color: '#ffffff', radius: 8, paddingX: 14, paddingY: 10 },
  },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) $.ui.toast(unpainted)
    try {
      const set = await $.theme.set(LOOK)
      if (!set.isDrawn) $.ui.status(set.reason)
    } catch (error) {
      $.ui.log(String(error))
      await $.theme.set({ colors: theme })
    }
    return next(e)
  })
}
