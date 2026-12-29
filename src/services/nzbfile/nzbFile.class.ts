import { PublicPath } from 'wxt/browser'

import { analyseNzbLink, showNzbFileDialog } from './functions'
import { ValidateResults, validateNZBFile } from './validation'

import { browser, i18n } from '#imports'
import { getCategory } from '@/services/categories'
import * as general from '@/services/general'
import { handleError } from '@/services/interception'
import log from '@/services/logger/debugLogger'
import { NZBStatus, TargetStatus } from '@/services/logger/loggerDB'
import nzbLog from '@/services/logger/nzbLogger'
import * as monkey from '@/services/monkey'
import notifications from '@/services/notifications'
import * as nzbfile from '@/services/nzbfile'
import { enqueueMonkeyNzb } from '@/services/nzbfile/monkeyAdapter'
import { isAbortError, runMonkeySearchRoute } from '@/services/nzbfile/monkeyRouting'
import { NZBObject, NZB_FILE_HEADER, nzbObjectToText, textToNzbObject } from '@/services/nzbfile/nzbObject'
import { Settings as NZBFileSettings } from '@/services/nzbfile/settings'
import * as searchengines from '@/services/searchengines'
import * as nzbFileTargets from '@/services/targets'
import { getBasenameFromFilename } from '@/utils/stringUtilities'

export type NZBFileTarget = nzbFileTargets.TargetSettings & {
  selectedCategory?: string
  status?: TargetStatus
  errorMessage?: string
}

export type serializedNZBFileObject = {
  selected: boolean
  title: string
  password: string
  targets: NZBFileTarget[]
}

export class NZBFileObject {
  id?: number
  status?: NZBStatus
  selected: boolean
  nzbFile: NZBObject
  filename: string
  header: string
  title: string
  password: string
  filepath: string
  targets: NZBFileTarget[]
  source: string
  isFromArchive: boolean = false
  searchEngine?: string
  downloadURL?: string
  nzblnk?: string
  settings?: NZBFileSettings
  errorMessage?: string
  log: (nzbFile: NZBFileObject) => Promise<number>

  constructor() {
    this.selected = true
    this.nzbFile = {} as NZBObject
    this.filename = ''
    this.header = ''
    this.title = ''
    this.password = ''
    this.filepath = ''
    this.targets = []
    this.source = ''
    this.log = nzbLog.log
  }

  async init(): Promise<NZBFileObject> {
    log.info(`inititating nzbFileObject`)
    this.status = 'initiated'
    this.settings = await nzbfile.getSettings()
    this.id = await this.log(this)
    log.info(`initiating nzbFileObject with id ${this.id} completed`)
    return this
  }

  async addNzbFile(
    nzbTextFile: string,
    filename: string,
    source: string,
    targets: NZBFileTarget[] = []
  ): Promise<void> {
    try {
      if (!this.status) await this.init()
      this.filename = filename
      this.setDefaultsFromFilename()
      this.source = source
      this.targets = targets.length > 0 ? targets : await nzbFileTargets.getTargets()
      this.status = 'fetched'
      this.nzbFile = textToNzbObject(nzbTextFile)
      this.extractMetaInformation()
      await this.log(this)
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e))
      handleError(error, [this])
      await this.log(this)
      this.dispose()
      throw error
    }
  }

  private extractMetaInformation(): void {
    const metas = this.nzbFile.head?.meta
    if (!metas) return

    metas.forEach((meta) => {
      if (meta.type === 'title' && !this.title) this.title = meta['#text']
      if (meta.type === 'password' && !this.password) this.password = meta['#text']
    })
  }

  private setDefaultsFromFilename(): void {
    if (this.filename) {
      const basename = getBasenameFromFilename(this.filename)
      const [, title, password] = /^(.*?)(?:{{(.*?)}})?$/.exec(basename) || []
      if (!this.title && title) this.title = title
      if (!this.password && password) this.password = password
    }
  }

  async processNzblnk(nzblnk: string, source: string, targets: NZBFileTarget[] = []): Promise<void> {
    try {
      if (!this.status) await this.init()
      const { h, t, p } = analyseNzbLink(nzblnk)
      Object.assign(this, { header: h, title: t, password: p, source, nzblnk })
      const monkeySettings = await monkey.getSettings()
      const searchOutcome = await runMonkeySearchRoute(
        monkeySettings.enabled,
        monkeySettings.searchMode,
        async () => {
          this.targets = targets.length > 0 ? targets : await nzbFileTargets.getTargets()
          return await this.search()
        },
        async () => await this.searchMonkey(monkeySettings)
      )
      if (searchOutcome === 'monkey' || searchOutcome === 'found') return
      if (searchOutcome === 'no-engines') {
        browser.tabs.create({ url: browser.runtime.getURL('/nzbdonkey.html#NOACTIVEENGINE' as PublicPath) })
        throw new Error(i18n.t('errors.noActiveSearchEngines'))
      }
      throw new Error(i18n.t('errors.noSearchResults'))
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e))
      if (isAbortError(error)) throw error
      this.error(i18n.t('errors.errorWhileProcessingNzblnk', [error.message]))
    }
  }

  /** A rejected engine result means no usable NZB; an aborted request remains cancellation. */
  private async search(): Promise<'found' | 'no-engines' | 'no-results'> {
    if (!this.status) await this.init()
    const searchEnginesSettings = await searchengines.getSettings()
    const engines = searchEnginesSettings.engines.filter((engine) => engine.isActive)
    if (engines.length === 0) return 'no-engines'

    notifications.info(i18n.t('nzbsearch.searching', [this.header]))
    const searches = engines.map((engine) => async (): Promise<{ nzbFile: NZBObject; engine: string }> => {
      try {
        const metadata = this.nzblnk ? analyseNzbLink(this.nzblnk) : { g: '', d: '' }
        const nzbFile =
          engine.type === 'nzbKingEngine'
            ? await searchengines.nzbKingEngine.getNZB(this.header, engine, { group: metadata.g, date: metadata.d })
            : await searchengines[engine.type].getNZB(this.header, engine)
        if (!this.settings) this.settings = await nzbfile.getSettings()
        if (this.settings.fileCheck || this.settings.segmentCheck) {
          const validation = await this.validate(nzbFile)
          if (!validation.complete) throw validation.error
        }
        return { nzbFile, engine: engine.name }
      } catch (e) {
        if (isAbortError(e)) throw e
        const error = e instanceof Error ? e : new Error(String(e))
        log.warn(`the result from "${engine.name}" was rejected for the following reason: ${error.message}`)
        throw error
      }
    })

    try {
      let result: { nzbFile: NZBObject; engine: string }
      if (searchEnginesSettings.searchOrder === 'sequential') {
        let lastError: unknown
        for (const search of searches) {
          try {
            result = await search()
            this.nzbFile = result.nzbFile
            this.searchEngine = result.engine
            await this.processResult()
            return 'found'
          } catch (e) {
            if (isAbortError(e)) throw e
            lastError = e
          }
        }
        void lastError
        return 'no-results'
      }

      result = await Promise.any(searches.map(async (search) => await search()))
      this.nzbFile = result.nzbFile
      this.searchEngine = result.engine
      await this.processResult()
      return 'found'
    } catch (e) {
      if (isAbortError(e)) throw e
      if (e instanceof AggregateError && e.errors.some(isAbortError)) throw e.errors.find(isAbortError)
      return 'no-results'
    }
  }

  private async searchMonkey(settings: monkey.Settings): Promise<void> {
    const accepted = await enqueueMonkeyNzb(this.nzblnk || '', settings)
    this.searchEngine = 'NZB Monkey queue'
    this.status = 'queued'
    this.errorMessage = accepted.duplicate
      ? i18n.t('nzbsearch.monkeyQueuedDuplicate', [accepted.state])
      : i18n.t('nzbsearch.monkeyQueued', [accepted.state])
    await this.log(this)
    log.info(this.errorMessage)
    if (!this.isFromArchive) notifications.success(this.errorMessage)
    this.dispose()
  }

  private async processResult(): Promise<void> {
    this.status = 'fetched'
    await this.log(this)
    const settings = await general.getSettings()
    if (settings.catchLinksShowDialog) {
      try {
        const nzbFiles = await showNzbFileDialog(this)
        nzbFiles.forEach((nzbFile) => void nzbFile.process())
      } catch (e) {
        const error = e instanceof Error ? e : new Error(String(e))
        this.error(i18n.t('errors.errorWhileProcessing', [error.message]))
      }
    } else {
      await this.process()
    }
  }

  async process(): Promise<void> {
    try {
      if (!this.selected) {
        log.info(`skipping NZB file "${this.title}"`)
        this.status = 'warn'
        this.errorMessage = i18n.t('errors.skippedByUser')
        this.targets.map((target) => {
          target.status = 'inactive'
        })
        this.log(this)
        return
      }
      if (!this.settings) this.settings = await nzbfile.getSettings()
      if (this.settings.processTitle) this.formatTitle()
      if (this.settings.addTitle) this.addTitleToMeta()
      if (this.settings.addPassword) this.addPasswordToMeta()
      if (this.settings.filesToBeRemoved.length > 0) this.removeFiles()
      await this.sendToTargets()
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e))
      this.error(i18n.t('errors.errorWhileProcessing', [error.message]))
    }
  }

  async validate(nzbFile: NZBObject = this.nzbFile): Promise<ValidateResults> {
    if (!this.settings) this.settings = await nzbfile.getSettings()
    return validateNZBFile(nzbFile, this.settings)
  }

  async sendToTargets(): Promise<void> {
    try {
      if (this.targets.length === 0) this.targets = (await nzbFileTargets.getTargets()) as NZBFileTarget[]
      if (this.targets.filter((target) => target.isActive).length === 0) {
        browser.tabs.create({ url: browser.runtime.getURL('/nzbdonkey.html#NOACTIVETARGET' as PublicPath) })
        throw new Error(i18n.t('errors.noActiveTargets'))
      }
      const pushPromises: (() => Promise<void>)[] = []
      for (let i = 0; i < this.targets.length; i++) {
        if (!this.targets[i].isActive) continue
        const pushPromise = async (): Promise<void> => {
          try {
            if (this.targets[i].categories.useCategories && this.targets[i].selectedCategory === undefined) {
              this.targets[i].selectedCategory = await getCategory(this.targets[i].categories, this.title)
            }
            await nzbFileTargets[this.targets[i].type].push(this, this.targets[i])
            this.targets[i].status = 'success'
            this.log(this)
          } catch (e) {
            const error = e instanceof Error ? e : new Error(String(e))
            this.targets[i].errorMessage = error.message
            this.targets[i].status = 'error'
            this.status = 'warn'
            this.log(this)
          }
        }
        pushPromises.push(pushPromise)
      }
      await Promise.allSettled(pushPromises.map((promise) => promise()))
      if (this.targets.filter((target) => target.status === 'success').length === 0) {
        throw new Error(i18n.t('errors.pushingToAllTargetsFailed'))
      } else if (this.targets.filter((target) => target.status === 'error').length > 0) {
        this.warn(i18n.t('errors.errorWhilePushingToTarget'))
      } else {
        this.success()
      }
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e))
      this.error(i18n.t('errors.errorWhileProcessing', [error.message]))
    }
  }

  addMetaInformation(type: string, text: string): void {
    if (!this.nzbFile.head) this.nzbFile.head = { meta: [] }
    const meta = this.nzbFile.head.meta || []
    const existingMeta = meta.find((meta) => meta.type === type)
    if (existingMeta) existingMeta['#text'] = text
    else meta.push({ type, '#text': text })
    this.nzbFile.head.meta = meta
  }

  addPasswordToMeta(password: string = this.password): void {
    if (password) {
      this.addMetaInformation('password', password)
      this.password = password
    }
  }

  addTitleToMeta(title: string = this.title): void {
    if (title) {
      this.addMetaInformation('title', title)
      this.title = title
    }
  }

  removeFiles(): void {
    if (!this.nzbFile.head) this.nzbFile.head = { meta: [] }
    const comments = this.nzbFile['#comment'] || []
    this.nzbFile.file = this.nzbFile.file.filter((file) => {
      const filename = file.subject.match(/"(.+?)"/)?.[1] || file.subject
      const keep = !this.settings?.filesToBeRemoved.some((fileToBeRemoved) => filename.includes(fileToBeRemoved))
      if (!keep) {
        log.info(`removing file "${filename}" from NZB file`)
        comments.push(` file '${file.subject}' removed by NZBDonkey `)
      }
      return keep
    })
    this.nzbFile['#comment'] = comments
  }

  formatTitle(): string {
    switch (this.settings?.processTitleType) {
      case 'spaces':
        this.title = this.title.replaceAll('.', ' ')
        break
      case 'dots':
        this.title = this.title.replaceAll(' ', '.')
        break
    }
    return this.title
  }

  getFilename(): string {
    const filename = this.title != '' ? this.title + '.nzb' : this.filename != '' ? this.filename : ''
    if (filename === '') throw new Error(i18n.t('errors.noFilename'))
    return filename.replace(/[/\\?%*:|"<>\r\n\t\0\v\f\u200B]/g, '')
  }

  getFilenameWithPassword(): string {
    const filename = this.getFilename()
    if (!this.password) return filename
    const basename: string = getBasenameFromFilename(filename)
    if (/[/\\?*:|"<>]/g.test(this.password)) {
      log.warn('The Password does contain invalid characters and cannot be included in the filename')
      return basename + '_ERR_INV_CHAR_IN_PW' + '.nzb'
    }
    return basename + '{{' + this.password + '}}' + '.nzb'
  }

  getAsTextFile(format: boolean = true, indentBy: number = 4): string {
    let nzbFile = NZB_FILE_HEADER
    nzbFile += nzbObjectToText({ head: this.nzbFile.head }, format, indentBy)
    nzbFile += nzbObjectToText({ '#comment': this.nzbFile['#comment'] }, format, indentBy)
    nzbFile += nzbObjectToText({ file: this.nzbFile.file }, format, indentBy)
    nzbFile += '</nzb>'
    return nzbFile
  }

  warn(error: string): void {
    this.errorMessage = error
    this.status = 'warn'
    this.log(this).then(() => {
      this.dispose()
    })
    log.warn(error)
    if (!this.isFromArchive) notifications.error(error)
  }

  success(): void {
    this.status = 'success'
    this.log(this).then(() => {
      this.dispose()
    })
    let successMessage = ''
    if (this.header !== '') successMessage = i18n.t('nzbsearch.success', [this.header])
    else if (this.filename !== '') successMessage = i18n.t('interception.success', [this.filename])
    log.info(successMessage)
    if (!this.isFromArchive) notifications.success(successMessage)
  }

  error(error: string): void {
    this.errorMessage = error
    this.status = 'error'
    this.log(this).then(() => {
      this.dispose()
    })
    log.error(error)
    if (!this.isFromArchive) notifications.error(error)
  }

  dispose(): void {
    // Break references to help GC
    this.nzbFile = {} as NZBObject
    this.targets = []
    this.settings = undefined
    this.log = async () => -1
  }
}
