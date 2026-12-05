import type {Point} from './types.js';

export interface ChartLine {data:Point[];label:string}
export const chartReferencePoints=(data:Point[],lines:ChartLine[])=>data.length?data:lines.find(line=>line.data.length)?.data??[];

const ISO_INSTANT=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const DAY_MS=24*60*60*1000;
const stripYear=(date:string)=>date.replace(/^\d{4}[-./]|[-./]\d{4}$/,'');
type TimeFormatter=(value:number)=>string;
/** Fallback when no account formatter is given: UTC, 24-hour, matching formatDateTime's shape. */
const utcFormat:TimeFormatter=value=>{const iso=new Date(value).toISOString();return `${iso.slice(5,7)}/${iso.slice(8,10)}/${iso.slice(0,4)} ${iso.slice(11,19)}`;};

/** Short axis tick for an instant: "23:34" within a day; date and time (no year) when the range spans days. */
export function chartTimeTick(value:number,spanMs:number,fmtTime:TimeFormatter=utcFormat):string {
  const text=fmtTime(value),split=text.lastIndexOf(' ');
  if(split<0)return text;
  const time=text.slice(split+1,split+6),date=stripYear(text.slice(0,split));
  return spanMs>3*DAY_MS?date:spanMs>DAY_MS?`${date} ${time}`:time;
}

const FORMATTED_INSTANT=/^(\S+) (\d{2}):(\d{2})(?::\d{2})?$/;

/** Shorten labels already shaped like formatDateTime ("<date> HH:mm:ss"); dates show only across days. */
function formattedTicks(picked:string[],points:readonly Pick<Point,'label'>[]):string[]|null {
  const first=FORMATTED_INSTANT.exec(points[0]?.label??''),last=FORMATTED_INSTANT.exec(points[points.length-1]?.label??'');
  if(!first || !last || !picked.every(label=>!label || FORMATTED_INSTANT.test(label)))return null;
  const days=new Set(points.map(point=>FORMATTED_INSTANT.exec(point.label)?.[1]).filter(Boolean)).size;
  const minutes=(match:RegExpExecArray)=>Number(match[2])*60+Number(match[3]);
  const spansDays=days>2 || (days===2 && minutes(last)>=minutes(first));
  return picked.map(label=>{
    const match=FORMATTED_INSTANT.exec(label);
    return !match?'':spansDays?`${stripYear(match[1]!)} ${match[2]}:${match[3]}`:`${match[2]}:${match[3]}`;
  });
}

/** Use the same four time labels in line and temporal histogram views; instants become short ticks. */
export function chartAxisLabels(points:readonly Pick<Point,'label'>[],fmtTime?:TimeFormatter):string[] {
  const picked=[0,1/3,2/3,1].map(fraction=>points[Math.round((points.length-1)*fraction)]?.label??'');
  const first=Date.parse(points[0]?.label??''),last=Date.parse(points[points.length-1]?.label??'');
  if(picked.every(label=>!label || ISO_INSTANT.test(label)) && Number.isFinite(first) && Number.isFinite(last))
    return picked.map(label=>label?chartTimeTick(Date.parse(label),Math.abs(last-first),fmtTime):'');
  return formattedTicks(picked,points)??picked;
}

/** Match the uniformly spaced positions used by the chart's polylines. */
export function nearestChartIndex(fraction:number,length:number):number|null {
  if(!Number.isFinite(fraction) || !Number.isSafeInteger(length) || length<1)return null;
  return Math.round(Math.max(0,Math.min(1,fraction))*(length-1));
}

export function chartTooltipValues(data:Point[],lines:ChartLine[],index:number,seriesLabel='Value') {
  const reference=chartReferencePoints(data,lines);
  if(!Number.isSafeInteger(index) || index<0 || index>=reference.length)return null;
  const fraction=reference.length>1?index/(reference.length-1):0;
  const entries=[...(data.length?[{data,label:seriesLabel}]:[]),...lines];
  return {label:reference[index].label,values:entries.map(line=>{
    const pointIndex=nearestChartIndex(fraction,line.data.length),point=pointIndex===null?undefined:line.data[pointIndex];
    return {label:line.label,value:point?.value,pointLabel:point?.label};
  })};
}

const number=new Intl.NumberFormat('en',{maximumSignificantDigits:15});
export function chartTooltipValue(value:number|undefined,unit=''):string {
  if(value===undefined || !Number.isFinite(value))return 'No data';
  if(unit==='s')return Math.abs(value)<1?`${number.format(value*1000)} ms`:`${number.format(value)} s`;
  return `${number.format(value)}${unit?(unit==='%'?'%':` ${unit}`):''}`;
}
