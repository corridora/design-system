import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/svelte';
import MetricDashboardBuilder from '../src/lib/design-system/components/MetricDashboardBuilder.svelte';
import MetricDashboardPanel from '../src/lib/design-system/components/MetricDashboardPanel.svelte';
import MetricChartBuilder from '../src/lib/design-system/components/MetricChartBuilder.svelte';
import MetricVisualizationPicker from '../src/lib/design-system/components/MetricVisualizationPicker.svelte';
import MetricChartPreview from '../src/lib/design-system/components/MetricChartPreview.svelte';
import MetricDashboardPreview from '../src/gallery/MetricDashboardPreview.svelte';
import { createMetricChartConfig, prepareMetricChart, parseMetricChartConfig, metricChartDependencies, metricChartConfigErrors, metricChartFormulaError, metricChartTimeBounds } from '../src/lib/design-system/metric-chart';
import { copyMetricDashboard, createMetricDashboard, parseMetricDashboard, METRIC_DASHBOARD_PANEL_LIMIT, type MetricDashboardDefinition } from '../src/lib/design-system/metric-dashboard';
import { analyticsDataset as dataset, computedDataset } from '../src/gallery/fixtures';

function dashboard(): MetricDashboardDefinition {
  return {version:1,title:'Services',description:'',panels:['Latency','CPU'].map((title,index) => ({
    id:`panel-${index}`,title,width:'half',from:dataset.from,to:dataset.to,source:dataset.source,
    config:createMetricChartConfig(dataset,index === 0 ? 'request.duration' : 'process.cpu.utilization'),
  }))};
}
const panelRegions = () => screen.queryAllByRole('region',{name:/^Dashboard panel:/});
async function choosePanelAction(panel: HTMLElement, name: string) {
  await fireEvent.click(within(panel).getByRole('combobox',{name:/^Actions for /}));
  await fireEvent.click(within(panel).getByRole('option',{name}));
}

describe('metric data table pagination', () => {
  function chart() {
    const value=createMetricChartConfig(dataset); value.intervalSeconds=300;
    return {value,model:prepareMetricChart(dataset,value)};
  }
  it('keeps the chart frame while paging through every table row without zoom controls', async () => {
    const {container}=render(MetricChartPreview,chart());
    const plot=container.querySelector('.plot-frame')!;
    expect(screen.queryByRole('group',{name:'Chart time window'})).toBeNull();
    await fireEvent.click(screen.getByRole('tab',{name:'Data table'}));
    expect(container.querySelector('.plot-frame')).toBe(plot);
    expect((plot as HTMLElement).inert).toBe(true);
    expect(screen.queryByRole('button',{name:'Zoom in'})).toBeNull();
    const table=screen.getByRole('table',{name:'Metric chart bucket data'});
    expect(within(table).getAllByRole('row')).toHaveLength(5);
    expect(screen.getByText('Page 1 of 9')).toBeTruthy();
    expect((screen.getByRole('button',{name:'Previous page'}) as HTMLButtonElement).disabled).toBe(true);
    const records=new Set<string>();
    for (let page=0;page<9;page++) {
      table.querySelectorAll('tbody tr').forEach(row=>records.add(row.textContent!));
      if(page<8)await fireEvent.click(screen.getByRole('button',{name:'Next page'}));
    }
    expect(records.size).toBe(36);
    expect(screen.getByText('Page 9 of 9')).toBeTruthy();
    expect((screen.getByRole('button',{name:'Next page'}) as HTMLButtonElement).disabled).toBe(true);
    await fireEvent.click(screen.getByRole('tab',{name:'Chart'}));
    expect(container.querySelector('.plot-frame')).toBe(plot);
    expect((plot as HTMLElement).inert).toBe(false);
    expect(screen.queryByRole('button',{name:'Zoom out'})).toBeNull();
    await fireEvent.click(screen.getByRole('tab',{name:'Data table'}));
    expect(screen.getByText('Page 9 of 9')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button',{name:'First page'}));
    expect(screen.getByText('Page 1 of 9')).toBeTruthy();
  });
  it('fits rows to the available height and keeps the current records reachable after resize or isolation', async () => {
    const OriginalObserver=globalThis.ResizeObserver;
    const bounds=Element.prototype.getBoundingClientRect;
    let availableHeight=382, scrollbarHeight=0;
    const observers:{callback:()=>void;targets:Element[]}[]=[];
    vi.stubGlobal('ResizeObserver',class {
      targets:Element[]=[];
      constructor(callback:()=>void){observers.push({callback,targets:this.targets});}
      observe(target:Element){this.targets.push(target);}
      unobserve(){}
      disconnect(){}
    });
    const height=vi.spyOn(HTMLElement.prototype,'clientHeight','get').mockImplementation(function(){
      return this.classList.contains('table-viewport')?availableHeight:this.classList.contains('table-wrap')?availableHeight-2-scrollbarHeight:0;
    });
    const rect=vi.spyOn(Element.prototype,'getBoundingClientRect').mockImplementation(function(){
      return ['THEAD','TR'].includes(this.tagName)?{...bounds.call(this),height:40}:bounds.call(this);
    });
    try {
      render(MetricChartPreview,chart());
      await fireEvent.click(screen.getByRole('tab',{name:'Data table'}));
      await screen.findByText('Page 1 of 5');
      await fireEvent.click(screen.getByRole('button',{name:'Last page'}));
      expect(screen.getByText('Page 5 of 5')).toBeTruthy();
      availableHeight=222;
      observers.filter(observer=>observer.targets.some(target=>target.classList.contains('table-viewport'))).forEach(observer=>observer.callback());
      await screen.findByText('Page 9 of 9');
      const table=screen.getByRole('table',{name:'Metric chart bucket data'});
      expect(within(table).getAllByRole('row')).toHaveLength(5);
      availableHeight=242; scrollbarHeight=15;
      observers.filter(observer=>observer.targets.some(target=>target.classList.contains('table-viewport'))).forEach(observer=>observer.callback());
      await screen.findByText('Page 9 of 9');
      expect(within(table).getAllByRole('row')).toHaveLength(5);
      await fireEvent.click(screen.getAllByRole('button',{name:/^Show only /})[0]);
      await screen.findByText('Page 3 of 3');
      expect(within(table).getAllByRole('row')).toHaveLength(5);
      expect((screen.getByRole('button',{name:'Next page'}) as HTMLButtonElement).disabled).toBe(true);
    } finally {
      height.mockRestore(); rect.mockRestore(); vi.stubGlobal('ResizeObserver',OriginalObserver);
    }
  });
});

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
    const fixed=dashboard(); fixed.panels.forEach(panel=>delete panel.config.timeRange);
    expect(() => parseMetricDashboard(JSON.stringify(fixed),{...dataset,to:dataset.to+60})).toThrow(/time range/);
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
    expect(screen.queryByText('Choose a metric to start charting, or configure a calculated series.')).toBeNull();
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

describe('relative chart time ranges', () => {
  it('filters and buckets observations within the selected relative window', () => {
    const config=createMetricChartConfig(dataset); config.timeRange='15m'; config.intervalSeconds=300;
    const model=prepareMetricChart(dataset,config);
    expect(model.from).toBe(dataset.to-900_000);
    expect(model.to).toBe(dataset.to);
    expect(model.matchingObservations).toBe(90);
    expect(model.series).toHaveLength(3);
    expect(model.series.every(series=>series.points.length===3 && series.points.every(point=>point.timestamp>=model.from && point.timestamp<model.to))).toBe(true);
    expect(dataset.to-dataset.from).toBe(3_600_000);
  });
  it('preserves presets, rejects custom or absolute ranges, and discloses partial loaded coverage', () => {
    const config=createMetricChartConfig(dataset); config.timeRange='24h';
    expect(parseMetricChartConfig(JSON.stringify(config),dataset).timeRange).toBe('24h');
    const model=prepareMetricChart(dataset,config);
    expect(model.to-model.from).toBe(86_400_000);
    expect(model.matchingObservations).toBe(360);
    expect(model.warnings.some(warning=>warning.includes('only part of this relative time range'))).toBe(true);
    for(const timeRange of ['custom','2026-12-20',{from:dataset.from,to:dataset.to}]) {
      expect(()=>parseMetricChartConfig(JSON.stringify({...config,timeRange}),dataset)).toThrow(/predefined relative/);
    }
    delete config.timeRange;
    expect(parseMetricChartConfig(JSON.stringify(config),dataset).timeRange).toBeUndefined();
    expect(metricChartTimeBounds(dataset,config)).toEqual({from:dataset.from,to:dataset.to});
  });
  it('rolls saved widget presets forward with loaded data and records fresh bounds on save', async () => {
    const original=dashboard();
    original.panels[0].config.timeRange='15m';
    Object.assign(original.panels[0],metricChartTimeBounds(dataset,original.panels[0].config));
    const shifted={...dataset,from:dataset.from+3_600_000,to:dataset.to+3_600_000,
      observations:dataset.observations.map(observation=>({...observation,timestamp:observation.timestamp+3_600_000}))};
    const restored=parseMetricDashboard(JSON.stringify(original),shifted);
    expect(restored.panels[0].config.timeRange).toBe('15m');
    expect(prepareMetricChart(shifted,restored.panels[0].config).from).toBe(shifted.to-900_000);
    const invalid=copyMetricDashboard(original); invalid.panels[0].from--;
    expect(()=>parseMetricDashboard(JSON.stringify(invalid),shifted)).toThrow(/invalid relative time bounds/);
    const onsave=vi.fn();
    render(MetricDashboardBuilder,{dataset:shifted,value:restored,onsave});
    expect(screen.queryByRole('alert')).toBeNull();
    await fireEvent.input(screen.getByRole('textbox',{name:'Dashboard name'}),{target:{value:'Rolling dashboard'}});
    await fireEvent.click(screen.getByRole('button',{name:'Save dashboard'}));
    await waitFor(()=>expect(onsave).toHaveBeenCalledOnce());
    expect(onsave.mock.calls[0][0].panels[0]).toMatchObject({from:shifted.to-900_000,to:shifted.to,config:{timeRange:'15m'}});
  });
  it('offers only relative presets in General and saves the selected range from Preview', async () => {
    const onaddtodashboard=vi.fn();
    render(MetricChartBuilder,{dataset,presentation:'modal',onaddtodashboard});
    const dialog=screen.getByRole('dialog');
    const range=within(dialog).getByRole('combobox',{name:'Time range'});
    await fireEvent.click(range);
    const options=within(dialog).getAllByRole('option');
    expect(options.every(option=>option.textContent?.startsWith('Last '))).toBe(true);
    expect(within(dialog).queryByRole('option',{name:/custom/i})).toBeNull();
    expect(dialog.querySelector('input[type="date"], input[type="datetime-local"]')).toBeNull();
    await fireEvent.click(within(dialog).getByRole('option',{name:'Last 15 minutes'}));
    await fireEvent.click(within(dialog).getByRole('tab',{name:'Preview',exact:true}));
    expect(within(dialog).getByText('90 matching observations')).toBeTruthy();
    await fireEvent.click(within(dialog).getByRole('button',{name:'Save',exact:true}));
    await waitFor(()=>expect(onaddtodashboard).toHaveBeenCalledOnce());
    expect(onaddtodashboard.mock.calls[0][0]).toMatchObject({from:dataset.to-900_000,to:dataset.to,config:{timeRange:'15m'}});
  });
});

function computedConfig() {
  const config=createMetricChartConfig(computedDataset);
  config.metrics=[]; config.intervalSeconds=300;
  config.formula={enabled:true,expression:'queued / capacity * 100',label:'Queue utilization',unit:'%',axis:'left',
    inputs:[{metric:'queue.depth',alias:'queued'},{metric:'queue.capacity',alias:'capacity'}]};
  return config;
}

describe('computed metric inputs and aliases', () => {
  it('calculates from independent inputs, including observations absent from the metric catalog', () => {
    const config=computedConfig();
    expect(computedDataset.metrics.some(metric=>metric.name==='queue.capacity')).toBe(false);
    expect(metricChartConfigErrors(config,computedDataset)).toEqual([]);
    expect(metricChartDependencies(config)).toEqual(['queue.depth','queue.capacity']);
    const model=prepareMetricChart(computedDataset,config);
    expect(model.series).toHaveLength(3);
    expect(model.series.every(series=>series.metric==='__formula__' && series.metricLabel==='Queue utilization')).toBe(true);
    const queued=createMetricChartConfig(computedDataset,'queue.depth'); queued.intervalSeconds=300;
    const baseline=prepareMetricChart(computedDataset,queued);
    for (const series of model.series) {
      const source=baseline.series.find(entry=>entry.attributes['service.name']===series.attributes['service.name'])!;
      expect(series.points.map(point=>point.value)).toEqual(source.points.map(point=>point.value! / 50 * 100));
    }
  });
  it('keeps source metrics off the chart and does not change inputs when chart selections change', () => {
    const config=computedConfig(); config.metrics=['process.cpu.utilization']; config.chartType='table';
    const model=prepareMetricChart(computedDataset,config);
    expect(model.series.every(series=>['process.cpu.utilization','__formula__'].includes(series.metric))).toBe(true);
    expect(model.series.filter(series=>series.metric==='__formula__')).toHaveLength(3);
    config.metrics=[];
    expect(prepareMetricChart(computedDataset,config).series.filter(series=>series.metric==='__formula__')).toEqual(model.series.filter(series=>series.metric==='__formula__'));
  });
  it('retains gaps for missing inputs, zero denominators, and mismatched groups', () => {
    const config=computedConfig(); config.missing='zero';
    const missing=prepareMetricChart(dataset,config);
    expect(missing.series.every(series=>series.points.every(point=>point.value===null))).toBe(true);
    expect(missing.warnings.some(warning=>warning.includes('capacity (queue.capacity)'))).toBe(true);
    const zero={...computedDataset,observations:computedDataset.observations.map(observation=>observation.metric==='queue.capacity'?{...observation,value:0}:observation)};
    expect(prepareMetricChart(zero,config).series.every(series=>series.points.every(point=>point.value===null))).toBe(true);
    const mismatch={...computedDataset,observations:computedDataset.observations.map(observation=>observation.metric==='queue.capacity'?{...observation,attributes:{...observation.attributes,'service.name':'other'}}:observation)};
    expect(prepareMetricChart(mismatch,config).series.every(series=>series.points.every(point=>point.value===null))).toBe(true);
  });
  it('validates aliases, unknown references, and counter semantics without executing expressions', () => {
    const config=computedConfig();
    expect(metricChartFormulaError('queued + capacity',config.formula.inputs!)).toBe('');
    expect(metricChartFormulaError('Queued + capacity',config.formula.inputs!)).toContain('Queued');
    expect(metricChartFormulaError('queued.constructor()',config.formula.inputs!)).not.toBe('');
    config.formula.inputs![1].alias='queued';
    expect(metricChartConfigErrors(config,computedDataset).join(' ')).toContain('unique alias');
    config.formula.inputs![1].alias='bad alias';
    expect(metricChartConfigErrors(config,computedDataset).join(' ')).toContain('Aliases must start');
    config.formula.inputs![1].alias='capacity'; config.transform='rate';
    expect(metricChartConfigErrors(config,computedDataset)).toContain('Rate and increase require cumulative counter metrics.');
  });
  it('round-trips independent inputs and aliases in chart views and formula-only dashboards', () => {
    const config=computedConfig();
    expect(parseMetricChartConfig(JSON.stringify(config),dataset)).toEqual(config);
    const saved=dashboard(); saved.panels[0].config=config;
    expect(parseMetricDashboard(JSON.stringify(saved),dataset)).toEqual(saved);
    const copy=copyMetricDashboard(saved); copy.panels[0].config.formula.inputs![0].alias='changed';
    expect(saved.panels[0].config.formula.inputs![0].alias).toBe('queued');
    const invalid=JSON.parse(JSON.stringify(config)); invalid.formula.inputs[1].alias='queued';
    expect(()=>parseMetricChartConfig(JSON.stringify(invalid),dataset)).toThrow(/unique alias/);
    invalid.formula.enabled=false; invalid.formula.inputs=[{metric:'',alias:'A'}];
    expect(parseMetricChartConfig(JSON.stringify(invalid),dataset).formula.inputs).toEqual([{metric:'',alias:'A'}]);
  });
  it('preserves legacy A/B formulas and their saved views', () => {
    const config=createMetricChartConfig(computedDataset,'queue.depth');
    config.metrics=['queue.depth','process.cpu.utilization']; config.chartType='table'; config.intervalSeconds=300;
    config.formula={enabled:true,expression:'A / B * 100',label:'Legacy ratio',unit:'%',axis:'right'};
    const restored=parseMetricChartConfig(JSON.stringify(config),computedDataset);
    expect(restored.formula.inputs).toBeUndefined();
    expect(prepareMetricChart(computedDataset,restored)).toEqual(prepareMetricChart(computedDataset,config));
    expect(prepareMetricChart(computedDataset,restored).series.filter(series=>series.metric==='__formula__').every(series=>series.points.every(point=>point.value!==null))).toBe(true);
  });
  it('selects an unplotted catalog metric, enters an unlisted name, and promotes their aliases', async () => {
    const config=createMetricChartConfig(computedDataset,'queue.depth');
    config.formula={enabled:true,expression:'A',label:'Queue utilization',unit:'%',axis:'right',inputs:[{metric:'queue.depth',alias:'A'}]};
    const onaddtodashboard=vi.fn();
    render(MetricChartBuilder,{dataset:computedDataset,initialConfig:JSON.stringify(config),onaddtodashboard});
    await fireEvent.click(screen.getByRole('button',{name:'Expand Advanced settings'}));
    await fireEvent.click(screen.getByRole('button',{name:'Expand Formula'}));
    await fireEvent.input(screen.getByRole('textbox',{name:'Alias 1'}),{target:{value:'queued'}});
    expect((screen.getByRole('textbox',{name:'Formula'}) as HTMLInputElement).value).toBe('queued');
    await fireEvent.click(screen.getByRole('button',{name:'Add formula input'}));
    const input=screen.getByRole('combobox',{name:'Input metric 2'});
    await fireEvent.input(input,{target:{value:'CPU'}});
    await fireEvent.click(await screen.findByRole('option',{name:/CPU utilization/}));
    expect((input as HTMLInputElement).value).toBe('process.cpu.utilization');
    await fireEvent.input(input,{target:{value:'queue.capacity'}});
    await fireEvent.keyDown(input,{key:'Enter'});
    await fireEvent.input(screen.getByRole('textbox',{name:'Alias 2'}),{target:{value:'capacity'}});
    await fireEvent.input(screen.getByRole('textbox',{name:'Formula'}),{target:{value:'queued / capacity * 100'}});
    await fireEvent.input(screen.getByRole('textbox',{name:'Computed metric alias'}),{target:{value:'Queue usage'}});
    await fireEvent.click(screen.getByRole('button',{name:'Remove Queue depth'}));
    await fireEvent.click(screen.getByRole('button',{name:'Add to dashboard'}));
    await waitFor(()=>expect(onaddtodashboard).toHaveBeenCalledOnce());
    expect(onaddtodashboard.mock.calls[0][0].config).toMatchObject({metrics:[],formula:{label:'Queue usage',expression:'queued / capacity * 100',
      inputs:[{metric:'queue.depth',alias:'queued'},{metric:'queue.capacity',alias:'capacity'}]}});
  });
  it('retains legacy formula inputs when their plotted metrics are removed', async () => {
    const config=createMetricChartConfig(computedDataset,'queue.depth'); config.metrics=['queue.depth','process.cpu.utilization'];
    config.formula={enabled:true,expression:'A / B',label:'Ratio',unit:'%',axis:'right'};
    const onaddtodashboard=vi.fn();
    render(MetricChartBuilder,{dataset:computedDataset,initialConfig:JSON.stringify(config),onaddtodashboard});
    await fireEvent.click(screen.getByRole('button',{name:'Remove Queue depth'}));
    await fireEvent.click(screen.getByRole('button',{name:'Add to dashboard'}));
    await waitFor(()=>expect(onaddtodashboard).toHaveBeenCalledOnce());
    expect(onaddtodashboard.mock.calls[0][0].config).toMatchObject({metrics:['process.cpu.utilization'],formula:{
      inputs:[{metric:'queue.depth',alias:'A'},{metric:'process.cpu.utilization',alias:'B'}]}});
  });
});

describe('dashboard composition', () => {
  it('creates and edits a chart from an empty dashboard', async () => {
    const onsave=vi.fn();
    render(MetricDashboardBuilder,{dataset,value:createMetricDashboard('Service health'),onsave});
    await fireEvent.click(screen.getByRole('button',{name:'Create first chart'}));
    await fireEvent.input(screen.getByRole('textbox',{name:'Chart name'}),{target:{value:'Latency'}});
    await fireEvent.click(screen.getByRole('button',{name:/^Values:/}));
    const createDialog=screen.getByRole('dialog',{name:'Latency'});
    expect(within(createDialog).getByRole('heading',{name:'Latency'})).toBeTruthy();
    await fireEvent.click(within(createDialog).getByRole('tab',{name:'Preview',exact:true}));
    expect(within(createDialog).queryByRole('textbox',{name:'Chart name'})).toBeNull();
    await fireEvent.click(within(createDialog).getByRole('button',{name:'Save',exact:true}));
    await screen.findByRole('region',{name:'Dashboard panel: Latency'});
    await fireEvent.click(screen.getByRole('button',{name:'Edit Latency'}));
    await fireEvent.input(screen.getByRole('textbox',{name:'Chart name'}),{target:{value:'Latest latency'}});
    await fireEvent.click(screen.getByRole('button',{name:'Save',exact:true}));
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
    await choosePanelAction(first,'Duplicate');
    expect(panelRegions()).toHaveLength(3);
    const copy=screen.getByRole('region',{name:'Dashboard panel: Latency (copy)'});
    await choosePanelAction(copy,'Move earlier');
    expect(panelRegions()[0].getAttribute('aria-label')).toBe('Dashboard panel: Latency (copy)');
    await choosePanelAction(copy,'Full width');
    await choosePanelAction(copy,'Remove');
    expect(panelRegions()).toHaveLength(2);
    await fireEvent.click(screen.getByRole('button',{name:'Undo remove'}));
    expect(panelRegions()).toHaveLength(3);
    await fireEvent.click(screen.getByRole('button',{name:'Save dashboard'}));
    await waitFor(()=>expect(onsave).toHaveBeenCalledOnce());
    const saved=onsave.mock.calls[0][0];
    expect(saved.panels[0]).toMatchObject({title:'Latency (copy)',width:'full'});
    expect(saved.panels[0].id).not.toBe(saved.panels[1].id);
  });
  it('searches and repeats combobox actions with the keyboard while respecting disabled operations', async () => {
    const onduplicate=vi.fn(), onmove=vi.fn();
    const {rerender}=render(MetricDashboardPanel,{panel:dashboard().panels[0],dataset,editable:true,first:true,last:true,onduplicate,onmove});
    const actions=screen.getByRole('combobox',{name:'Actions for Latency'});
    await fireEvent.focus(actions);
    expect((screen.getByRole('option',{name:'Move earlier'}) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('option',{name:'Move later'}) as HTMLButtonElement).disabled).toBe(true);
    await fireEvent.keyDown(actions,{key:'ArrowDown'});
    await fireEvent.keyDown(actions,{key:'Enter'});
    expect(onduplicate).toHaveBeenCalledOnce();
    expect((actions as HTMLInputElement).value).toBe('Actions');
    expect(actions.getAttribute('aria-expanded')).toBe('false');
    await fireEvent.input(actions,{target:{value:'Move'}});
    await fireEvent.keyDown(actions,{key:'ArrowDown'});
    await fireEvent.keyDown(actions,{key:'Enter'});
    expect(onmove).not.toHaveBeenCalled();
    await fireEvent.keyDown(actions,{key:'Escape'});
    await fireEvent.input(actions,{target:{value:'Duplicate'}});
    await fireEvent.keyDown(actions,{key:'Enter'});
    expect(onduplicate).toHaveBeenCalledTimes(2);
    await rerender({disabled:true});
    expect((actions as HTMLInputElement).disabled).toBe(true);
    await rerender({editable:false});
    expect(screen.queryByRole('combobox',{name:'Actions for Latency'})).toBeNull();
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
    await fireEvent.click(screen.getByRole('button',{name:'Cancel',exact:true}));
    expect(screen.queryByRole('region',{name:'Dashboard panel: Do not apply'})).toBeNull();
    await fireEvent.input(screen.getByRole('textbox',{name:'Dashboard name'}),{target:{value:'Temporary'}});
    await fireEvent.click(screen.getByRole('button',{name:'Discard dashboard changes'}));
    expect((screen.getByRole('textbox',{name:'Dashboard name'}) as HTMLInputElement).value).toBe('Services');
  });
  it('keeps criteria across modal tabs, cancels the draft, and restores focus to Edit', async () => {
    render(MetricDashboardBuilder,{dataset,value:dashboard(),onsave:vi.fn()});
    const edit=screen.getByRole('button',{name:'Edit Latency'});
    edit.focus();
    await fireEvent.click(edit);
    const dialog=screen.getByRole('dialog',{name:'Latency'});
    const footer=dialog.querySelector('footer')!;
    expect(within(within(dialog).getByRole('tablist',{name:'Widget editor'})).getAllByRole('tab').map(tab=>tab.textContent)).toEqual(['General','Filter','Group & Sort','Trim','Chart Axes','Formula','Preview']);
    expect(within(dialog).queryByText('Advanced settings')).toBeNull();
    expect(within(footer).getAllByRole('button').map(button=>button.textContent)).toEqual(['Cancel','Save']);
    expect(within(dialog).queryByRole('button',{name:'Close',exact:true})).toBeNull();
    await fireEvent.input(within(dialog).getByRole('textbox',{name:'Chart name'}),{target:{value:'Draft widget'}});
    await fireEvent.click(within(dialog).getByRole('button',{name:/^Bars:/}));
    await fireEvent.click(within(dialog).getByRole('tab',{name:'Preview',exact:true}));
    expect(within(dialog).getByRole('tabpanel',{name:'Preview'})).toBeTruthy();
    expect(screen.getByRole('dialog',{name:'Draft widget'})).toBe(dialog);
    await fireEvent.click(within(dialog).getByRole('tab',{name:'General'}));
    expect((within(dialog).getByRole('textbox',{name:'Chart name'}) as HTMLInputElement).value).toBe('Draft widget');
    expect(within(dialog).getByRole('button',{name:/^Bars:/}).getAttribute('aria-pressed')).toBe('true');
    await fireEvent.click(within(footer).getByRole('button',{name:'Cancel',exact:true}));
    await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
    expect(screen.getByRole('region',{name:'Dashboard panel: Latency'})).toBeTruthy();
    expect(screen.queryByRole('region',{name:'Dashboard panel: Draft widget'})).toBeNull();
    await waitFor(()=>expect(document.activeElement).toBe(edit));
    await fireEvent.click(edit);
    expect((screen.getByRole('textbox',{name:'Chart name'}) as HTMLInputElement).value).toBe('Latency');
    await fireEvent(screen.getByRole('dialog',{name:'Latency'}),new Event('close'));
    await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
  });
  it('blocks invalid modal saves and keeps a failed widget save open for retry', async () => {
    const onaddtodashboard=vi.fn().mockRejectedValueOnce(new Error('Could not update widget')).mockResolvedValue(undefined);
    render(MetricChartBuilder,{dataset,presentation:'modal',initialTitle:'Widget',onaddtodashboard});
    const dialog=screen.getByRole('dialog',{name:'Widget'});
    await fireEvent.input(within(dialog).getByRole('textbox',{name:'Chart name'}),{target:{value:' '}});
    expect((within(dialog).getByRole('button',{name:'Save',exact:true}) as HTMLButtonElement).disabled).toBe(true);
    await fireEvent.input(within(dialog).getByRole('textbox',{name:'Chart name'}),{target:{value:'Keep this widget'}});
    await fireEvent.click(within(dialog).getByRole('button',{name:'Save',exact:true}));
    await screen.findByText('Could not update widget');
    expect(screen.getByRole('dialog',{name:'Keep this widget'})).toBeTruthy();
    expect((within(dialog).getByRole('textbox',{name:'Chart name'}) as HTMLInputElement).value).toBe('Keep this widget');
    await fireEvent.click(within(dialog).getByRole('tab',{name:'Preview',exact:true}));
    await fireEvent.click(within(dialog).getByRole('button',{name:'Save',exact:true}));
    await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
    expect(onaddtodashboard).toHaveBeenCalledTimes(2);
  });
  it('prevents native dismissal and duplicate saves while a widget save is pending', async () => {
    let finish:()=>void=()=>{};
    const onaddtodashboard=vi.fn(()=>new Promise<void>(resolve=>{finish=resolve;})), oncancel=vi.fn();
    render(MetricChartBuilder,{dataset,presentation:'modal',initialTitle:'Pending widget',onaddtodashboard,oncancel});
    const dialog=screen.getByRole('dialog',{name:'Pending widget'});
    await fireEvent.click(within(dialog).getByRole('button',{name:'Save',exact:true}));
    expect((within(dialog).getByRole('button',{name:'Saving…'}) as HTMLButtonElement).disabled).toBe(true);
    expect((within(dialog).getByRole('button',{name:'Cancel'}) as HTMLButtonElement).disabled).toBe(true);
    const cancel=new Event('cancel',{cancelable:true});
    await fireEvent(dialog,cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(oncancel).not.toHaveBeenCalled();
    finish();
    await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());
    expect(onaddtodashboard).toHaveBeenCalledOnce();
    expect(oncancel).not.toHaveBeenCalled();
  });
  it('blocks saving mismatched legacy fixed time bounds', async () => {
    const fixed=dashboard(); fixed.panels.forEach(panel=>delete panel.config.timeRange);
    render(MetricDashboardBuilder,{dataset:{...dataset,to:dataset.to+60},value:fixed,onsave:vi.fn()});
    await fireEvent.input(screen.getByRole('textbox',{name:'Dashboard name'}),{target:{value:'Changed'}});
    expect(screen.getAllByRole('alert')).toHaveLength(2);
    expect((screen.getByRole('button',{name:'Save dashboard'}) as HTMLButtonElement).disabled).toBe(true);
  });
  it('allows exact-name computed authoring when the loaded catalog is empty', async () => {
    render(MetricDashboardBuilder,{dataset:{...dataset,metrics:[],observations:[]}});
    expect(screen.getByText('No metrics are listed. Enter an exact metric name in a calculated series to continue.')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button',{name:'Create first chart'}));
    await fireEvent.click(screen.getByRole('tab',{name:'Formula',exact:true}));
    await fireEvent.click(screen.getByRole('checkbox',{name:'Add a calculated series'}));
    await fireEvent.click(screen.getByRole('button',{name:'Add formula input'}));
    expect(screen.getByRole('combobox',{name:'Input metric 1'})).toBeTruthy();
  });
  it('keeps gallery changes as a discardable draft without a browser-save action', async () => {
    render(MetricDashboardPreview);
    expect(screen.queryByRole('button',{name:'Save in this browser'})).toBeNull();
    expect((screen.getByRole('textbox',{name:'Dashboard name'}) as HTMLInputElement).value).toBe('Service health');
    await fireEvent.input(screen.getByRole('textbox',{name:'Dashboard name'}),{target:{value:'Draft name'}});
    expect(screen.getByText('Unsaved changes')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button',{name:'Discard dashboard changes'}));
    expect((screen.getByRole('textbox',{name:'Dashboard name'}) as HTMLInputElement).value).toBe('Service health');
    expect(screen.getByText('No unsaved changes')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button',{name:'Add chart'}));
    expect(screen.getByRole('dialog',{name:'Untitled widget'})).toBeTruthy();
  });
  it('retains filter, grouping, trim, and axis drafts across the dedicated modal tabs', async () => {
    const onaddtodashboard=vi.fn();
    render(MetricChartBuilder,{dataset,presentation:'modal',onaddtodashboard});
    const dialog=screen.getByRole('dialog');
    const chooseTab=async(name:string)=>fireEvent.click(within(dialog).getByRole('tab',{name,exact:true}));
    await fireEvent.input(within(dialog).getByRole('textbox',{name:'Chart name'}),{target:{value:'Tabbed widget'}});
    await chooseTab('Filter');
    await fireEvent.input(within(dialog).getByRole('combobox',{name:'Add filter'}),{target:{value:'service.name:checkout'}});
    expect((within(dialog).getByRole('button',{name:'Save',exact:true}) as HTMLButtonElement).disabled).toBe(true);
    await chooseTab('Preview');
    expect(within(dialog).getByText('Finish the pending filter on the Filter tab before saving.')).toBeTruthy();
    await chooseTab('Filter');
    const filter=within(dialog).getByRole('combobox',{name:'Add filter'});
    expect((filter as HTMLInputElement).value).toBe('service.name:checkout');
    await fireEvent.keyDown(filter,{key:'Enter'});
    await waitFor(()=>expect((within(dialog).getByRole('button',{name:'Save',exact:true}) as HTMLButtonElement).disabled).toBe(false));
    await chooseTab('Group & Sort');
    await fireEvent.input(within(dialog).getByRole('spinbutton',{name:'Series per metric'}),{target:{value:'4'}});
    await chooseTab('Trim');
    await fireEvent.input(within(dialog).getByRole('spinbutton',{name:'Minimum (inclusive)'}),{target:{value:'25'}});
    await chooseTab('Chart Axes');
    await fireEvent.input(within(dialog).getByRole('spinbutton',{name:'left minimum'}),{target:{value:'50'}});
    await chooseTab('Formula');
    expect(within(dialog).getByRole('checkbox',{name:'Add a calculated series'})).toBeTruthy();
    await chooseTab('Trim');
    expect((within(dialog).getByRole('spinbutton',{name:'Minimum (inclusive)'}) as HTMLInputElement).value).toBe('25');
    await chooseTab('Group & Sort');
    expect((within(dialog).getByRole('spinbutton',{name:'Series per metric'}) as HTMLInputElement).value).toBe('4');
    await chooseTab('Chart Axes');
    expect((within(dialog).getByRole('spinbutton',{name:'left minimum'}) as HTMLInputElement).value).toBe('50');
    await chooseTab('Preview');
    await fireEvent.click(within(dialog).getByRole('button',{name:'Save',exact:true}));
    await waitFor(()=>expect(onaddtodashboard).toHaveBeenCalledOnce());
    expect(onaddtodashboard.mock.calls[0][0]).toMatchObject({title:'Tabbed widget',config:{limit:4,axes:{left:{min:50}},conditions:[{key:'service.name',operator:'eq',value:'checkout'}]}});
  });
});
