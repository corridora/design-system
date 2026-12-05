import { isAbsoluteDateInput } from './date-input.js';
function instant(value:string):bigint {
  const normalized=value.includes('T')?value:`${value.replace(' ','T')}Z`;
  if(!isAbsoluteDateInput(normalized))throw new Error('The recording timestamp is invalid.');
  const fraction=/\.(\d{1,9})(?:Z|[+-]\d{2}:\d{2})$/.exec(normalized)?.[1]??'';
  return BigInt(Date.parse(normalized))*1_000_000n+BigInt(fraction.padEnd(9,'0').slice(3));
}
export function replayPositionTimestamp(start:string,seconds:number):string {
  const time=Number.isFinite(seconds)?Math.max(0,seconds):0,whole=Math.floor(time);
  const ns=instant(start)+BigInt(whole)*1_000_000_000n+BigInt(Math.round((time-whole)*1_000_000_000));
  const second=ns>=0n?ns/1_000_000_000n:(ns-999_999_999n)/1_000_000_000n;
  return new Date(Number(second*1000n)).toISOString().replace(/\.\d{3}Z$/,`.${(ns-second*1_000_000_000n).toString().padStart(9,'0')}Z`);
}
export function playbackClock(seconds:number):string {
  const whole=Math.floor(Number.isFinite(seconds)?Math.max(0,seconds):0);
  return `${Math.floor(whole/60)}:${String(whole%60).padStart(2,'0')}`;
}
