<script setup lang="ts">
import { Button, Fieldset, InputText, Select, ToggleSwitch } from 'primevue'
import { useConfirm } from 'primevue/useconfirm'
import { Ref, ref } from 'vue'

import { i18n } from '#i18n'
import TagInput from '@/components/inputs/tagInput.vue'
import LogDialog from '@/components/logger/logDialog.vue'
import { Settings as GeneralSettings, useSettings as useGeneralSettings } from '@/services/general'
import { Settings as MonkeySettings, useSettings as useMonkeySettings } from '@/services/monkey'
import debugLogger from '@/services/logger/debugLogger'
import nzbLogger from '@/services/logger/nzbLogger'

const settings: Ref<GeneralSettings> = await useGeneralSettings()
const monkeySettings: Ref<MonkeySettings> = await useMonkeySettings()
const monkeySearchModeOptions = [
  { value: 'direct', label: i18n.t('settings.general.monkey.searchMode.direct') },
  { value: 'search-engines-first', label: i18n.t('settings.general.monkey.searchMode.searchEnginesFirst') },
]

const logType = ref('')

const notificationValues = [0, 1, 2, 3]
const notificationNames = [
  i18n.t('settings.general.notifications.showAll'),
  i18n.t('settings.general.notifications.showSuccess'),
  i18n.t('settings.general.notifications.showError'),
  i18n.t('settings.general.notifications.showNothing'),
]

const exportCSV = (logType: 'nzb' | 'debug') => {
  if (logType === 'debug') debugLogger.download()
  if (logType === 'nzb') nzbLogger.download()
}

const confirm = useConfirm()
const confirmDelete = (logType: 'nzb' | 'debug'): void => {
  const message =
    logType === 'nzb'
      ? i18n.t('logger.nzbLog.confirmDeleteNzblog.message')
      : i18n.t('logger.debugLog.confirmDeleteDebuglog.message')
  const header =
    logType === 'nzb'
      ? i18n.t('logger.nzbLog.confirmDeleteNzblog.header')
      : i18n.t('logger.debugLog.confirmDeleteDebuglog.header')
  confirm.require({
    message: message,
    header: header,
    icon: 'pi pi-exclamation-triangle',
    rejectProps: {
      label: i18n.t('common.cancel'),
      severity: 'secondary',
      outlined: true,
    },
    acceptProps: {
      label: i18n.t('common.delete'),
      severity: 'danger',
    },
    accept: async () => {
      if (logType === 'debug') debugLogger.clear()
      if (logType === 'nzb') nzbLogger.clear()
    },
    reject: () => {
      // void
    },
  })
}
</script>

<template>
  <div class="mb-4">
    <Fieldset :legend="i18n.t('settings.general.catchLinks.title')">
      <div class="flex items-center">
        <ToggleSwitch v-model="settings.catchLinks" />
        <label class="label-text pl-4">
          {{ i18n.t('settings.general.catchLinks.description') }}
        </label>
      </div>
    </Fieldset>
  </div>
  <div class="mb-4">
    <Fieldset :legend="i18n.t('settings.general.monkey.title')">
      <div class="flex items-center mb-4">
        <ToggleSwitch v-model="monkeySettings.enabled" />
        <label class="label-text pl-4">{{ i18n.t('settings.general.monkey.enabled') }}</label>
      </div>
      <p class="label-text mb-4">{{ i18n.t('settings.general.monkey.description') }}</p>
      <div class="flex flex-col gap-2">
        <label for="monkey-search-mode">{{ i18n.t('settings.general.monkey.searchMode.label') }}</label>
        <Select
          id="monkey-search-mode"
          v-model="monkeySettings.searchMode"
          :options="monkeySearchModeOptions"
          option-label="label"
          option-value="value"
        />
        <p class="label-text">{{ i18n.t('settings.general.monkey.searchMode.description') }}</p>
        <label for="monkey-url">{{ i18n.t('settings.general.monkey.url') }}</label>
        <InputText id="monkey-url" v-model="monkeySettings.adapterURL" autocomplete="url" placeholder="https://nzb-monkey.example" />
        <label for="monkey-token">{{ i18n.t('settings.general.monkey.token') }}</label>
        <InputText
          id="monkey-token"
          v-model="monkeySettings.token"
          type="password"
          autocomplete="off"
          :placeholder="i18n.t('settings.general.monkey.tokenPlaceholder')"
        />
      </div>
    </Fieldset>
  </div>
  <div class="mb-4">
    <Fieldset :legend="i18n.t('settings.general.showNzbDialog.title')">
      <div class="flex items-center mt-4">
        <ToggleSwitch v-model="settings.catchLinksShowDialog" />
        <label class="label-text pl-4">
          {{ i18n.t('settings.general.showNzbDialog.description') }}
        </label>
      </div>
    </Fieldset>
  </div>
  <div class="mb-4">
    <div class="mb-4">
      <Fieldset :legend="i18n.t('settings.general.notifications.title')" class="flex align-middle">
        <div class="flex items-center">
          <Select
            v-model="settings.notifications"
            :options="notificationValues"
            option-label="name"
            class="w-full md:w-56 m-0 p-0"
          >
            <template #value="slotProps">
              <div v-if="notificationValues.includes(slotProps.value)" class="flex items-center">
                <div>
                  {{ notificationNames[slotProps.value] }}
                </div>
              </div>
              <span v-else>
                {{ slotProps.placeholder }}
              </span>
            </template>
            <template #option="slotProps">
              <div class="flex items-center">
                <div>{{ notificationNames[slotProps.index] }}</div>
              </div>
            </template>
          </Select>
          <label class="label-text pl-4">
            {{ i18n.t('settings.general.notifications.description') }}
          </label>
        </div>
      </Fieldset>
    </div>
    <div class="mb-4">
      <Fieldset :legend="i18n.t('settings.general.selectText.searchKeyTitle')" class="flex align-middle">
        <div class="flex items-center taginput">
          <label class="label-text font-bold min-w-20 max-w-20 w-20 mr-4">
            {{ i18n.t('common.title') }}
          </label>
          <TagInput
            v-model="settings.textSelection.title"
            :placeholder="i18n.t('settings.general.selectText.enterSearchKey')"
            tag-bg-color="var(--p-primary-400)"
            tag-text-color="var(--p-primary-contrast-color)"
          />
        </div>
        <div class="flex items-center taginput">
          <label class="label-text font-bold min-w-20 max-w-20 w-20 mr-4">
            {{ i18n.t('common.header') }}
          </label>
          <TagInput
            v-model="settings.textSelection.header"
            :placeholder="i18n.t('settings.general.selectText.enterSearchKey')"
            tag-bg-color="var(--p-primary-400)"
            tag-text-color="var(--p-primary-contrast-color)"
          />
        </div>
        <div class="flex items-center taginput">
          <label class="label-text font-bold min-w-20 max-w-20 w-20 mr-4">
            {{ i18n.t('common.password') }}
          </label>
          <TagInput
            v-model="settings.textSelection.password"
            :placeholder="i18n.t('settings.general.selectText.enterSearchKey')"
            tag-bg-color="var(--p-primary-400)"
            tag-text-color="var(--p-primary-contrast-color)"
          />
        </div>
      </Fieldset>
    </div>
    <div class="mb-4"></div>
    <Fieldset :legend="i18n.t('menu.logger.nzbLog.title')" class="flex align-middle">
      <div class="flex items-center">
        <ToggleSwitch v-model="settings.nzbLog" />
        <label class="label-text pl-4">
          {{ i18n.t('settings.general.logs.nzbLog') }}
        </label>
        <Button
          class="ml-8"
          size="small"
          severity="secondary"
          :label="i18n.t('menu.logger.nzbLog.title')"
          @click="logType = 'nzbLog'"
        />
        <Button
          :label="i18n.t('logger.exportCSV')"
          icon="pi pi-download"
          severity="secondary"
          size="small"
          style="margin-left: 16px"
          @click="exportCSV('nzb')"
        />
        <Button
          :label="i18n.t('logger.clearLog')"
          icon="pi pi-trash"
          severity="danger"
          size="small"
          style="margin-left: 16px"
          @click="confirmDelete('nzb')"
        />
      </div>
    </Fieldset>
  </div>
  <div class="mb-4">
    <Fieldset :legend="i18n.t('menu.logger.debugLog.title')" class="flex align-middle">
      <div class="flex items-center">
        <ToggleSwitch v-model="settings.debug" />
        <label class="label-text pl-4">
          {{ i18n.t('settings.general.logs.debugLog') }}
        </label>
        <Button
          class="ml-8"
          size="small"
          severity="secondary"
          :label="i18n.t('menu.logger.debugLog.title')"
          @click="logType = 'debugLog'"
        />
        <Button
          :label="i18n.t('logger.exportCSV')"
          icon="pi pi-download"
          severity="secondary"
          size="small"
          style="margin-left: 16px"
          @click="exportCSV('debug')"
        />
        <Button
          :label="i18n.t('logger.clearLog')"
          icon="pi pi-trash"
          severity="danger"
          size="small"
          style="margin-left: 16px"
          @click="confirmDelete('debug')"
        />
      </div>
    </Fieldset>
  </div>
  <LogDialog v-if="logType != ''" :log-type="logType" @close="logType = ''" />
</template>
