export interface Thread {
  id: string; title: string; user_id: string; created_at: string; updated_at: string;
  template_id?:string|null;state?:Record<string,unknown>;shared?:boolean;share_token?:string|null;
}
export interface Stitch {
  id: string; thread_id: string; user_id: string; timeline_order: number;
  snapshot: Record<string, unknown>; notes: string | null;
  attachments: {type: string; id: string; label?: string; metadata?: Record<string,unknown>}[];
  hidden?: boolean; author_username?: string; author_first_name?: string; author_last_name?: string;
  created_at: string; updated_at: string;
}
export interface ThreadPage { threads: Thread[]; meta: {limit:number;offset:number;has_more:boolean;total:number} }
export async function threadRequest<T>(path: string, options: {body?:unknown;signal?:AbortSignal;query?:URLSearchParams;organizationId?:string}={}, perform: typeof fetch=fetch): Promise<T> {
  const response=await perform(`/thread-api/${path}${options.query?.size?`?${options.query}`:''}`,{
    method:options.body===undefined?'GET':'POST',credentials:'same-origin',signal:options.signal,
    headers:{accept:'application/json',...(options.body===undefined?{}:{'content-type':'application/json',
      ...(options.organizationId?{'x-corridora-organization-id':options.organizationId}:{})})},
    ...(options.body===undefined?{}:{body:JSON.stringify(options.body)}),
  });
  const body=await response.json().catch(()=>null);
  if(!response.ok)throw new Error(response.status===401?'Sign in to access threads.':body?.message??body?.error??`Threads API request failed (${response.status}).`);
  if(!body||typeof body!=='object')throw new Error('Invalid response from the Threads API.');
  return body as T;
}
export const stitchAuthor = (stitch:Stitch) => [stitch.author_first_name,stitch.author_last_name].filter(Boolean).join(' ')||stitch.author_username||'Unknown author';
/** Timeline order is assigned by the server, never by the filtered display position. */
export const orderedStitches = (stitches:Stitch[]) => [...stitches].sort((a,b)=>a.timeline_order-b.timeline_order||a.created_at.localeCompare(b.created_at)||a.id.localeCompare(b.id));
export function filterStitches(stitches:Stitch[],query:string):Stitch[]{
  const needle=query.trim().toLocaleLowerCase();
  return orderedStitches(stitches).filter(stitch=>!needle||[stitch.notes,stitch.snapshot.title,stitch.snapshot.surface,stitchAuthor(stitch),`Stitch ${stitch.timeline_order}`].some(value=>typeof value==='string'&&value.toLocaleLowerCase().includes(needle)));
}
