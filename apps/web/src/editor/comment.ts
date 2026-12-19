/**
 * Comment or uncomment whole lines, as Ctrl+/ does in VS Code. The phone's plain
 * editor uses this; Monaco has its own. If every non-blank line the selection
 * touches is already commented, it removes the markers. Otherwise it adds one to
 * each, at the shallowest indent, so the block stays aligned. Blank lines are left alone.
 */
export type CommentEdit = { text: string; start: number; end: number }

export function toggleLineComment(text: string, start: number, end: number, marker: string): CommentEdit {
  const from = text.lastIndexOf('\n', start - 1) + 1
  // A selection that ends at the very start of a line doesn't include that line.
  const last = end > start && text[end - 1] === '\n' ? end - 1 : end
  const stop = text.indexOf('\n', last)
  const to = stop === -1 ? text.length : stop
  const lines = text.slice(from, to).split('\n')
  const indentOf = (line: string) => line.length - line.trimStart().length
  const blank = (line: string) => line.trim() === ''
  const all = lines.every(blank)
  const commented = !all && lines.every((line) => blank(line) || line.trimStart().startsWith(marker))
  const column = Math.min(...lines.filter((line) => all || !blank(line)).map(indentOf))

  // Each edit, at an offset in the original text, as [offset, removed, inserted].
  const edits: [number, number, number][] = []
  let offset = from
  const out = lines.map((line) => {
    const at = offset
    offset += line.length + 1
    if (!all && blank(line)) return line
    if (commented) {
      const indent = indentOf(line)
      const removed = marker.length + (line[indent + marker.length] === ' ' ? 1 : 0)
      edits.push([at + indent, removed, 0])
      return line.slice(0, indent) + line.slice(indent + removed)
    }
    edits.push([at + column, 0, marker.length + 1])
    return line.slice(0, column) + marker + ' ' + line.slice(column)
  })

  // Text after an edit moves with it. A selection's start stays before a marker added where it begins.
  const move = (pos: number, sticky: boolean) => edits.reduce((moved, [at, removed, inserted]) => {
    if (pos < at || (pos === at && sticky && inserted)) return moved
    return moved + inserted - Math.min(removed, pos - at)
  }, pos)
  return { text: text.slice(0, from) + out.join('\n') + text.slice(to), start: move(start, start < end), end: move(end, false) }
}
