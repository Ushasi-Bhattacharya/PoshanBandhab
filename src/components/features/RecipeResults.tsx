import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useApp } from '@/stores/AppStore';
import { useAuth } from '@/stores/AuthProvider';
import { spoonacularService } from '@/lib/spoonacularService';
import type { SearchFilters } from '@/lib/recipeSearchService';
import { validateRecipe } from '@/lib/allergyValidationService';
import RecipeCard from '@/components/features/RecipeCard';
interface Props {filters:SearchFilters;offset?:number;onNext?:(offset:number)=>void;}
export default function RecipeResults({filters,offset=0,onNext}:Props) {
 const {user}=useAuth();const {state,remember,syncStatus}=useApp();
 const query=useQuery({queryKey:['recipe-search',user?.id,filters,offset,state.profile],queryFn:()=>spoonacularService.search(filters,offset),enabled:syncStatus==='Synced',staleTime:5*60000,gcTime:55*60000,retry:false});
 useEffect(()=>{query.data?.recipes.forEach(remember);},[query.data,remember]);useEffect(()=>{if(query.error)toast.error(query.error.message);},[query.error]);
 if(query.isPending)return <div role="status" className="panel p-8">Searching live recipes and retrieving full ingredients for validation…</div>;
 if(query.error)return <div role="alert" className="panel p-6"><h2 className="section-title">Recipe discovery unavailable</h2><p className="mt-3">{query.error.message}</p><button className="btn-secondary mt-4" onClick={()=>void query.refetch()}>Retry search</button></div>;
 const data=query.data!;const safe=data.recipes.filter(r=>validateRecipe(r,state.profile).allowed);
 return <><div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="section-title">{safe.length} compatible recipes on this page</h2><span className="text-sm text-muted-foreground">{data.quota.used!==null?`${data.quota.used} provider points used today`:'Quota headers unavailable'}</span></div>{data.blocked>0&&<p className="mb-4 text-sm text-muted-foreground">{data.blocked} candidates withheld because ingredient, dietary or time constraints were not met.</p>}<div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{safe.map(r=>{const match=data.ingredientMatches.find(m=>m.id===r.id);return <RecipeCard key={r.id} recipe={r} match={match?`${match.used.length} available · ${match.missing.length} additional ingredients`:undefined}/>;})}</div>{!safe.length&&<div className="panel p-8"><h2 className="section-title">No verified compatible recipes on this page.</h2><p className="mt-3 leading-relaxed text-muted-foreground">Try fewer search filters or continue to the next page. Allergy exclusions remain enforced. You can also create a validated original recipe in AI intelligence.</p></div>}{onNext&&data.nextOffset!==null&&<button className="btn-secondary mt-6" onClick={()=>onNext(data.nextOffset!)}>Next four candidates</button>}{onNext&&offset>0&&<button className="btn-secondary ml-3 mt-6" onClick={()=>onNext(Math.max(0,offset-4))}>Previous page</button>}<p className="mt-4 text-sm text-muted-foreground">Recipe discovery powered by <a className="font-semibold text-primary" href="https://spoonacular.com/food-api" target="_blank" rel="noreferrer">Spoonacular</a>. Ingredient lists are checked automatically; cross-contamination cannot be verified.</p></>;
}
