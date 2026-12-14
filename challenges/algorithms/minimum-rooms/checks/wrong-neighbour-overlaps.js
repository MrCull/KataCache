// Plausible mistake: counts meetings that overlap the one before, after sorting by start.
export function minimumRooms(meetings) {
  if (meetings.length === 0) return 0
  const sorted = [...meetings].sort((a, b) => a[0] - b[0])
  let rooms = 1
  for (let i = 1; i < sorted.length; i++) if (sorted[i][0] < sorted[i - 1][1]) rooms++
  return rooms
}
