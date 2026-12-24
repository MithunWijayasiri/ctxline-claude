const MINUTE = 60_000

export const agents = [
  {
    label: 'architecture-review',
    model: 'claude-opus-5-5',
    effort: 'max',
    tokenCount: 102_000,
    contextWindowSize: 200_000,
    age: 4.2 * MINUTE,
    tokensPerTick: 2600,
  },
  {
    label: 'test-coverage',
    model: 'claude-sonnet-5-6',
    effort: 'high',
    tokenCount: 72_000,
    contextWindowSize: 200_000,
    age: 1.8 * MINUTE,
    tokensPerTick: 1900,
  },
  {
    label: 'find-usages',
    model: 'claude-haiku-5-5',
    effort: undefined,
    tokenCount: 17_000,
    contextWindowSize: 200_000,
    age: 0.2 * MINUTE,
    tokensPerTick: 1200,
  },
]
