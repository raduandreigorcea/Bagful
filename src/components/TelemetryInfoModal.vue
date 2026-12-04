<script setup lang="ts">
// What leaves the phone for diagnosis, behind the info button beside the
// recording switch. Every sentence here is a promise made by code: usage and
// recordings by lib/analytics and lib/replayText, crash reports by
// lib/errorReporting. Change what those send and this has to change with them,
// in all six languages.
import { useId } from 'vue'
import AppModal from './AppModal.vue'
import ModalCloseButton from './ModalCloseButton.vue'
import { t } from '../lib/i18n'

defineProps({ open: { type: Boolean, default: false } })
const emit = defineEmits<{ close: [] }>()

const titleId = useId()
</script>

<template>
  <AppModal :open="open" overlay-class="telemetry-overlay" transition="modal-fade" @close="emit('close')">
    <div class="telemetry" role="dialog" aria-modal="true" :aria-labelledby="titleId">
      <div class="telemetry__header">
        <h3 :id="titleId" class="telemetry__title">{{ t('telemetry.title') }}</h3>
        <ModalCloseButton :aria-label="t('common.closeModal')" @click="emit('close')" />
      </div>
      <div class="telemetry__body">
        <section>
          <h4>{{ t('settings.replay') }}</h4>
          <p>{{ t('telemetry.replay') }}</p>
        </section>
        <section>
          <h4>{{ t('telemetry.usageTitle') }}</h4>
          <p>{{ t('telemetry.usage') }}</p>
        </section>
        <section>
          <h4>{{ t('telemetry.errorsTitle') }}</h4>
          <p>{{ t('telemetry.errors') }}</p>
        </section>
        <p>{{ t('telemetry.never') }}</p>
      </div>
    </div>
  </AppModal>
</template>

<style scoped>
.telemetry-overlay {
  position: fixed;
  inset: 0;
  background: var(--overlay-dark);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  /* Above App Settings, which opened it. */
  z-index: 1200;
  padding: calc(var(--space-4) + var(--safe-top)) var(--space-4) calc(var(--space-4) + var(--safe-bottom));
}

.telemetry {
  width: 100%;
  max-width: 360px;
  max-height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--bg-surface);
  border-radius: var(--radius-dialog);
  box-shadow: var(--elevation-modal);
}

.telemetry__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-4);
}

.telemetry__title {
  margin: 0;
}

.telemetry__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  overflow-y: auto;
  padding: 0 var(--space-4) var(--space-5);
}

.telemetry__body h4 {
  margin: 0 0 var(--space-1);
  font-size: var(--text-sm);
  font-weight: var(--weight-bold);
}

.telemetry__body p {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.55;
  color: var(--text-secondary);
}
</style>
