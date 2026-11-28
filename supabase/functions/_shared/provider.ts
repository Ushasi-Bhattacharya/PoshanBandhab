import { AppError } from './cors.ts';
export interface Quota { used: number | null; remaining: number | null; request: number | null; observedAt: string | null; }
export let quota: Quota = { used: null, remaining: null, request: null, observedAt: null };
const cache = new Map<string, { expires: number; data: unknown }>();
const pending = new Map<string, Promise<unknown>>();
let queue = Promise.resolve(); let lastCall = 0; let blockedUntil = 0;
const numeric = (h: Headers, k: string) => h.get(k) === null ? null : Number(h.get(k));
export function configured() { return !!Deno.env.get('SPOONACULAR_API_KEY'); }
export async function spoon<T>(path: string, params: Record<string,string> = {}, body?: unknown): Promise<T> {
 if (!configured()) throw new AppError(503, 'Spoonacular is not configured in server secrets.');
 const now = Date.now(); for (const [key, entry] of cache) if (entry.expires <= now) cache.delete(key);
 const key = JSON.stringify([path,params,body]); const hit = cache.get(key);
 if(hit) return hit.data as T;
 if (pending.has(key)) return await pending.get(key) as T;
 const run = async () => {
  if (Date.now()<blockedUntil) throw new AppError(429, 'Spoonacular is temporarily rate-limited or out of quota. Try again later.');
  await new Promise(r=>setTimeout(r, Math.max(0,1100-(Date.now()-lastCall)))); lastCall=Date.now();
  const url=new URL(`https://api.spoonacular.com${path}`); Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v)); url.searchParams.set('apiKey',Deno.env.get('SPOONACULAR_API_KEY')!);
  let res: Response;
  try { res=await fetch(url,{ method:body?'POST':'GET', headers:body?{'Content-Type':'application/json'}:{}, body:body?JSON.stringify(body):undefined, signal:AbortSignal.timeout(25000) }); }
  catch { throw new AppError(502, 'Spoonacular could not be reached. Please retry.'); }
  quota={used:numeric(res.headers,'X-API-Quota-Used'),remaining:numeric(res.headers,'X-API-Quota-Left'),request:numeric(res.headers,'X-API-Quota-Request'),observedAt:new Date().toISOString()};
  if(!res.ok) {
   if(res.status===402) { blockedUntil=new Date().setUTCHours(24,0,0,0); cache.clear(); throw new AppError(402,'Spoonacular quota or subscription access is exhausted. Review your API dashboard.'); }
   if(res.status===429) { blockedUntil=Date.now()+Math.min(300,Number(res.headers.get('Retry-After'))||60)*1000; throw new AppError(429,'Spoonacular rate limit reached. Wait before retrying.'); }
   if(res.status===401||res.status===403) { cache.clear(); throw new AppError(503,'Spoonacular rejected the server credentials or this endpoint is not included in your subscription.'); }
   throw new AppError(502,`Spoonacular could not complete this request (HTTP ${res.status}).`);
  }
  const data: unknown=await res.json(); if(data && typeof data==='object' && !Array.isArray(data)) Object.assign(data,{_receivedAt:Date.now()}); if(cache.size>=100) cache.delete(cache.keys().next().value!);
  cache.set(key,{expires:Date.now()+55*60000,data}); return data;
 };
 const task=queue.then(run); queue=task.then(()=>undefined,()=>undefined); pending.set(key,task);
 try { return await task as T; } finally { pending.delete(key); }
}
