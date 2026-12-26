// Draws rows with the ctxline-agents plugin itself, by calling the hook it registers.
import { register } from '../../../plugins/ctxline-agents/hooks/register'

type Agent = {
  label: string
  model: string
  effort?: string
  tokenCount: number
  contextWindowSize: number
  startTime: number
  columns?: number
}

let hook: Function
register(((_event: unknown, _filter: unknown, handler: Function) => {
  hook = handler
}) as never)

export function agentRow(agent: Agent, now: number): Promise<string> {
  const $ = { clock: { now: async () => now } }
  return hook($, { props: agent }, async (event: { props: { body: string } }) => event.props.body)
}
