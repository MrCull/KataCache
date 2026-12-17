// Correct but O(n²): for each meeting's start, counts the meetings running at that moment.
// The scaling note must flag it.
export function minimumRooms(meetings) {
  let rooms = 0
  for (const [start] of meetings) {
    let running = 0
    for (const [s, e] of meetings) if (s <= start && start < e) running++
    rooms = Math.max(rooms, running)
  }
  return rooms
}
