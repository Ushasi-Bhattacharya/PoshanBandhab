import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { toast } from 'sonner';
import type { AppState, Recipe } from '@/types/nutrition';
import { validateRecipe } from '@/lib/allergyValidationService';
import { useAuth } from '@/stores/AuthProvider';
import { useWorkspaceSync } from '@/hooks/useWorkspaceSync';
import { useProviderCacheExpiry } from '@/hooks/useProviderCacheExpiry';
import { supabase, invoke } from '@/lib/api';
import { cachedRecipe, rememberRecipe, recipeLibrary, clearRecipes } from '@/lib/recipeRepository';
interface Store {state:AppState;update:(change:Partial<AppState>)=>void;toggleSaved:(id:string)=>void;today:string;recipes:Recipe[];remember:(recipe:Recipe)=>void;syncStatus:string;}
const Context=createContext<Store|null>(null);
export function AppProvider({children}:{children:ReactNode}) {
 useProviderCacheExpiry();const {user}=useAuth();const {state,update,status,error}=useWorkspaceSync(user!.id,user!.username);const [recipes,setRecipes]=useState<Recipe[]>([]);
 const remember=useCallback((recipe:Recipe)=>{rememberRecipe(recipe);setRecipes(recipeLibrary());},[]);
 useEffect(()=>{clearRecipes();setRecipes([]);return()=>clearRecipes();},[user!.id]);
 const references=[...new Set([...state.saved,...state.plan.map(m=>m.recipeId)])].join(',');
 useEffect(()=>{if(status!=='Synced')return;let active=true;
  supabase.from('intelligent_recipes').select('recipe').eq('user_id',user!.id).limit(100).then(({data,error:loadError})=>{if(!active)return;if(loadError){toast.error('Unable to load saved AI recipes.');return;}data?.forEach(row=>remember(row.recipe as Recipe));});
  const load=async()=>{for(const id of references.split(',').filter(Boolean).slice(0,40)){if(!active)return;if(cachedRecipe(id))continue;await invoke<{recipe:Recipe}>('spoonacular',{action:'information',id}).then(data=>{if(active)remember(data.recipe);},()=>{/* Blocked or unavailable references remain visible, never treated as safe. */});}};void load();
  const expiry=setInterval(()=>{if(active)setRecipes(recipeLibrary());},60000);return()=>{active=false;clearInterval(expiry);};
 },[references,user!.id,status,remember]);
 const toggleSaved=(id:string)=>{const recipe=cachedRecipe(id);if(!recipe||!validateRecipe(recipe,state.profile).allowed){toast.error('Refresh this recipe and review its dietary checks before saving.');return;}update({saved:state.saved.includes(id)?state.saved.filter(i=>i!==id):[...state.saved,id]});};
 if(status==='Loading')return <div role="status" className="p-12 text-primary">Loading your private nutrition workspace…</div>;
 if(status==='Error')return <div role="alert" className="panel m-8 p-8"><h1 className="text-2xl font-bold">Workspace unavailable</h1><p className="mt-4">{error}</p><button className="btn-secondary mt-4" onClick={()=>history.go(0)}>Reload workspace</button></div>;
 return <Context.Provider value={{state,update,toggleSaved,today:new Date().toLocaleDateString('en-CA'),recipes,remember,syncStatus:status}}>{error&&<div role="alert" className="border bg-accent p-4">{error}</div>}{children}</Context.Provider>;
}
export function useApp(){const value=useContext(Context);if(!value)throw new Error('AppProvider required');return value;}
