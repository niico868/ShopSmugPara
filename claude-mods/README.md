# Smug Para Claude mods

Two small add-ons ("mods") that change how Claude looks and works for the Smug Para shop.
They do not touch the website: merging them changes nothing on smugpara.com.

| Mod | What it does |
|---|---|
| `smugpara-look` | Paints Claude in the shop's colours: off-white and signal red `#F34949` in light mode, a near-black "night dock" in dark mode, red bubbles for your own messages. Desktop and mobile apps only. |
| `smugpara-dock` | A **Smug Para dock** panel beside the chat: the weekly cargo countdown (Trinidad time, same schedule as `src/lib/dropSchedule.ts`) and a to-do list you tick off. Commands: `/dock` opens it, `/todo <task>` adds a task, `/newdrop <name>` adds the 7 drop steps and has Claude start the drop (questions, product PR, go-live SQL, previews). |

## Install (once)

In a Claude Code session (desktop app "Code" tab or terminal), type these at the prompt:

```
/plugin marketplace add niico868/ShopSmugPara
/plugin install smugpara-look@smugpara-mods
/plugin install smugpara-dock@smugpara-mods
```

Then run `/reload-plugins` (or start a new session).

## Update after changes

```
/plugin marketplace update smugpara-mods
/reload-plugins
```

## Turn off

`/plugin` opens the plugin manager, where each mod can be disabled or uninstalled.

## Files

Each mod is three or four small files: `.claude-plugin/plugin.json` (its name tag), `hooks/hooks.json` (what to load), `hooks/register.ts(x)` (the code) and, for the dock, `types/index.d.ts` (the shape of what it stores). `smugpara-look/hooks/make-colors.js` is the colour helper Claude's mod kit ships; leave it as is.
