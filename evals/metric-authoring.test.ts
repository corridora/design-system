import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import MetricDashboardBuilder from '../src/lib/design-system/components/MetricDashboardBuilder.svelte';
import MetricChartBuilder from '../src/lib/design-system/components/MetricChartBuilder.svelte';
import MetricVisualizationPicker from '../src/lib/design-system/components/MetricVisualizationPicker.svelte';
import MetricDashboardPreview from '../src/gallery/MetricDashboardPreview.svelte';
import { createMetricChartConfig, prepareMetricChart } from '../src/lib/design-system/metric-chart';
import { copyMetricDashboard, createMetricDashboard, parseMetricDashboard, METRIC_DASHBOARD_PANEL_LIMIT, type MetricDashboardDefinition } from '../src/lib/design-system/metric-dashboard';
import { analyticsDataset as dataset } from '../src/gallery/fixtures';

function dashboard(): MetricDashboardDefinition {
  return {version:1,title:'Services',description:'',panels:['Latency','CPU'].map((title,index) => ({
    id:`panel-${index}`,title,width:'half',from:dataset.from,to:dataset.to,source:dataset.source,
    config:createMetricChartConfig(dataset,index === 0 ? 'request.duration' : 'process.cpu.utilization'),
  }))};
}
const panelRegions = () => screen.queryAllByRole('region',{name:/^Dashboard panel:/});

describe('dashboard restoration', () => {
  it('round-trips settings, filters, layout, and fixed bounds without observations or aliasing', () => {
    const original = dashboard();
    original.panels[0].config.conditions = [{key:'service.name',operator:'eq',value:'checkout'}];
    const serialized = JSON.stringify(original), restored = parseMetricDashboard(serialized,dataset);
    expect(restored).toEqual(original);
    expect(serialized).not.toContain('observations');
    const copy = copyMetricDashboard(original); copy.panels[0].config.conditions[0].value='payments';
    expect(original.panels[0].config.conditions[0].value).toBe('checkout');
  });
  it('rejects missing metrics, changed dimensions, invalid filters, and mismatched bounds', () => {
    const missing = dashboard(); missing.panels[0].config.metrics=['unavailable'];
    expect(() => parseMetricDashboard(JSON.stringify(missing),dataset)).toThrow(/scope/);
    const filtered = dashboard(); filtered.panels[0].config.conditions=[{key:'unavailable',operator:'eq',value:'checkout'}];
    expect(() => parseMetricDashboard(JSON.stringify(filtered),dataset)).toThrow(/scope/);
    const invalid = dashboard();
    expect(() => parseMetricDashboard(JSON.stringify(invalid).replace('"conditions":[]','"conditions":[{"key":"service.name","operator":"invalid","value":"checkout"}]'),dataset)).toThrow(/unsupported filters/);
    expect(() => parseMetricDashboard(JSON.stringify(dashboard()),{...dataset,to:dataset.to+60})).toThrow(/time range/);
  });
  it('rejects oversized documents, unsupported versions, duplicate IDs, and excess panels', () => {
    expect(() => parseMetricDashboard(' '.repeat(400_001),dataset)).toThrow(/too large/);
    expect(() => parseMetricDashboard('{"version":2}',dataset)).toThrow(/not supported/);
    const duplicate = dashboard(); duplicate.panels[1].id=duplicate.panels[0].id;
    expect(() => parseMetricDashboard(JSON.stringify(duplicate),dataset)).toThrow(/invalid/);
    const excess = dashboard(); excess.panels=Array.from({length:METRIC_DASHBOARD_PANEL_LIMIT+1},(_,i)=>({...excess.panels[0],id:String(i)}));
    expect(() => parseMetricDashboard(JSON.stringify(excess),dataset)).toThrow(/not supported/);
  });
});

describe('chart authoring', () => {
  it('previews a full hour of service telemetry in twelve five-minute buckets', () => {
    const config=createMetricChartConfig(dataset); config.intervalSeconds=300;
    const model=prepareMetricChart(dataset,config);
    expect(model.to-model.from).toBe(3_600_000);
    expect(model.series).toHaveLength(3);
    expect(model.series[0].points).toHaveLength(12);
    expect(model.series[0].points.every(point => point.value !== null)).toBe(true);
    expect(model.matchingObservations).toBe(360);
  });
  it('exposes selected visualization and respects disabled state', async () => {
    const onchange=vi.fn();
    const {rerender}=render(MetricVisualizationPicker,{onchange});
    expect(screen.getByRole('button',{name:/^Line:/}).getAttribute('aria-pressed')).toBe('true');
    await fireEvent.click(screen.getByRole('button',{name:/^Values:/}));
    expect(onchange).toHaveBeenCalledWith('stat');
    expect(screen.getByRole('button',{name:/^Values:/}).getAttribute('aria-pressed')).toBe('true');
    await rerender({disabled:true});
    expect((screen.getByRole('button',{name:/^Table:/}) as HTMLButtonElement).disabled).toBe(true);
  });
  it('applies the draft before handing an isolated chart snapshot to the host', async () => {
    const onapply=vi.fn(), onaddtodashboard=vi.fn();
    render(MetricChartBuilder,{dataset,onapply,onaddtodashboard});
    await fireEvent.input(screen.getByRole('textbox',{name:'Chart name'}),{target:{value:'Queue overview'}});
    await fireEvent.click(screen.getByRole('button',{name:/^Bars:/}));
    await fireEvent.click(screen.getByRole('button',{name:'Add to dashboard'}));
    await waitFor(() => expect(onaddtodashboard).toHaveBeenCalledOnce());
    expect(onapply).toHaveBeenCalledOnce();
    expect(onaddtodashboard.mock.calls[0][0]).toMatchObject({title:'Queue overview',from:dataset.from,to:dataset.to,config:{chartType:'bar'}});
    expect(onapply.mock.invocationCallOrder[0]).toBeLessThan(onaddtodashboard.mock.invocationCallOrder[0]);
    onaddtodashboard.mock.calls[0][0].config.metrics=[];
    expect(screen.queryByText('Choose a metric to start charting.')).toBeNull();
  });
  it('retains the draft when apply fails and does not promote it', async () => {
    const onaddtodashboard=vi.fn();
    render(MetricChartBuilder,{dataset,onaddtodashboard,onapply:async()=>{throw new Error('Query failed');}});
    await fireEvent.input(screen.getByRole('textbox',{name:'Chart name'}),{target:{value:'Keep my draft'}});
    await fireEvent.click(screen.getByRole('button',{name:'Add to dashboard'}));
    await screen.findByText('Query failed');
    expect(onaddtodashboard).not.toHaveBeenCalled();
    expect((screen.getByRole('textbox',{name:'Chart name'}) as HTMLInputElement).value).toBe('Keep my draft');
  });
});

describe('dashboard composition', () => {
  it('creates and edits a chart from an empty dashboard', async () => {
    const onsave=vi.fn();
    render(MetricDashboardBuilder,{dataset,value:createMetricDashboard('Service health'),onsave});
    await fireEvent.click(screen.getByRole('button',{name:'Create first chart'}));
    await fireEvent.input(screen.getByRole('textbox',{name:'Chart name'}),{target:{value:'Latency'}});
    await fireEvent.click(screen.getByRole('button',{name:/^Values:/}));
    await fireEvent.click(screen.getByRole('button',{name:'Add to dashboard'}));
    await screen.findByRole('region',{name:'Dashboard panel: Latency'});
    await fireEvent.click(screen.getByRole('button',{name:'Edit Latency'}));
    await fireEvent.input(screen.getByRole('textbox',{name:'Chart name'}),{target:{value:'Latest latency'}});
    await fireEvent.click(screen.getByRole('button',{name:'Update dashboard chart'}));
    await screen.findByRole('region',{name:'Dashboard panel: Latest latency'});
    expect(panelRegions()).toHaveLength(1);
    await fireEvent.click(screen.getByRole('button',{name:'Save dashboard'}));
    await waitFor(()=>expect(onsave).toHaveBeenCalledOnce());
    expect(onsave.mock.calls[0][0].panels[0]).toMatchObject({title:'Latest latency',config:{chartType:'stat'}});
  });
  it('duplicates independently, reorders, changes width, removes, and undoes removal', async () => {
    const onsave=vi.fn();
    render(MetricDashboardBuilder,{dataset,value:dashboard(),onsave});
    const first=panelRegions()[0];
    await fireEvent.click(within(first).getByText('Actions'));
    await fireEvent.click(within(first).getByRole('button',{name:'Duplicate'}));
    expect(panelRegions()).toHaveLength(3);
    const copy=screen.getByRole('region',{name:'Dashboard panel: Latency (copy)'});
    await fireEvent.click(within(copy).getByText('Actions'));
    await fireEvent.click(within(copy).getByRole('button',{name:'Move earlier'}));
    expect(panelRegions()[0].getAttribute('aria-label')).toBe('Dashboard panel: Latency (copy)');
    await fireEvent.click(within(copy).getByText('Actions'));
    await fireEvent.click(within(copy).getByRole('button',{name:'Full width'}));
    await fireEvent.click(within(copy).getByText('Actions'));
    await fireEvent.click(within(copy).getByRole('button',{name:'Remove'}));
    expect(panelRegions()).toHaveLength(2);
    await fireEvent.click(screen.getByRole('button',{name:'Undo remove'}));
    expect(panelRegions()).toHaveLength(3);
    await fireEvent.click(screen.getByRole('button',{name:'Save dashboard'}));
    await waitFor(()=>expect(onsave).toHaveBeenCalledOnce());
    const saved=onsave.mock.calls[0][0];
    expect(saved.panels[0]).toMatchObject({title:'Latency (copy)',width:'full'});
    expect(saved.panels[0].id).not.toBe(saved.panels[1].id);
  });
  it('keeps failed saves editable and saves only after retry succeeds', async () => {
    const onsave=vi.fn().mockRejectedValueOnce(new Error('Storage unavailable')).mockResolvedValue(undefined);
    render(MetricDashboardBuilder,{dataset,value:dashboard(),onsave});
    await fireEvent.input(screen.getByRole('textbox',{name:'Dashboard name'}),{target:{value:'Keep this title'}});
    await fireEvent.click(screen.getByRole('button',{name:'Save dashboard'}));
    expect((await screen.findByRole('alert')).textContent).toBe('Storage unavailable');
    expect((screen.getByRole('textbox',{name:'Dashboard name'}) as HTMLInputElement).value).toBe('Keep this title');
    await fireEvent.click(screen.getByRole('button',{name:'Save dashboard'}));
    await screen.findByText('Dashboard saved.');
    expect(onsave).toHaveBeenCalledTimes(2);
    expect((screen.getByRole('button',{name:'Save dashboard'}) as HTMLButtonElement).disabled).toBe(true);
  });
  it('blocks overlapping saves and editing while a host save is pending', async () => {
    let finish:()=>void=()=>{};
    const onsave=vi.fn(()=>new Promise<void>(resolve=>{finish=resolve;}));
    render(MetricDashboardBuilder,{dataset,value:dashboard(),onsave});
    await fireEvent.input(screen.getByRole('textbox',{name:'Dashboard name'}),{target:{value:'Save once'}});
    await fireEvent.click(screen.getByRole('button',{name:'Save dashboard'}));
    expect((screen.getByRole('button',{name:'Saving…'}) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button',{name:'Add chart'}) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('textbox',{name:'Dashboard name'}) as HTMLInputElement).disabled).toBe(true);
    finish();
    await screen.findByText('Dashboard saved.');
    expect(onsave).toHaveBeenCalledOnce();
    expect((screen.getByRole('button',{name:'Add chart'}) as HTMLButtonElement).disabled).toBe(false);
  });
  it('discards dashboard changes and cancels chart edits without changing a panel', async () => {
    render(MetricDashboardBuilder,{dataset,value:dashboard(),onsave:vi.fn()});
    await fireEvent.click(screen.getByRole('button',{name:'Edit Latency'}));
    await fireEvent.input(screen.getByRole('textbox',{name:'Chart name'}),{target:{value:'Do not apply'}});
    await fireEvent.click(screen.getByRole('button',{name:'Cancel chart changes'}));
    expect(screen.queryByRole('region',{name:'Dashboard panel: Do not apply'})).toBeNull();
    await fireEvent.input(screen.getByRole('textbox',{name:'Dashboard name'}),{target:{value:'Temporary'}});
    await fireEvent.click(screen.getByRole('button',{name:'Discard dashboard changes'}));
    expect((screen.getByRole('textbox',{name:'Dashboard name'}) as HTMLInputElement).value).toBe('Services');
  });
  it('blocks saving mismatched time bounds', async () => {
    render(MetricDashboardBuilder,{dataset:{...dataset,to:dataset.to+60},value:dashboard(),onsave:vi.fn()});
    await fireEvent.input(screen.getByRole('textbox',{name:'Dashboard name'}),{target:{value:'Changed'}});
    expect(screen.getAllByRole('alert')).toHaveLength(2);
    expect((screen.getByRole('button',{name:'Save dashboard'}) as HTMLButtonElement).disabled).toBe(true);
  });
  it('explains an unavailable metric catalog and disables chart creation', () => {
    render(MetricDashboardBuilder,{dataset:{...dataset,metrics:[],observations:[]}});
    expect(screen.getByText('No metrics are available. Load a metric dataset to start building.')).toBeTruthy();
    expect((screen.getByRole('button',{name:'Create first chart'}) as HTMLButtonElement).disabled).toBe(true);
  });
  it('restores a dashboard saved by the local gallery host', async () => {
    localStorage.setItem('corridora-gallery:metric-dashboard:v1',JSON.stringify(dashboard()));
    render(MetricDashboardPreview);
    await screen.findByText('Restored the dashboard saved in this browser.');
    expect((screen.getByRole('textbox',{name:'Dashboard name'}) as HTMLInputElement).value).toBe('Services');
    expect(panelRegions()).toHaveLength(2);
    localStorage.clear();
  });
});
