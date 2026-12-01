export type Todo = { id: string; text: string; isDone: boolean }

declare module 'claude-code' {
  interface PluginState {
    'smugpara-dock': { todos: Shaped<Todo[]>; tick: number }
  }
}
