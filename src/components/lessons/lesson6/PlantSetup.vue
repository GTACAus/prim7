<script setup>
// A schematic of the setup, not a picture of the results.
defineProps({ groups: { type: Array, required: true } });
const water = group => group === 1 ? 100 : 300;
</script>

<template>
  <div class="plant-setup" :class="{ 'plant-setup-comparison': groups.length > 1 }" aria-label="Plant growing setups">
    <figure v-for="group in groups" :key="group" class="plant-setup-card">
      <figcaption><strong>Group {{ group }}</strong><span>{{ water(group) }} mL per plant, twice a week</span></figcaption>
      <svg viewBox="0 0 300 94" role="img" :aria-label="`Three identical pots at the start of the test. Each receives ${water(group)} millilitres of water twice a week.`">
        <!-- Identical starting pots; no relative growth or measured heights. -->
        <g v-for="x in [53, 150, 247]" :key="x" :transform="`translate(${x} 0)`">
          <path d="M-18 45 L-13 77 Q0 82 13 77 L18 45Z" fill="#dc9b65" stroke="#5c4a3d" stroke-width="1.7"/>
          <ellipse cx="0" cy="45" rx="18" ry="5.5" fill="#79604a" stroke="#5c4a3d" stroke-width="1.7"/>
          <ellipse cx="0" cy="45" rx="3" ry="1.6" fill="#e5c98a" />
          <text x="0" y="70" text-anchor="middle" font-size="13" font-weight="700" fill="#563b27">{{ (group - 1) * 3 + [53, 150, 247].indexOf(x) + 1 }}</text>
          <g transform="translate(17 13)" fill="#68bdd7" stroke="#2b859d" stroke-width="1.2">
            <path d="M0 0 C-3 6 -6 9 -6 13 A6 6 0 0 0 6 13 C6 9 3 6 0 0Z"/>
          </g>
        </g>
      </svg>
    </figure>
  </div>
</template>

<style scoped>
.plant-setup { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; margin: 0 auto 16px; max-width: 440px; }
.plant-setup-comparison { grid-template-columns: repeat(2,minmax(0,1fr)); max-width: 880px; }
.plant-setup-card { margin: 0; padding: 12px 14px 8px; border: 1px solid var(--line,#bfc7c2); border-radius: 12px; background: #f5faf7; color: var(--text,#30332f); }
.plant-setup-card figcaption { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 2px 12px; font-size: .9rem; line-height: 1.4; }
.plant-setup-card figcaption span { color: var(--muted,#5c625e); }
.plant-setup-card svg { display: block; width: 100%; height: auto; max-height: 122px; margin-top: 4px; }
@media(max-width:520px) { .plant-setup-comparison { grid-template-columns: minmax(0,1fr); max-width: 440px; } }
</style>
