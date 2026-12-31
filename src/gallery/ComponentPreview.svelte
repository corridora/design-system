<script lang="ts">
import {statisticObservations,auditEvidence} from "./cbt-evidence";
  import * as DS from '../lib/index';
  import { requestOriginExample } from './origin-geography';
  import { checkoutJourney } from './telemetry-correlation';
  import BrandMark from '../lib/design-system/components/BrandMark.svelte';
  import Wordmark from '../lib/design-system/components/Wordmark.svelte';
  import CalendarDateSelect from '../lib/design-system/components/CalendarDateSelect.svelte';
  import HarRequestPanel from '../lib/design-system/components/HarRequestPanel.svelte';
  import { waterfallExample, mediaWaterfallExample, mediaFrames, mediaTelemetry } from './har-waterfall';
  import DataUpdating from '../lib/design-system/components/DataUpdating.svelte';
  import ExpandableOverlay from '../lib/design-system/components/ExpandableOverlay.svelte';
  import EvidenceList from '../lib/design-system/components/EvidenceList.svelte';
  import EvidencePanel from '../lib/design-system/components/EvidencePanel.svelte';
  import MarketingDisclosure from '../lib/design-system/components/MarketingDisclosure.svelte';
  import MarketingHighlight from '../lib/design-system/components/MarketingHighlight.svelte';
  import MarketingNote from '../lib/design-system/components/MarketingNote.svelte';
  import MarketingQuote from '../lib/design-system/components/MarketingQuote.svelte';
  import MarketingStepList from '../lib/design-system/components/MarketingStepList.svelte';
  import PlanCard from '../lib/design-system/components/PlanCard.svelte';
  import PricingTable from '../lib/design-system/components/PricingTable.svelte';
  import RequestWaterfall from '../lib/design-system/components/RequestWaterfall.svelte';
  import SignupForm from '../lib/design-system/components/SignupForm.svelte';
  import StepWalkthrough from '../lib/design-system/components/StepWalkthrough.svelte';
  import ThreadTimelineCard from '../lib/design-system/components/ThreadTimelineCard.svelte';
  import AdvancedFilterRows from '../lib/design-system/components/filtering/AdvancedFilterRows.svelte';
  import TokenFilterInput from '../lib/design-system/components/filtering/TokenFilterInput.svelte';
  import ChatActivityPreview from './ChatActivityPreview.svelte';
  import MetricDashboardPreview from './MetricDashboardPreview.svelte';
  import * as fixture from './fixtures';
  import { createMetricChartConfig, prepareMetricChart } from '../lib/design-system/metric-chart';
  import { createFilterState } from '../lib/design-system/filter-state';
  import type { FilterCondition, FilterTrimRange } from '../lib/design-system/filter-state';

  let { name }: { name: string } = $props();
  let headers = $state<DS.DestinationHeaderRow[]>([
    { key: 'Accept-Language', value: 'en-US', sensitive: false, valueMode: 'replace' },
    { key: 'Authorization', value: '', sensitive: true, valueMode: 'keep' },
  ]);
  let requestHeaders = $state<DS.DestinationHeaderRow[]>([]);
  let message = $state('');
  let text = $state('Checkout');
  let number = $state(250);
  let checked = $state(true);
  let selected = $state('checkout');
  let date = $state('2026-01-15');
  let dialog = $state(false);
  let requestPanelOpen = $state(false);
  let conditions = $state<FilterCondition[]>([]);
  let trims = $state<FilterTrimRange[]>([]);
  let filters = $state([{ key: 'service', label: 'Service', value: 'checkout' }]);
  let filterState = $state(createFilterState());
  let config = $state({...createMetricChartConfig(fixture.dataset),intervalSeconds:300});
  const model = $derived(prepareMetricChart(fixture.dataset, config));
  let formulaConfig = $state({...createMetricChartConfig(fixture.computedDataset),metrics:[],intervalSeconds:300,
    formula:{enabled:true,expression:'queued / capacity * 100',label:'Queue utilization',unit:'%',axis:'left' as const,
      inputs:[{metric:'queue.depth',alias:'queued'},{metric:'queue.capacity',alias:'capacity'}]}});
  const formulaModel = $derived(prepareMetricChart(fixture.computedDataset,formulaConfig));
  const catalogMetric = { ...fixture.dataset.metrics[0], source: 'Synthetic gallery data', active: true, activeSeries: 1, attributeKeys: ['service.name'] };
  const groups = [{ title: 'Workspace', items: ['Overview', 'Requests'], icon: 'grid' }];
  function submitted(event: SubmitEvent) { event.preventDefault(); message = 'Demo submitted. No data was sent.'; }
</script>

{#snippet sampleContent()}<p>Shared content supplied by the host application.</p>{/snippet}
{#snippet sampleField()}<DS.TextField label="Label" bind:value={text} />{/snippet}
{#snippet sampleCard()}<DS.MetricCard metric={fixture.metric} />{/snippet}

<div class="preview" data-component-preview={name}>
  {#if name === 'Button'}
    <DS.ButtonGroup align="start"><DS.Button tone="primary" onclick={() => message = 'Primary action selected.'}>Primary action</DS.Button><DS.Button>Neutral</DS.Button><DS.Button tone="danger">Danger</DS.Button><DS.Button disabled>Disabled</DS.Button></DS.ButtonGroup>
  {:else if name === 'ButtonGroup'}
    <DS.ButtonGroup align="start" label="Example actions"><DS.Button onclick={() => message = 'Saved.'}>Save</DS.Button><DS.Button onclick={() => message = 'Cancelled.'}>Cancel</DS.Button></DS.ButtonGroup>
  {:else if name === 'TextField'}
    {@render sampleField()}<DS.TextField label="Tooltip help" hint="A note beside the label." hintDisplay="tooltip"/>
  {:else if name === 'DestinationHeaders'}
    <DS.DestinationHeaders bind:rows={headers} hint="Synthetic destination: keep the stored secret or replace it with a new value."/>
    <DS.DestinationHeaders label="Request headers" bind:rows={requestHeaders} maxHeaders={50} hint="Synthetic request headers. Values stay in this preview."/>
    <DS.DestinationHeaders rows={[{ key: 'Accept', value: 'application/json', sensitive: false, valueMode: 'replace' }]} disabled label="Disabled headers"/>
  {:else if name === 'TextAreaField'}
    <DS.TextAreaField hint="Notes stay with this investigation." hintDisplay="tooltip" label="Investigation notes" bind:value={text} />
  {:else if name === 'NumberField'}
    <DS.NumberField hint="Maximum wait in milliseconds." hintDisplay="tooltip" label="Timeout" bind:value={number} min={0} unit="ms" />
  {:else if name === 'CheckboxField'}
    <DS.CheckboxField hint="Include requests with successful HTTP responses." hintDisplay="tooltip" label="Include successful requests" bind:checked /><DS.CheckboxField label="Enable notifications" variant="switch" />
  {:else if name === 'SelectField'}
    <DS.SelectField hint="Choose the service to inspect." hintDisplay="tooltip" label="Service" options={fixture.options} bind:value={selected} />
  {:else if name === 'Combobox'}
    <DS.Combobox label="Service" options={fixture.options} bind:value={selected} clearable />
  {:else if name === 'SearchInput'}
    <DS.SearchInput label="Search requests" onSearch={query => message = `Searching for ${query || 'all requests'}.`} />
  {:else if name === 'PasswordField'}
    <DS.PasswordField label="Password" value="example-password" />
  {:else if name === 'PasswordConfirmationFields'}
    <DS.PasswordConfirmationFields />
  {:else if name === 'SecretField'}
    <DS.SecretField label="Demo API key" value="demo_key_1234567890" readonly />
  {:else if name === 'FileField'}
    <DS.FileField label="Profile picture" initials="AE" />
  {:else if name === 'CalendarDateSelect'}
    <CalendarDateSelect label="Capture date" value={date} onchange={value => date = value} />
  {:else if name === 'FormField'}
    <DS.FormField id="example-field" label="Service" hint="A host-provided input." hintDisplay="tooltip"><input id="example-field" bind:value={text} /></DS.FormField>
  {:else if name === 'FormActions'}
    <form onsubmit={submitted}><DS.FormActions submitLabel="Save example" reset /></form>
  {:else if name === 'AuthCard'}
    <DS.AuthCard title="Welcome back" description="Illustrative sign-in card.">{@render sampleField()}</DS.AuthCard>
  {:else if name === 'AuthFeedback'}
    <DS.AuthFeedback tone="success" message="Your changes were saved." /><DS.AuthFeedback tone="error" message="Enter a valid email address." />
  {:else if name === 'AuthForm'}
    <DS.AuthForm action="/design-system/" onsubmit={submitted} submitLabel="Continue">{@render sampleField()}</DS.AuthForm>
  {:else if name === 'LogoutForm'}
    <DS.LogoutForm accountLabel="Alex Example" onSubmit={async () => { message = 'Demo signed out.'; }} />
  {:else if name === 'Panel'}
    <DS.Panel title="Fields and actions" subtitle="Host-provided content">{@render sampleField()}<DS.Button onclick={() => message = 'Saved.'}>Save</DS.Button></DS.Panel>
  {:else if name === 'SubPanel'}
    <DS.SubPanel title="Request details" collapsible>{@render sampleContent()}</DS.SubPanel>
  {:else if name === 'PageHeader'}
    <DS.PageHeader title="Checkout requests" description="Inspect synthetic requests." eyebrow="Workspace / Requests" showSearch={false} />
  {:else if name === 'ApplicationShell'}
    <div class="shell-preview"><DS.ApplicationShell {groups} active="Overview" persistState={false} onNavigate={item => message = `${item} selected.`}><DS.PageHeader title="Example workspace" showSearch={false} />{@render sampleContent()}</DS.ApplicationShell></div>
  {:else if name === 'Sidebar'}
    <div class="shell-preview"><DS.Sidebar {groups} active="Overview" persistState={false} onNavigate={item => message = `${item} selected.`} /></div>
  {:else if name === 'AccountMenu'}
    <DS.AccountMenu persistState={false} account={{ name: 'Alex Example', email: 'alex@example.test', organizationName: 'Example workspace' }} />
  {:else if name === 'ThemeSwitcher'}
    <DS.ThemeSwitcher />
  {:else if name === 'StatusBadge'}
    <div class="row"><DS.StatusBadge tone="good" label="Healthy" /><DS.StatusBadge tone="warning" label="Slow" /><DS.StatusBadge tone="critical" label="Error" /><DS.StatusBadge label="Unknown" /></div>
    <div class="row"><div>With progress</div><DS.StatusBadge tone="good" label="Healthy" progress={true} /><DS.StatusBadge tone="warning" label="Slow" progress={true} /><DS.StatusBadge tone="critical" label="Error" progress={true} /><DS.StatusBadge label="Unknown" progress={true} /></div>
  {:else if name === 'DataUpdating'}
    <DataUpdating label="Updating synthetic data" />
  {:else if name === 'DismissibleMessage'}
    <DS.DismissibleMessage title="Example notification" message="Your chart was saved." actionLabel="Undo" onAction={() => { message = 'Save undone.'; }} />
  {:else if name === 'Tabs'}
    <DS.Tabs tabs={[{ id: 'overview', label: 'Overview' }, { id: 'details', label: 'Details' }]} label="Example tabs">{#snippet panel(tab)}<p>{tab.label} content</p>{/snippet}</DS.Tabs>
  {:else if name === 'Tooltip'}
    <DS.Tooltip content="Additional context for this control." label="Show example tooltip" />
  {:else if name === 'Modal'}
    <DS.Button onclick={() => dialog = true}>Preview dialog</DS.Button><DS.Modal bind:open={dialog} title="Example dialog">{@render sampleField()}</DS.Modal>
  {:else if name === 'ModalLayout'}
    <DS.ModalLayout>{#snippet header()}<h3>Dialog layout</h3>{/snippet}{#snippet actions()}<DS.Button onclick={() => message = 'Confirmed.'}>Confirm</DS.Button>{/snippet}{@render sampleContent()}</DS.ModalLayout>
  {:else if name === 'ExpandableOverlay'}
    <ExpandableOverlay label="Open advanced options">{@render sampleField()}</ExpandableOverlay>
  {:else if name === 'Icon'}
    <div class="row"><DS.Icon name="search" label="Search" /><DS.Icon name="traces" label="Traces" /><DS.Icon name="metrics" label="Metrics" /></div>
  {:else if name === 'IconSet'}
    <DS.IconSet />
  {:else if name === 'BrandMark'}
    <BrandMark label="Corridora" size="5rem" />
  {:else if name === 'Wordmark'}
    <Wordmark />
  {:else if name === 'InlineDetails'}
    <DS.InlineDetails title="Request attributes" data={{ service: 'checkout', status: 200, resource: { region: 'us-west' } }} />
  {:else if name === 'InlineDetailField'}
    <dl><DS.InlineDetailField name="service.name" value="checkout" /></dl>
  {:else if name === 'DataTable'}
    <DS.DataTable rows={fixture.rows} columns={fixture.columns} label="Synthetic requests" />
  {:else if name === 'FilteredDataTable'}
    <DS.FilteredDataTable rows={fixture.rows} columns={fixture.columns} label="Synthetic requests" />
  {:else if name === 'Filter'}
    <DS.Filter label="Service" type="combobox" options={fixture.options} bind:value={selected} />
  {:else if name === 'FilterGroup'}
    <DS.FilterGroup label="Request filters" expanded>{@render sampleField()}</DS.FilterGroup>
  {:else if name === 'FilterList'}
    <DS.FilterList {filters} onRemove={key => filters = filters.filter(filter => filter.key !== key)} onClear={() => filters = []} />
  {:else if name === 'FilterBuilder'}
    <DS.FilterBuilder schema={fixture.schema} bind:value={filterState} onapply={() => { message = 'Filters applied to the demo.'; }} />
  {:else if name === 'FilterInput'}
    <DS.FilterInput properties={fixture.schema.properties} onadd={condition => { message = `Added ${condition.key}: ${condition.value}`; }} />
  {:else if name === 'FilterCheckboxGroup'}
    <DS.FilterCheckboxGroup properties={fixture.schema.properties} {conditions} onchange={value => conditions = value} />
  {:else if name === 'FilterSelect'}
    <DS.FilterSelect property={fixture.schema.properties[0]} {conditions} onchange={value => conditions = value} />
  {:else if name === 'FilterTrim'}
    <DS.FilterTrim metrics={fixture.schema.metrics} {trims} onadd={trim => trims = [...trims, trim]} />
  {:else if name === 'VitalsFilterTrim'}
    <DS.VitalsFilterTrim {conditions} onadd={condition => conditions = [...conditions, condition]} />
  {:else if name === 'FilterGroupBy'}
    <DS.FilterGroupBy properties={fixture.schema.properties} />
  {:else if name === 'FilterSortBy'}
    <DS.FilterSortBy properties={fixture.schema.properties} />
  {:else if name === 'AdvancedFilterRows'}
    <AdvancedFilterRows metrics={fixture.schema.metrics} {trims} onchange={value => trims = value} />
  {:else if name === 'TokenFilterInput'}
    <TokenFilterInput schema={fixture.schema} {filters} onadd={async condition => { filters = [...filters, { key: condition.key, label: condition.key, value: String(condition.value) }]; return true; }} onremove={async key => { filters = filters.filter(filter => filter.key !== key); return true; }} onclear={async () => { filters = []; return true; }} />
  {:else if name === 'MetricCard'}
    {@render sampleCard()}
    <div class="metric-overflow-example">
      <DS.MetricCard metric={{ label: 'Largest Contentful Paint', value: '3.2 s', description: 'Synthetic page load', tone: 'warning', statusLabel: 'Needs improvement' }} showChart={false}/>
    </div>
  {:else if name === 'MetricCardGroup'}
    <DS.MetricCardGroup metrics={[fixture.metric, { ...fixture.metric, label: 'Success rate', value: '99.8%' }]} />
  {:else if name === 'GaugeCard'}
    <DS.GaugeCard title="Experience score" value={92} max={100} status="good" />
  {:else if name === 'DistributionCard'}
    <DS.DistributionCard title="Request latency" values={[{ percentile: 'p75', value: 142 }, { percentile: 'p90', value: 240 }]} formatValue={value => `${value} ms`} />
  {:else if name === 'Histogram'}
    <DS.Histogram unit="ms" buckets={[{ lower: 0, upper: 100, count: 12 }, { lower: 100, upper: 200, count: 24 }, { lower: 200, upper: 300, count: 8 }]} />
  {:else if name === 'TimeSeriesChart'}
    <DS.TimeSeriesChart data={fixture.points} unit="ms" seriesLabel="Latency" />
  {:else if name === 'MixedChart'}
    <DS.MixedChart leftUnit="ms" series={[{ id: 'latency', label: 'Request latency', type: 'line', color: 'var(--chart-1)', points: fixture.dataset.observations.map(point => ({ timestamp: point.timestamp, value: point.value })) }]} />
  {:else if name === 'RequestOriginGlobe'}
    <DS.RequestOriginGlobe data={requestOriginExample} />
  {:else if name === 'ExperienceActivityChart'}
    <DS.ExperienceActivityChart buckets={[{ from: fixture.timestamp, to: '2026-01-15T12:30:00Z', requests: 24, errors: 2 }]} />
  {:else if name === 'TelemetryCorrelation'}
    <DS.TelemetryCorrelation journey={checkoutJourney}
      title="One checkout journey, three ways to inspect it"
      subtitle="Synthetic telemetry • normalized records, browser network timing and distributed trace" />
  {:else if name === 'TraceWaterfall'}
    <DS.TraceWaterfall spans={fixture.spans} />
  {:else if name === 'HarWaterfall'}
    <p>Expand <code>/api/checkout</code> to inspect its server trace. The other requests show HAR data only.</p>
    <DS.HarWaterfall har={waterfallExample} serverSpans={checkoutJourney.spans} />
  {:else if name === 'HarMediaWaterfall'}
    <DS.HarMediaWaterfall har={mediaWaterfallExample} durationMs={3000} milestones={[{label: 'FCP', ms: 500}, {label: 'Load', ms: 1800}]} mediaNote="Illustrative frames; no recorded video." frames={mediaFrames}/>
  {:else if name === 'CaptureStatistics'}
    <DS.CaptureStatistics observations={statisticObservations}/>
  {:else if name === 'LighthouseAuditDetails'}
    <DS.LighthouseAuditDetails data={auditEvidence}/>
  {:else if name === 'HarMediaComparison'}
    <DS.HarMediaComparison captures={[
      { label: 'Baseline · illustrative', key: 'baseline', har: mediaWaterfallExample, frames: mediaFrames.map((frame, index) => ({ ...frame, completeness: index * 100 / Math.max(1, mediaFrames.length - 1) })), durationMs: 3000 },
      { label: 'Comparison · illustrative', key: 'candidate', har: mediaWaterfallExample, frames: mediaFrames, durationMs: 2000 },
    ]}/>
  {:else if name === 'HarRuntimeCharts'}
    <p>Illustrative runtime samples.</p><DS.HarRuntimeCharts data={mediaTelemetry} originEpochMs={mediaTelemetry.startedAtEpochMs} durationMs={3000}/>
  {:else if name === 'HarRequestPanel'}
    <DS.Button onclick={() => requestPanelOpen = true}>Open request details</DS.Button>
    {#if requestPanelOpen}<HarRequestPanel id="gallery-har-request" entry={fixture.har.log.entries[0]} onclose={() => requestPanelOpen = false} />{/if}
  {:else if name === 'SessionTraces'}
    <DS.SessionTraces sessionId="sample-session" traces={[{ id: 'sample-trace', sessionId: 'sample-session', service: 'checkout', duration: 240, spanCount: 2 }]} />
  {:else if name === 'MetricCatalog'}
    <DS.MetricCatalog metrics={[catalogMetric]} onselect={value => message = `Selected ${value}.`} />
  {:else if name === 'MetricMetadata'}
    <DS.MetricMetadata metric={catalogMetric} />
  {:else if name === 'MetricInlineDetails'}
    <DS.MetricInlineDetails dataset={fixture.dataset} metricName="request.duration" />
  {:else if name === 'MetricChartBuilder'}
    <DS.MetricChartBuilder dataset={fixture.analyticsDataset} onapply={() => { message = 'Chart configuration applied.'; }}
      onaddtodashboard={chart => {message = `${chart.title} handed to the gallery host with its applied settings and fixed time bounds.`;}}/>
    <a href="/design-system/MetricDashboardBuilder/">Try the complete dashboard workflow →</a>
  {:else if name === 'MetricVisualizationPicker'}
    <DS.MetricVisualizationPicker value={config.chartType} onchange={chartType => config = {...config,chartType,xAxis:'time'}}/>
    <DS.MetricChartPreview {model} bind:value={config} title="Request latency"/>
    <DS.MetricVisualizationPicker value="line" disabled/>
  {:else if name === 'MetricDashboardBuilder'}
    <MetricDashboardPreview/>
  {:else if name === 'MetricDashboardPanel'}
    <DS.MetricDashboardPanel dataset={fixture.dataset} panel={{id:'latency',title:'Request latency',config,from:fixture.dataset.from,to:fixture.dataset.to,width:'half'}}/>
  {:else if name === 'MetricSelector'}
    <DS.MetricSelector metrics={fixture.dataset.metrics} />
  {:else if name === 'MetricAggregationControls'}
    <DS.MetricAggregationControls bind:value={config} metrics={fixture.dataset.metrics} />
  {:else if name === 'MetricSeriesControls'}
    <DS.MetricSeriesControls bind:value={config} dimensions={fixture.dataset.dimensions} />
  {:else if name === 'MetricTrimControls'}
    <DS.MetricTrimControls bind:value={config} metrics={fixture.dataset.metrics} />
  {:else if name === 'MetricAxisControls'}
    <DS.MetricAxisControls bind:value={config} metrics={fixture.dataset.metrics} />
  {:else if name === 'MetricFormulaControls'}
    <DS.MetricFormulaControls bind:value={formulaConfig} metrics={fixture.computedDataset.metrics}/>
    <DS.MetricChartPreview model={formulaModel} bind:value={formulaConfig} title="Queue utilization"/>
  {:else if name === 'MetricChartPreview'}
    <DS.MetricChartPreview {model} bind:value={config} title="Request latency" />
  {:else if name === 'MetricChartPlot'}
    <DS.MetricChartPlot {model} {config} series={model.series} />
  {:else if name === 'MetricSmallMultiples'}
    <DS.MetricSmallMultiples {model} {config} />
  {:else if name === 'ChatActivity' || name === 'ChatActivityItem' || name === 'ChatActivityLine' || name === 'ChatActivityIcon' || name === 'ChatActivityTitle' || name === 'ChatActivityDescription' || name === 'ChatActivityCollapsible' || name === 'ChatActivityCollapsibleTrigger' || name === 'ChatActivityCollapsibleContent'}
    <ChatActivityPreview {name} announce={value => message = value} />
  {:else if name === 'ChatThread'}
    <DS.ChatThread heading="Checkout investigation"><DS.ChatMessage role="user"><p>Why did latency increase?</p></DS.ChatMessage><DS.ChatMessage><p>Inspect the database span for this request.</p></DS.ChatMessage></DS.ChatThread>
  {:else if name === 'ChatMessage'}
    <ol class="messages"><DS.ChatMessage role="user"><p>Explain this request.</p></DS.ChatMessage><DS.ChatMessage><p>The database span accounts for most of the request duration.</p></DS.ChatMessage></ol>
  {:else if name === 'ChatComposer'}
    <DS.ChatComposer onsubmit={submitted} />
  {:else if name === 'ChatControl'}
    <DS.ChatControl label="Service" type="select" options={fixture.options} bind:value={selected} />
  {:else if name === 'ChatHistory'}
    <DS.ChatHistory items={[{ id: 'demo', title: 'Checkout latency', subtitle: 'Synthetic investigation', href: '/design-system/ChatThread/' }]} />
  {:else if name === 'ChatQuerySteps'}
    <DS.ChatQuerySteps steps={[{ source: 'Traces', query: 'service:checkout duration:>200ms', result: '12 matching requests' }]} />
  {:else if name === 'SuggestionCard'}
    <DS.SuggestionCard title="Investigate slow requests" description="Compare latency across services." onselect={() => message = 'Suggestion selected.'} />
  {:else if name === 'InvestigationFinding'}
    <DS.InvestigationFinding title="Database wait dominates latency" summary="The database span occupies 160 ms of a 240 ms request." confidence="high" scope="Synthetic checkout request" capturedAt={fixture.timestamp} capturedLabel="Captured Jan 15, 2026" rangeLabel="12:00–12:30 UTC" executionLabel="Illustrative finding">{@render sampleCard()}</DS.InvestigationFinding>
  {:else if name === 'StitchCard'}
    <DS.StitchCard stitch={fixture.stitch} canEdit={false} />
  {:else if name === 'StitchExplorer'}
    <DS.StitchExplorer thread={fixture.thread} stitches={[fixture.stitch]} controlled canEdit={false} />
  {:else if name === 'StitchForm'}
    <DS.StitchForm thread={fixture.thread} snapshot={fixture.stitch.snapshot} requestThread={async () => { message = 'Demo evidence saved.'; return { stitch: fixture.stitch } as never; }} />
  {:else if name === 'ThreadTimelineCard'}
    <ThreadTimelineCard viewLabel="Alex’s view" showHiddenLabel="Show hidden entries" listLabel="Captured evidence" entries={[{ author: 'Alex', description: 'Captured the slow checkout request.' }, { author: 'Alex', description: 'Archived an earlier hypothesis.', hidden: true }]} messages={{ showEntry: 'Show entry {number}', hideEntry: 'Hide entry {number}', count: '{visible} of {total} entries visible' }} />
  {:else if name === 'EvidenceList'}
    <EvidenceList items={[{ label: 'Request', title: 'POST /checkout', status: 'Captured', statusTone: 'good', context: '240 ms' }, { label: 'Database', title: 'SELECT orders', context: '160 ms' }]} />
  {:else if name === 'EvidencePanel'}
    <EvidencePanel title="Request latency" label="Synthetic evidence" observation="Latency rose at 12:15 UTC.">{@render sampleCard()}</EvidencePanel>
  {:else if name === 'MarketingHeader'}
    <DS.MarketingHeader brandName="Corridora" homeLabel="Component gallery" homeHref="/design-system/" navigation={[{ label: 'Components', href: '/design-system/' }]} />
  {:else if name === 'MarketingHero'}
    <DS.MarketingHero eyebrow="Illustrative workflow" titleLines={['Understand every request.']} descriptionLines={['Follow evidence from browser to database.']} actions={fixture.actions} />
  {:else if name === 'MarketingActions'}
    <DS.MarketingActions actions={fixture.actions} />
  {:else if name === 'MarketingTextLink'}
    <DS.MarketingTextLink href="/design-system/" label="Explore the gallery" />
  {:else if name === 'MarketingDisclosure'}
    <MarketingDisclosure summary="How does this example work?" description="The gallery supplies synthetic data and local callbacks." />
  {:else if name === 'MarketingHighlight'}
    <p>Investigate <MarketingHighlight text="with context" />.</p>
  {:else if name === 'MarketingNote'}
    <MarketingNote title="Illustrative example" description="All data in this gallery is synthetic." />
  {:else if name === 'MarketingQuote'}
    <MarketingQuote quote="A useful investigation keeps its evidence close." note="Illustrative quote" />
  {:else if name === 'MarketingStepList'}
    <MarketingStepList steps={fixture.steps} />
  {:else if name === 'MarketingFooter'}
    <DS.MarketingFooter brandName="Corridora" homeHref="/design-system/" columns={[{ heading: 'Explore', links: [{ label: 'Components', href: '/design-system/' }] }]} copyright="Illustrative gallery footer" />
  {:else if name === 'ProductWindow'}
    <DS.ProductWindow label="Illustrative product window" crumbs={['Workspace', 'Requests']} height="20rem" interactive caption="Synthetic data">{@render sampleCard()}</DS.ProductWindow>
  {:else if name === 'ProductPreviewWindow'}
    <DS.ProductPreviewWindow breadcrumbLabel="Workspace" title="Checkout investigation" steps={fixture.steps} caption="Illustrative preview" />
  {:else if name === 'FeatureSection'}
    <DS.FeatureSection title="Evidence in context" highlight="Evidence in context" description="Follow the request through each service." spacing="sm">{@render sampleCard()}</DS.FeatureSection>
  {:else if name === 'FeatureGrid'}
    <DS.FeatureGrid columns={2}><DS.FeatureCard title="Capture" description="Record the request." /><DS.FeatureCard title="Investigate" description="Compare supporting evidence." /></DS.FeatureGrid>
  {:else if name === 'FeatureCard'}
    <DS.FeatureCard title="Investigate with context" description="Connect traces, metrics, and logs." link={{ label: 'Explore components', href: '/design-system/' }} />
  {:else if name === 'FeatureFlow'}
    <DS.FeatureFlow nodes={fixture.steps} ariaLabel="Illustrative investigation workflow" />
  {:else if name === 'LinkCardList'}
    <DS.LinkCardList links={[{ label: 'Request waterfall', description: 'Inspect span timing.', href: '/design-system/TraceWaterfall/' }]} />
  {:else if name === 'CtaBand'}
    <DS.CtaBand title="Explore the shared components" description="Build consistent product experiences." actions={fixture.actions} />
  {:else if name === 'PlanCard'}
    <PlanCard title="Example plan" price="$0" priceNote="Illustrative pricing" features={['Request traces', 'Shared investigations']} action={fixture.actions[0]} />
  {:else if name === 'PricingTable'}
    <PricingTable caption="Illustrative plan comparison" columns={['Feature', 'Starter', 'Team']} rows={[{ label: 'Investigations', values: ['Included', 'Included'] }]} />
  {:else if name === 'SignupForm'}
    <SignupForm title="Try the example" organization={{ label: 'Organization' }} email={{ label: 'Work email' }} submitLabel="Preview signup" success={{ title: 'Demo complete', description: 'No account was created.' }} onsubmit={() => message = 'Demo signup complete.'} />
  {:else if name === 'StepWalkthrough'}
    <StepWalkthrough title="Checkout investigation" tabsLabel="Investigation steps" steps={fixture.steps}>{#snippet panel(step)}<p>{step.description}</p>{/snippet}</StepWalkthrough>
  {:else if name === 'RequestWaterfall'}
    <RequestWaterfall label="Synthetic request phases" domain={300} tick={100} phaseLabels={{ request: 'Request', wait: 'Wait', response: 'Response' }} rows={[{ label: 'GET /checkout', start: 0, timing: { request: 5, wait: 200, response: 35 }, slow: true }]} />
  {:else if name === 'BlogIndex'}
    <DS.BlogIndex posts={[fixture.post]} blogHref="/design-system" />
  {:else if name === 'BlogArticle'}
    <DS.BlogArticle post={fixture.post} html={fixture.articleHtml} blogHref="/design-system/BlogIndex/" />
  {:else if name === 'BlogPostPreview'}
    <DS.BlogPostPreview title={fixture.post.title} excerpt={fixture.post.excerpt} html={fixture.articleHtml} />
  {:else}
    <p role="alert">No preview is registered for {name}.</p>
  {/if}
  <p class="announcement" role="status">{message}</p>
</div>

<style>
  .preview { min-width: 0; display: grid; gap: var(--space-4); }
  .metric-overflow-example { width: min(100%, 260px); }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }
  .messages { list-style: none; margin: 0; padding: 0; }
  .shell-preview { position: relative; isolation: isolate; min-height: 28rem; transform: translateZ(0); overflow: hidden; border: 1px solid var(--line); }
  .announcement { margin: 0; color: var(--muted); }
  .announcement:empty { display: none; }
</style>
