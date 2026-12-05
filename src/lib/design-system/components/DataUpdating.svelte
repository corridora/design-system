<script lang="ts">
  let {label='Updating data…'}:{label?:string}=$props();
</script>
<div class="data-updating" role="status"><span class="spinner" aria-hidden="true"></span>{label}</div>
<style>
  .data-updating {display:flex;align-items:center;gap:8px;padding:10px 12px;background:var(--surface-raised,var(--surface));color:var(--ink);border-bottom:1px solid var(--line);font-size:var(--font-size-ui);}
  .spinner {width:14px;height:14px;flex-shrink:0;border:2px solid var(--line);border-top-color:var(--site-blue);border-radius:50%;animation:spin .8s linear infinite;}
  @keyframes spin {to {transform:rotate(360deg);}}
  @media (prefers-reduced-motion:reduce) {.spinner {animation:none;}}
</style>
