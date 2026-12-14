export function minimumRooms(meetings: number[][]): number {
  const starts = meetings.map((m) => m[0]).sort((a, b) => a - b)
  const ends = meetings.map((m) => m[1]).sort((a, b) => a - b)
  let ended = 0
  let rooms = 0
  for (let i = 0; i < starts.length; i++) {
    while (ends[ended] <= starts[i]) ended++
    rooms = Math.max(rooms, i + 1 - ended)
  }
  return rooms
}
