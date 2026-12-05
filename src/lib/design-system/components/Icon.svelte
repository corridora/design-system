<script lang="ts">
  import { iconPaths } from '../icons.js';
  export type IconTheme = 'auto' | 'light' | 'dark';
  let {name, size=16, label, strokeWidth, theme='auto'}: {name:string;size?:number;label?:string;strokeWidth?:number;theme?:IconTheme}=$props();
</script>
<svg width={size} height={size} viewBox="0 0 24 24" fill="none" data-icon-theme={theme}
  stroke={theme === 'auto' ? 'currentColor' : theme === 'dark' ? 'var(--icon-dark-color, #f2f2fa)' : 'var(--icon-light-color, currentColor)'}
  stroke-width={strokeWidth ?? (size <= 16 ? 2 : 1.75)} stroke-linecap="round" stroke-linejoin="round"
  role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false"><path d={iconPaths[name]??iconPaths.box}/></svg>
