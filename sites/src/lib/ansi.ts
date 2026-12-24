// Terminal colors -> .a-* classes (src/styles/theme.css).
const CLASSES: Record<string, string> = {
  '1': 'a-bold',
  '2': 'a-dim',
  '31': 'a-red',
  '32': 'a-green',
  '33': 'a-yellow',
  '38;5;208': 'a-orange',
  '38;5;135': 'a-purple',
}

export type Run = { text: string; class: string }

export function ansiToRuns(line: string): Run[] {
  const runs: Run[] = []
  let current = ''
  // split() with a capture group alternates text and escape code.
  line.split(/\x1b\[([\d;]*)m/).forEach((part, i) => {
    if (i % 2 === 0) {
      if (part) runs.push({ text: part, class: current })
    } else if (part === '0') {
      current = ''
    } else {
      if (!CLASSES[part]) throw new Error(`No class for ANSI code ${part}`)
      current = CLASSES[part]
    }
  })
  return runs
}

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')

export function runsToHtml(runs: Run[]): string {
  return runs
    .map((run) => (run.class ? `<span class="${run.class}">${escapeHtml(run.text)}</span>` : escapeHtml(run.text)))
    .join('')
}

export const ansiToHtml = (line: string) => runsToHtml(ansiToRuns(line))
