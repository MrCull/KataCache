<script setup lang="ts">
import ridges from './ridges.svg?raw'
import paths from './paths.svg?raw'
import garden from './garden.svg?raw'
const variant = (new URLSearchParams(location.search).get('banner') ?? 'ridges') as 'ridges' | 'paths' | 'garden'
const markup = { ridges, paths, garden }[variant]
const defs = `<defs><linearGradient id="kb-mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="mist-a"/><stop offset="0.5" class="mist-b"/><stop offset="1" class="mist-a"/></linearGradient></defs>`
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- static SVG from this repo -->
  <svg :class="['art', variant]" viewBox="0 0 2000 300" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false" v-html="defs + markup" />
</template>

<style scoped>
.art {
  position: absolute;
  z-index: -1;
  inset: 0 0 0 auto;
  width: calc(100% - 19rem);
  height: 100%;
  mask-image: linear-gradient(to right, transparent, #0003 12%, #0009 26%, black 40%);
  pointer-events: none;
}
@media (max-width: 55rem) {
  .art {
    position: relative;
    order: -1;
    width: auto;
    height: auto;
    aspect-ratio: 3.4;
    margin: 0 -0.875rem 0.375rem;
    mask-image: linear-gradient(black 80%, transparent);
  }
}

/* ---- Misty ridges ---- */
.art {
  --l1: #c4e6da;
  --l2: #9dd2c2;
  --l3: #63ab9b;
  --l4: #2f7d70;
  --sun: #f9cfa4;
  --torii: #cf6a45;
  --pav: #1f5c52;
  --glow: #ffd58e;
  --stone: #d9f0e7;
  --bird: #3c7a6f;
  --mist: #e0f4e9;
}
[data-theme='dark'] .art {
  --l1: #1d4443;
  --l2: #193b3b;
  --l3: #143232;
  --l4: #0d2223;
  --sun: #d6ece4;
  --torii: #c4664a;
  --pav: #091819;
  --glow: #ffcf7a;
  --stone: #2c5c57;
  --bird: #8fc3b7;
  --mist: #132f30;
}
.art :deep(.l1) { fill: var(--l1); }
.art :deep(.l2) { fill: var(--l2); }
.art :deep(.l3) { fill: var(--l3); }
.art :deep(.l4) { fill: var(--l4); }
.art :deep(.sun) { fill: var(--sun); }
[data-theme='dark'] .art :deep(.sun) { opacity: 0.85; }
.art :deep(.mist) { fill: url(#kb-mist); }
.art :deep(.mist-a) { stop-color: var(--mist); stop-opacity: 0; }
.art :deep(.mist-b) { stop-color: var(--mist); stop-opacity: 0.75; }
.art :deep(.stones) { fill: var(--stone); }
.art :deep(.torii) { fill: var(--torii); }
.art :deep(.pav) { fill: var(--pav); }
.art :deep(.glow) { fill: var(--glow); }
.art :deep(.birds) { fill: none; stroke: var(--bird); stroke-width: 2; stroke-linecap: round; }

/* ---- Three paths ---- */
.paths {
  --l1: #cde9df;
  --l2: #b3dccf;
  --l3: #8cc8b6;
  --sq: #6c968d;
  --lin: #3a8476;
  --log: #0b8478;
  --tag-bg: #ffffffd0;
  --tag-text: #1d4a43;
}
[data-theme='dark'] .paths {
  --l1: #193b3b;
  --l2: #1d4644;
  --l3: #235450;
  --sq: #6f9d94;
  --lin: #8ccbbf;
  --log: #2dd4bf;
  --tag-bg: #0c1f20d8;
  --tag-text: #cdebe4;
}
.art :deep(.trail) { fill: none; stroke-linecap: round; stroke-linejoin: round; }
.art :deep(.trail.sq) { stroke: var(--sq); stroke-width: 2.6; stroke-dasharray: 6 6; }
.art :deep(.trail.lin) { stroke: var(--lin); stroke-width: 3; }
.art :deep(.trail.log) { stroke: var(--log); stroke-width: 3.6; stroke-dasharray: 1 8; }
.art :deep(.logdots) { fill: var(--log); }
.art :deep(.flag) { fill: var(--log); }
.art :deep(.tag rect) { fill: var(--tag-bg); }
.art :deep(.tag text) { font: 600 22px var(--mono); fill: var(--tag-text); }
.art :deep(.tag.log text) { fill: var(--log); }
.art :deep(.tag.sq rect) { stroke: var(--sq); stroke-dasharray: 3 3; }
.art :deep(.tag.lin rect) { stroke: var(--lin); }
.art :deep(.tag.log rect) { stroke: var(--log); stroke-width: 1.5; }

/* ---- Zen garden ---- */
.garden {
  --rake: #b6ddcf;
  --sand: #e0f4e9;
  --rock: #4f6f69;
  --rock-lit: #7d9e96;
  --moss: #83b89f;
  --shadow: #0b4d4326;
  --pine: #3d806b;
  --branch: #5e5a50;
}
[data-theme='dark'] .garden {
  --rake: #2b5a56;
  --sand: #132f30;
  --rock: #24403e;
  --rock-lit: #3e605c;
  --moss: #3f7a66;
  --shadow: #00000055;
  --pine: #2a6655;
  --branch: #3d3a34;
}
.art :deep(.rake) { fill: none; stroke: var(--rake); stroke-width: 1.6; }
.art :deep(.clear) { fill: var(--sand); }
.art :deep(.rock) { fill: var(--rock); }
.art :deep(.rock-lit) { fill: var(--rock-lit); }
.art :deep(.moss) { fill: var(--moss); }
.art :deep(.shadow) { fill: var(--shadow); }
.art :deep(.pine) { fill: var(--pine); }
.art :deep(.branch) { fill: none; stroke: var(--branch); stroke-width: 5; stroke-linecap: round; }
</style>
