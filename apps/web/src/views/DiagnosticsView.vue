<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { siteConfig } from '../config.ts'
import { RunnerConnection, type RunnerStatus } from '../runner/connection.ts'

const host = useTemplateRef<HTMLDivElement>('host')
const status = ref<RunnerStatus>({ state: 'connecting' })
const latency = ref<number | null>(null)
let connection: RunnerConnection | null = null

async function connect() {
  connection?.dispose()
  status.value = { state: 'connecting' }
  latency.value = null
  const result = await RunnerConnection.connect({ origin: siteConfig.runnerOrigin, host: host.value! })
  connection = result.connection
  status.value = result.status
  if (result.status.state === 'ready') await ping()
}

async function ping() {
  latency.value = (await connection?.ping()) ?? null
}

onMounted(connect)
onBeforeUnmount(() => connection?.dispose())
</script>

<template>
  <h1>Diagnostics</h1>
  <section class="card" aria-labelledby="runner-heading">
    <h2 id="runner-heading">Runner connection</h2>
    <p>Runner origin: <code>{{ siteConfig.runnerOrigin }}</code></p>
    <p role="status" data-testid="runner-status">
      <template v-if="status.state === 'connecting'">Connecting…</template>
      <span v-else-if="status.state === 'ready'" class="status-ok">
        Connected (runner build {{ status.runnerBuild }})
      </span>
      <span v-else-if="status.state === 'rejected'" class="status-bad">
        Runner rejected this app version (it supports protocol {{ status.supportedVersions.join(', ') }})
      </span>
      <span v-else class="status-bad">Runner unavailable ({{ status.reason }})</span>
    </p>
    <p v-if="latency !== null" data-testid="runner-latency">Round trip: {{ latency.toFixed(1) }} ms</p>
    <p>
      <button type="button" @click="connect">Reconnect</button>
      <button type="button" :disabled="status.state !== 'ready'" @click="ping">Ping</button>
    </p>
    <div ref="host"></div>
  </section>
  <p>App build: <code>{{ siteConfig.build }}</code></p>
</template>
