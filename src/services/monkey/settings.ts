import { ref, Ref, toRaw, watch } from 'vue'

import { browser } from '#imports'
import log from '@/services/logger/debugLogger'

export const name = 'monkeySettings'

export type SearchMode = 'direct' | 'search-engines-first'

export type Settings = {
  enabled: boolean
  /** Direct preserves the original server-owned queue behavior for existing installs. */
  searchMode: SearchMode
  adapterURL: string
  token: string
}

export const defaultSettings: Settings = {
  enabled: false,
  searchMode: 'direct',
  adapterURL: '',
  token: '',
}

export const get = async (): Promise<Settings> => {
  try {
    const settings = await browser.storage.local.get({ [name]: defaultSettings })
    return { ...defaultSettings, ...(settings[name] as Partial<Settings>) }
  } catch (e) {
    const error = e instanceof Error ? e : new Error(String(e))
    log.error('Failed to get local Monkey settings', error)
    return { ...defaultSettings }
  }
}

export const set = async (settings: Settings): Promise<void> => {
  try {
    await browser.storage.local.set({ [name]: toRaw(settings) })
  } catch (e) {
    const error = e instanceof Error ? e : new Error(String(e))
    log.error('Failed to save local Monkey settings', error)
  }
}

export const use = async (): Promise<Ref<Settings>> => {
  const settingsRef = ref(await get()) as Ref<Settings>
  let updatingFromStorage = false
  browser.storage.local.onChanged.addListener((changes) => {
    const change = changes[name]
    if (!change) return
    updatingFromStorage = true
    settingsRef.value = { ...defaultSettings, ...(change.newValue as Partial<Settings>) }
    updatingFromStorage = false
  })
  watch(settingsRef, async (value) => {
    if (!updatingFromStorage) await set(value)
  }, { deep: true, flush: 'sync' })
  return settingsRef
}
