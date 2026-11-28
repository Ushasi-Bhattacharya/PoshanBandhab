import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/lib/api';
import { EMPTY_WORKSPACE } from '@/constants/workspace';
import type { AppState } from '@/types/nutrition';
interface Row { state: AppState; revision: number; }
export function useWorkspaceSync(userId:string,name:string) {
 const [state,setState]=useState<AppState>(EMPTY_WORKSPACE);const [status,setStatus]=useState('Loading');const [error,setError]=useState('');
 const current=useRef(state);const revision=useRef(0);const pending=useRef<Partial<AppState>>({});const busy=useRef(false);const ready=useRef(false);
 useEffect(()=>{
  let active=true;ready.current=false;pending.current={};
  const load=async()=>{const {data,error:readError}=await supabase.from('nutrition_workspaces').select('state,revision').eq('user_id',userId).maybeSingle();if(!active)return;if(readError){setError('Unable to load private workspace. Check your connection and retry.');setStatus('Error');return;}
   let row=data as Row|null;if(!row){const initial={...EMPTY_WORKSPACE,profile:{...EMPTY_WORKSPACE.profile,name}};const {data:created,error:createError}=await supabase.from('nutrition_workspaces').insert({user_id:userId,state:initial}).select('state,revision').single();if(!active)return;if(createError){setError('Unable to create your workspace. Reload to retry.');setStatus('Error');return;}row=created as Row;}
   current.current={...EMPTY_WORKSPACE,...row.state};revision.current=row.revision;setState(current.current);ready.current=true;setStatus('Synced');setError('');
  };
  void load();
  const flush=async()=>{if(!ready.current||busy.current||!Object.keys(pending.current).length)return;busy.current=true;const change=pending.current;pending.current={};setStatus('Saving');const next={...current.current,...change};const {data,error:saveError}=await supabase.rpc('save_nutrition_workspace',{expected_revision:revision.current,next_state:next});if(!active){busy.current=false;return;}
   if(saveError){pending.current={...change,...pending.current};setStatus('Offline');setError('Changes are pending in this tab. Reconnect to save them.');}
   else if(!data?.length){const {data:remote,error:remoteError}=await supabase.from('nutrition_workspaces').select('state,revision').eq('user_id',userId).single();pending.current={...change,...pending.current};if(remoteError){setStatus('Offline');setError('Unable to resolve synchronisation conflict.');}else{revision.current=remote.revision;current.current={...remote.state,...pending.current};setState(current.current);setStatus('Saving');toast.info('Another device updated your workspace. Merging changed sections; your pending edits are retained.');}}
   else {revision.current=data[0].revision;setStatus(Object.keys(pending.current).length?'Saving':'Synced');setError('');}
   busy.current=false;
  };
  const timer=setInterval(()=>void flush(),800);
  const poll=setInterval(async()=>{if(!ready.current||busy.current||Object.keys(pending.current).length)return;busy.current=true;const {data,error:pollError}=await supabase.from('nutrition_workspaces').select('state,revision').eq('user_id',userId).single();if(active&&data&&!pollError&&data.revision!==revision.current&&!Object.keys(pending.current).length){revision.current=data.revision;current.current={...EMPTY_WORKSPACE,...data.state};setState(current.current);setStatus('Synced');}busy.current=false;},15000);
  const unload=(event:BeforeUnloadEvent)=>{if(Object.keys(pending.current).length||busy.current){event.preventDefault();event.returnValue='';}};window.addEventListener('beforeunload',unload);
  return()=>{active=false;clearInterval(timer);clearInterval(poll);window.removeEventListener('beforeunload',unload);};
 },[userId,name]);
 const update=(change:Partial<AppState>)=>{current.current={...current.current,...change};pending.current={...pending.current,...change};setState(current.current);setStatus('Saving');};
 return {state,update,status,error};
}
