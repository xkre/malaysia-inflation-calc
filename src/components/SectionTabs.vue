<template>
  <nav :aria-label="tCommon('tabs.navAria')" class="bg-gray-100 dark:bg-gray-800 p-1 rounded-lg grid grid-cols-3 gap-1 mb-7">
    <router-link
      :to="{ name: 'simple' }"
      @click="trackSection('Simple')"
      class="text-center py-2 px-3 rounded-md text-sm font-medium transition-colors !no-underline hover:!no-underline flex items-center justify-center"
      :class="
        route.name === 'simple'
          ? 'bg-white !text-blue-600 shadow-sm dark:bg-gray-700 dark:!text-blue-300'
          : '!text-gray-600 hover:!text-gray-900 dark:!text-gray-400 dark:hover:!text-gray-100'
      "
    >
      {{ tCommon('tabs.simple') }}
    </router-link>

    <router-link
      :to="{ name: 'detailed' }"
      @click="trackSection('Detailed')"
      class="text-center py-2 px-3 rounded-md text-sm font-medium transition-colors !no-underline hover:!no-underline flex items-center justify-center"
      :class="
        route.name === 'detailed'
          ? 'bg-white !text-blue-600 shadow-sm dark:bg-gray-700 dark:!text-blue-300'
          : '!text-gray-600 hover:!text-gray-900 dark:!text-gray-400 dark:hover:!text-gray-100'
      "
    >
      {{ tCommon('tabs.detailed') }}
    </router-link>

    <router-link
      :to="{ name: 'advanced' }"
      @click="trackSection('Advanced')"
      class="text-center py-2 px-3 rounded-md text-sm font-medium transition-colors !no-underline hover:!no-underline flex items-center justify-center"
      :class="
        route.name === 'advanced'
          ? 'bg-white !text-blue-600 shadow-sm dark:bg-gray-700 dark:!text-blue-300'
          : '!text-gray-600 hover:!text-gray-900 dark:!text-gray-400 dark:hover:!text-gray-100'
      "
    >
      {{ tCommon('tabs.advanced') }}
    </router-link>
  </nav>
</template>

<script setup lang="ts">
import { useRoute } from 'vue-router'
import { tCommon } from '@/i18n/common'
import { trackEvent } from '@/helpers/matomo'

const route = useRoute()

const trackSection = (section: string) => {
  trackEvent('Navigation', 'Switch Section', section)
}
</script>
