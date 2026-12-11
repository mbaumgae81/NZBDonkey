export type MonkeyLinkMetadata = {
  g: string
  d: string
}

export const shouldUseMonkey = (enabled: boolean, metadata: MonkeyLinkMetadata): boolean => {
  if (!enabled) return false
  if (!metadata.g || !metadata.d) throw new Error('Monkey requires NZBLNK parameters g and d')
  return true
}
