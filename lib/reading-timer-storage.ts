export function readingTimerKey(userId: string) {
  return 'ilgoitda.timer.' + userId
}

export function isReadingTimerRunning(userId: string) {
  try {
    const timer = JSON.parse(localStorage.getItem(readingTimerKey(userId)) ?? 'null')
    return typeof timer?.started === 'number' && Number.isFinite(timer.started)
  } catch {
    return false
  }
}
