import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { AppState } from '@/types/nutrition';
import { validateRecipe } from '@/lib/allergyValidationService';
import { getRecipe } from '@/constants/recipes';
const today = new Date().toLocaleDateString('en-CA');
const initial: AppState = { profile: { name: 'Friend', diet: 'Vegetarian', allergies: [], dislikes: '', servings: 2, minutes: 30, cuisine: 'Indian' }, mood: '', water: {}, saved: [], inventory: [{id:'rice',name:'rice',amount:500,unit:'g',category:'Grains'},{id:'tomatoes',name:'tomatoes',amount:300,unit:'g',category:'Produce'},{id:'peas',name:'peas',amount:200,unit:'g',category:'Produce'}], plan: [], journal: [], checked: [] };
interface Store { state: AppState; update: (change: Partial<AppState>) => void; toggleSaved: (id: string) => void; today: string; }
const Context = createContext<Store | null>(null);
export function AppProvider({ children }: { children: ReactNode }) {
 const [state,setState] = useState<AppState>(() => { const data = localStorage.getItem('poshan-workspace-v1'); return data ? JSON.parse(data) as AppState : initial; });
 useEffect(()=>{ localStorage.setItem('poshan-workspace-v1',JSON.stringify(state)); },[state]);
 const update = (change: Partial<AppState>) => setState(previous => { const next = {...previous,...change}; if(change.profile) { next.plan = next.plan.filter(m=>{const r=getRecipe(m.recipeId); return r && validateRecipe(r,next.profile).allowed;}); next.saved=next.saved.filter(id=>{const r=getRecipe(id);return r && validateRecipe(r,next.profile).allowed;}); } return next; });
 const toggleSaved = (id: string) => setState(s=>({...s,saved:s.saved.includes(id)?s.saved.filter(i=>i!==id):[...s.saved,id]}));
 return <Context.Provider value={{state,update,toggleSaved,today}}>{children}</Context.Provider>;
}
export function useApp() { const context = useContext(Context); if(!context) throw new Error('AppProvider is required'); return context; }
