<script lang="ts">
  import DataTable from './DataTable.svelte';
  import ButtonGroup from './ButtonGroup.svelte';
  import type {LighthouseAuditDetails as AuditData} from '../lighthouse-audit.js';
  let {data=null,available=false,loading=false,error='',onload}:{data?:AuditData|null;available?:boolean;loading?:boolean;error?:string;onload?:()=>void}=$props();
  let category=$state('all'),status=$state('all');
  const rows=$derived((data?.rules??[]).filter(row=>(category==='all'||row.category===category)&&(status==='all'||row.status===status)));
  const criteria:Record<string,{label:string;href:string}>={
    'color-contrast':{label:'WCAG 1.4.3 Contrast (Minimum)',href:'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html'},
    'image-alt':{label:'WCAG 1.1.1 Non-text Content',href:'https://www.w3.org/WAI/WCAG22/Understanding/non-text-content.html'},
    'button-name':{label:'WCAG 4.1.2 Name, Role, Value',href:'https://www.w3.org/WAI/WCAG22/Understanding/name-role-value.html'},
    'label':{label:'WCAG 1.3.1 Info and Relationships',href:'https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships.html'},
    'html-has-lang':{label:'WCAG 3.1.1 Language of Page',href:'https://www.w3.org/WAI/WCAG22/Understanding/language-of-page.html'},
  };
</script>
<section aria-label="Detailed Lighthouse evidence">
  <p>This separate desktop Chromium URL audit does not reproduce the captured browser, authenticated journey state or warmed cache. Native measurements remain separate. Automated checks and scores do not establish WCAG conformance.</p>
  {#if available&&!data}<ButtonGroup label="Audit evidence actions" align="start"><button type="button" disabled={loading} onclick={onload}>{loading?'Loading audit evidence…':'Load private audit details'}</button></ButtonGroup>{/if}
  {#if error}<p role="alert">{error}</p>{/if}
  {#if data}
    <p role="status">Audit {data.status} · Lighthouse {data.version??'version unavailable'} · {data.rules.length} retained rules.{#if data.truncated} Evidence is truncated; counts are lower bounds where marked.{/if}</p>
    <div class="filters"><label>Category <select aria-label="Audit category" bind:value={category}><option value="all">All categories</option>{#each ['performance','accessibility','best-practices','seo','other'] as item}<option value={item}>{item}</option>{/each}</select></label><label>Result <select aria-label="Audit result" bind:value={status}><option value="all">All results</option>{#each ['failed','passed','manual','inapplicable','informative','error','unavailable'] as item}<option value={item}>{item}</option>{/each}</select></label></div>
    <DataTable label="Lighthouse rule evidence" rows={rows} rowKey={row=>row.id} showFiltering={false} expandable={false} columns={[
      {key:'id',label:'Rule',cell:ruleCell},{key:'category',label:'Category'},{key:'status',label:'Result'},{key:'elementCount',label:'Observed elements',format:(value,row)=>value===null?'Not supplied':`${row.truncated?'At least ':''}${value}`},{key:'impact',label:'Reported impact',format:value=>value==null?'Not supplied':String(value)},
    ]}/>
    {#each rows as rule (rule.id)}{#if rule.evidence.length}<details><summary>Element evidence · {rule.id} ({rule.evidence.length}{rule.truncated?' retained; truncated':''})</summary><ul>{#each rule.evidence as evidence}<li>{#if evidence.selector}<code>{evidence.selector}</code>{/if}{#if evidence.snippet}<pre>{evidence.snippet}</pre>{/if}{#if evidence.explanation}<p>{evidence.explanation}</p>{/if}</li>{/each}</ul></details>{/if}{/each}
    {#if data.status==='completed'&&!data.rules.length}<p>The completed report contains no retained rule evidence. This does not imply a successful accessibility review.</p>{/if}
  {:else if !available}<p>Detailed element evidence is available only in an authorized private report when captured. Public results retain approved scores and static recommendations.</p>{/if}
  <details><summary>Manual accessibility review checklist</summary><ul><li>Use the keyboard to reach and operate every interactive control without a trap.</li><li>Review focus visibility and order, including dialogs and navigation changes.</li><li>Check headings, landmarks, names and changing content with a screen reader.</li><li>Review alternative text, instructions and error recovery in the actual page states.</li></ul><p>These are review prompts, not completed checks. <a href="https://www.w3.org/WAI/test-evaluate/">W3C accessibility evaluation guidance</a>.</p></details>
</section>
{#snippet ruleCell(_value:unknown,row:NonNullable<AuditData>['rules'][number])}<strong>{row.id}</strong><p>{row.title}</p>{#if row.description}<p>{row.description}</p>{/if}{#if criteria[row.id]}<a href={criteria[row.id].href}>{criteria[row.id].label}</a>{/if}{/snippet}
<style>section{display:grid;gap:var(--space-3);min-width:0;}p{margin:0;color:var(--muted);line-height:var(--line-height-lead);}pre,code{white-space:pre-wrap;overflow-wrap:anywhere;}pre{max-height:16rem;overflow:auto;}label{display:grid;} .filters{display:flex;flex-wrap:wrap;gap:var(--space-3);}li{margin-block:var(--space-2);}</style>
