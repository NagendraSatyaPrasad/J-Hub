const bus = new EventTarget()

export function notifyChanged(channel: 'songs' | 'playlists' | 'history'): void {
  bus.dispatchEvent(new Event(channel))
}

export function subscribeChanged(channel: 'songs' | 'playlists' | 'history', callback: () => void): () => void {
  bus.addEventListener(channel, callback)
  return () => bus.removeEventListener(channel, callback)
}
