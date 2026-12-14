// Another correct approach: sweep +1/-1 events, ends before starts at the same time.
export function minimumRooms(meetings) {
  const events = []
  for (const [start, end] of meetings) events.push([start, 1], [end, -1])
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  let running = 0
  let rooms = 0
  for (const [, change] of events) {
    running += change
    rooms = Math.max(rooms, running)
  }
  return rooms
}
