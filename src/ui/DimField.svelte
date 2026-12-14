<!-- One editable dimension with its origin. SPDX-License-Identifier: GPL-3.0-or-later -->
<script lang="ts">
  import type { Dim } from '../engine/design/whistle.ts';
  import type { Messages } from './i18n.ts';

  let { dim, label, t }: { dim: Dim; label: string; t: Messages } = $props();

  function edit(event: Event & { currentTarget: HTMLInputElement }): void {
    dim.value = event.currentTarget.valueAsNumber;
    dim.origin = 'saisie';
    delete dim.caveat;
  }
</script>

<label>
  <span class="name">{label}</span>
  <input type="number" step="any" inputmode="decimal" value={dim.value} onchange={edit} />
  <span class="origin {dim.origin}">{t.origin[dim.origin]}</span>
  {#if dim.caveat}<small>{t.caveats[dim.caveat]}</small>{/if}
</label>

<style>
  label {
    display: grid;
    grid-template-columns: 1fr 5.5rem 6.5rem;
    gap: 0.25rem 0.5rem;
    align-items: center;
    margin-bottom: 0.4rem;
  }
  input {
    width: 100%;
    box-sizing: border-box;
    font: inherit;
    padding: 0.25rem;
    color: inherit;
    background: var(--paper);
    border: 1px solid var(--rule);
  }
  small {
    grid-column: 1 / -1;
    color: var(--muted);
  }
  .origin {
    font-size: 0.8rem;
    border: 1px solid var(--rule);
    border-radius: 0.5rem;
    text-align: center;
  }
  .hypothese {
    border: 1px dashed var(--alert);
    color: var(--alert);
  }
  .saisie {
    font-weight: bold;
  }
  .calibration {
    border: 3px double var(--ink);
    font-weight: bold;
  }
</style>
