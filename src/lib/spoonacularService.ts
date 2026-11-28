import { invoke } from '@/lib/api';
import type { Recipe } from '@/types/nutrition';
import type { SearchFilters } from '@/lib/recipeSearchService';
export interface Quota {used:number|null;remaining:number|null;request:number|null;observedAt:string|null;}
export interface SearchResponse {recipes:Recipe[];blocked:number;total:number;nextOffset:number|null;quota:Quota;ingredientMatches:{id:string;used:string[];missing:string[]}[];}
export interface ProviderStatus {configured:boolean;quota:Quota;cacheMinutes:number;subscription:string;}
export const PROVIDER_CACHE_MAX_AGE_MS=55*60*1000;
export const spoonacularService={
 search:(filters:SearchFilters,offset=0)=>invoke<SearchResponse>('spoonacular',{action:'search',filters:{...filters,offset}}),
 information:(id:string)=>invoke<{recipe:Recipe;quota:Quota}>('spoonacular',{action:'information',id}),
 validate:(id:string)=>invoke<{recipe:Recipe}>('spoonacular',{action:'validate',id}),
 status:()=>invoke<ProviderStatus>('spoonacular',{action:'status'})
};
