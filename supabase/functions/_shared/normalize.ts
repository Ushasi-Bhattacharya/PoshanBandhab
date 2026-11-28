import type { Ingredient, Nutrient, Recipe } from './model.ts';
export interface RawIngredient { id?: number; name?: string; original?: string; amount?: number; unit?: string; aisle?: string; }
export interface RawRecipe {
 _receivedAt?: number; id: number; title: string; image?: string; summary?: string; readyInMinutes?: number; preparationMinutes?: number; cookingMinutes?: number; servings?: number;
 cuisines?: string[]; dishTypes?: string[]; diets?: string[]; vegetarian?: boolean; vegan?: boolean; glutenFree?: boolean; extendedIngredients?: RawIngredient[];
 instructions?: string; analyzedInstructions?: { steps: { step: string }[] }[]; sourceName?: string; sourceUrl?: string; nutrition?: { nutrients?: Nutrient[]; ingredients?: unknown[] };
}
const plain=(value='')=>value.replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const positive=(n?:number)=>Number.isFinite(n)&&n!>0?n!:undefined;
function ingredientsFor(raw:RawRecipe):Ingredient[]{return (raw.extendedIngredients||[]).map(i=>({name:i.name||'',amount:i.amount||0,unit:i.unit||'count (unit not specified by provider)',category:i.aisle||'Other',allergens:[],providerId:i.id,original:i.original}));}
export function normalize(raw:RawRecipe):Recipe {
 const ingredients=ingredientsFor(raw);
 const diets=[...(raw.diets||[])];if(raw.vegan)diets.push('Vegan');if(raw.vegetarian)diets.push('Vegetarian');if(raw.glutenFree)diets.push('Gluten free');
 const instructions=raw.analyzedInstructions?.flatMap(a=>a.steps.map(s=>plain(s.step)))||[];if(!instructions.length&&raw.instructions)instructions.push(plain(raw.instructions));
 const nutrients=raw.nutrition?.nutrients?.filter(n=>Number.isFinite(n.amount)&&n.amount>=0&&!!n.name&&!!n.unit)||[];
 const sourceUrl=/^https?:\/\//.test(raw.sourceUrl||'')?raw.sourceUrl:undefined;
 return {
  id:`spoon-${raw.id}`,title:raw.title,description:plain(raw.summary).slice(0,1000),image:raw.image||'',minutes:positive(raw.readyInMinutes)||0,servings:positive(raw.servings)||0,
  cuisine:raw.cuisines?.[0]||'Other',meal:raw.dishTypes?.[0]||'Meal',diets:[...new Set(diets)],ingredients,instructions,
  complete:ingredients.length>0&&ingredients.every(i=>!!i.name&&i.amount>0&&Number.isFinite(i.amount))&&!!positive(raw.servings),
  source:'spoonacular',sourceUrl,sourceName:raw.sourceName||'Spoonacular',preparationMinutes:positive(raw.preparationMinutes),cookingMinutes:positive(raw.cookingMinutes),fetchedAt:raw._receivedAt||Date.now(),
  nutrition:nutrients.length?{provenance:'provider',nutrients,message:'Spoonacular-reported nutrients per serving. Calculated by the provider and may contain errors; not clinical measurements.'}:undefined
 };
}
