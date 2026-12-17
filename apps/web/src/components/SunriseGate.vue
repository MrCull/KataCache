<template>
  <svg aria-hidden="true" viewBox="0 0 640 190" preserveAspectRatio="xMidYMid slice">
    <defs>
      <g id="blossom">
          <path v-for="i in 5" :key="i" :transform="`rotate(${72*i})`" d="M0 0Q-8 -7 -2 -11L0 -9L2 -11Q8 -7 0 0" fill="currentColor" />
          <circle r="2" fill="#d68d48" />
      </g>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#abd5d1" /><stop offset=".52" stop-color="#fae7c3" /><stop offset="1" stop-color="#fffcf6" /></linearGradient>
      <linearGradient id="mist" x2="0" y2="1"><stop stop-color="#fffcf6" stop-opacity="0" /><stop offset="1" stop-color="#fffcf6" /></linearGradient>
      <linearGradient id="sunrise" x2="0" y2="1"><stop stop-color="#df5d40" /><stop offset="1" stop-color="#ffb36b" /></linearGradient>
    </defs>
    <rect width="640" height="190" fill="url(#sky)" />
    <circle id="orb" cx="320" cy="82" r="58" fill="url(#sunrise)" />
    <path d="M80 64h191l-25 -4h-75l50 -4H113ZM360 44h160l-23 -5h-76l30 -4h-47ZM222 75h80l-43 -3Z" fill="#fff7dc" opacity=".78" />
    <path fill="#89b2ac" d="M0 86L80 60L118 78L168 54L191 52L206 66L264 100L325 129L420 83L457 77L485 58L542 88L640 63V161H0" />
    <path fill="#fff4d7" d="M135 70L168 54L191 52L206 66L228 79L194 66L201 74L179 61L168 69L170 61ZM456 80l29 -22l36 20l-30 -10l4 8l-12 -9Z" />
    <path fill="#649791" d="M0 88L59 73L112 103L145 98L244 126L340 141L440 112L482 98L508 106L585 69L640 59V167H0" />
    <path fill="#fff4db" opacity=".68" d="M0 113H276L163 117L227 120H0ZM340 122L640 112V125Z" />
    <g fill="#336b69">
      <g v-for="side in [-1, 1]" :key="side">
          <path
            v-for="i in 60" :key="i" :transform="`translate(${320+side*(54+i*4)} ${170-i*.6+Math.sin(i/6)*4}) scale(${.27+Math.cos(i*28)*.19+i*.009})`"
            d="M0 0L-12 0L-5 -10L-10 -9L-4 -19L-7 -18L0 -35L7 -18L4 -19L10 -9L5 -10L12 0Z" />
      </g>
      <path d="M0 109L95 135L147 144L264 162H375L490 140L640 111V190H0" />
    </g>
    <g id="gate" fill="#aa3927">
      <path d="M272 72H285L280 165H264ZM355 72H368L376 165H360Z" />
      <path d="M242 68Q320 81 398 68L391 79Q320 90 249 79ZM253 95H387V102H253Z" />
      <path fill="#20383a" d="M228 59Q320 77 412 59L400 70Q320 85 240 70ZM264 147H281V168H263ZM359 147H376V168H360Z" />
      <path fill="#e76d3a" d="M281 82H285L280 147H276ZM355 82H359L364 147H360Z" />
      <path fill="#343931" stroke="#e2b968" stroke-width="2" d="M312 78H328V100H312Z" />
      <path stroke="#664834" d="M276 105Q320 126 364 105" stroke-width="2" fill="none" />
      <path v-for="i in 5" :key="i" fill="white" :transform="`translate(${272+i*16} ${116-(i-3)**2*1.4})`" d="M0 0L-3 6H0L-2 11L5 4H2L4 0Z" />
    </g>
    <path d="M224 180L297 144H343L416 180" fill="#fff0ca" /><path d="M291 149H349M278 155H362M258 164H382M237 175H403" stroke="#7a8172" stroke-width="3" />
    <rect y="134" width="640" height="56" fill="url(#mist)" />
    <g v-for="side in [0,1]" :key="side" :transform="side ? 'translate(640 0) scale(-1 1)' : ''">
        <path d="M-10 95L50 51L69 24L120 0L85 26L69 52L128 29L205 18L136 36L55 69L-10 123Z" fill="#383635" />
        <use
          v-for="i in 76" :key="i" href="#blossom" :color="['#eb9999','#fac4b7','#ffe3d1','#e98c84'][i%4]"
          :transform="`translate(${i*17%205} ${(i*61%70)-i*17%205*.22}) rotate(${i*37}) scale(${.5+(i*37%11)*.07})`" />
    </g>
  </svg>
</template>

<style scoped>
  svg { display: block; width: 100%; height: clamp(120px, 33vw, 186px); }
  [data-theme='dark'] svg { filter: brightness(.8); mask-image: linear-gradient(black 68%, transparent); }
  @media (prefers-reduced-motion: no-preference) {
    #gate { animation: rise .52s ease-out; }
    #orb { animation: rise .75s ease-out; }
    @keyframes rise { from { transform: translateY(50px); } }
  }
</style>
