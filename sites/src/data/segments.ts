export type Segment = {
  id: string
  title: string
  description: string
  source: string
}

export const segments: Segment[] = [
  { id: 'dir', title: 'Folder', source: 'workspace.current_dir', description: 'The folder Claude is working in.' },
  { id: 'branch', title: 'Git branch', source: '.git/HEAD', description: 'The current branch, then commits ahead ↑ and behind ↓ its upstream. Long names are cut but keep the ticket ID.' },
  { id: 'model', title: 'Model', source: 'model.display_name', description: 'The model answering you.' },
  { id: 'effort', title: 'Effort', source: 'effort.level', description: 'How hard the model thinks. The two heaviest levels stand out: max is red, ultracode is purple.' },
  { id: 'context', title: 'Context', source: 'context_window.remaining_percentage', description: 'How much of the context window is used. It goes from green to red as it fills.' },
  { id: 'hours', title: '5-hour limit', source: 'rate_limits.five_hour', description: 'How much of your 5-hour limit is used, and when it resets.' },
  { id: 'week', title: 'Weekly limit', source: 'rate_limits.seven_day', description: 'How much of your weekly limit is used, and when it resets.' },
  { id: 'cost', title: 'Cost', source: 'cost.total_cost_usd', description: 'What the session would cost at API prices. On Pro and Max this is not your bill.' },
  { id: 'task', title: 'Task', source: 'todos/<session>-agent.json', description: 'The to-do Claude is working on now, when there is one.' },
]
