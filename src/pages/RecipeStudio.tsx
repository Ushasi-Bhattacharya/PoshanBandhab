import { useSearchParams, Link } from 'react-router-dom';
import { Sparkles, ChefHat, ShieldCheck } from 'lucide-react';
import { useApp } from '@/stores/AppStore';
import type { SearchFilters } from '@/lib/recipeSearchService';
import PageHeading from '@/components/features/PageHeading';
import ConfigurationNotice from '@/components/features/ConfigurationNotice';
import RecipeSearchForm from '@/components/forms/RecipeSearchForm';
import AIRecipeForm from '@/components/forms/AIRecipeForm';
import RecipeResults from '@/components/features/RecipeResults';
export default function RecipeStudio() {
 const {state}=useApp();const [params,setParams]=useSearchParams();const ai=params.get('mode')==='ai';
 const filters:SearchFilters={query:params.get('q')||'',cuisine:params.get('cuisine')||'',meal:params.get('meal')||'',minutes:Number(params.get('minutes')||state.profile.minutes),ingredients:params.get('ingredients')||'',ranking:params.get('ranking')||'used',maxCalories:Number(params.get('calories'))||undefined,minProtein:Number(params.get('protein'))||undefined};
 const search=(f:SearchFilters)=>setParams({q:f.query,cuisine:f.cuisine,meal:f.meal,minutes:String(f.minutes),ingredients:f.ingredients,ranking:f.ranking,calories:String(f.maxCalories||''),protein:String(f.minProtein||''),offset:'0'});
 return <><PageHeading title="Something delicious starts here." description="Discover live recipes, cook with what you have or create something personal." eyebrow="Recipe Studio"/><ConfigurationNotice/><div className="mb-6 flex flex-wrap gap-3"><button className={ai?'btn-secondary':'btn-primary'} onClick={()=>setParams(p=>{p.delete('mode');return p;})}><ChefHat size={18}/>Discover</button><button className={ai?'btn-primary':'btn-secondary'} onClick={()=>setParams(p=>{p.set('mode','ai');return p;})}><Sparkles size={18}/>AI intelligence</button><Link to="/profile" className="btn-secondary"><ShieldCheck size={18}/>{state.profile.diet} · {state.profile.allergies.length} allergy exclusions</Link></div>{ai?<AIRecipeForm recipeId={params.get('adapt')||''}/>:<><RecipeSearchForm key={JSON.stringify(filters)} defaults={filters} inventory={state.inventory.map(i=>i.name)} onSearch={search}/><RecipeResults filters={filters} offset={Number(params.get('offset'))||0} onNext={offset=>setParams(p=>{p.set('offset',String(offset));return p;})}/></>}</>;
}
