import { spoon } from './provider.ts';
import { normalize, type RawRecipe } from './normalize.ts';
import { validateRecipe } from './dietary.ts';
import type { Profile, Recipe } from './model.ts';
export interface Filters { query?: string; cuisine?: string; meal?: string; minutes?: number; ingredients?: string; ranking?: string; offset?: number; maxCalories?: number; minProtein?: number; }
export async function information(id: string) { return normalize(await spoon<RawRecipe>(`/recipes/${id.replace('spoon-','')}/information`,{includeNutrition:'true'})); }
export async function discover(f: Filters, profile: Profile) {
 const offset=Math.min(900,Math.max(0,Number(f.offset)||0)); const number=4;
 const params: Record<string,string>={number:String(number),offset:String(offset),addRecipeInformation:'true',fillIngredients:'true',instructionsRequired:'true',maxReadyTime:String(Math.min(180,Math.max(5,Number(f.minutes)||profile.minutes)))};
 if(f.query) params.query=f.query.slice(0,200); if(f.cuisine&&f.cuisine!=='Everyday') params.cuisine=f.cuisine.slice(0,50);
 const meals: Record<string,string>={Breakfast:'breakfast',Lunch:'main course',Dinner:'main course',Snack:'snack'}; if(f.meal) params.type=meals[f.meal]||'main course';
 if(profile.diet!=='Any') params.diet=profile.diet.toLowerCase();
 params.excludeIngredients=[...profile.allergies,...profile.dislikes.split(',')].join(',');
 const intolerance: Record<string,string>={Milk:'dairy',Egg:'egg',Peanut:'peanut','Tree nut':'tree nut',Soy:'soy',Wheat:'wheat',Gluten:'gluten',Fish:'seafood',Shellfish:'shellfish',Sesame:'sesame'};
 params.intolerances=profile.allergies.map(a=>intolerance[a]).filter(Boolean).join(',');
 if(f.maxCalories) params.maxCalories=String(Math.min(5000,Math.max(50,Number(f.maxCalories)))); if(f.minProtein) params.minProtein=String(Math.min(200,Math.max(0,Number(f.minProtein))));
 let ids: number[]; let total: number; let rawMatches: {id:number;usedIngredients?:{name:string}[];missedIngredients?:{name:string}[]}[]=[];
 const ingredientOnly=!!f.ingredients&&!f.query&&!f.cuisine&&!f.meal&&!f.maxCalories&&!f.minProtein;
 if(ingredientOnly) { rawMatches=await spoon('/recipes/findByIngredients',{ingredients:f.ingredients!.slice(0,600),number:'8',ranking:f.ranking==='missing'?'2':'1',ignorePantry:'false'}); total=rawMatches.length; ids=rawMatches.slice(offset,offset+number).map(r=>r.id); }
 else { if(f.ingredients) {params.includeIngredients=f.ingredients.slice(0,600);params.sort=f.ranking==='missing'?'min-missing-ingredients':'max-used-ingredients';} const raw=await spoon<{results:RawRecipe[];totalResults:number}>('/recipes/complexSearch',params); ids=raw.results.map(r=>r.id); total=raw.totalResults; }
 const recipes: Recipe[]=[]; let blocked=0;
 for(const id of ids) { const recipe=await information(String(id)); if(validateRecipe(recipe,profile).allowed&&recipe.minutes<=Number(params.maxReadyTime)) recipes.push(recipe); else blocked++; }
 recipes.sort((a,b)=>Number(b.cuisine===profile.cuisine)-Number(a.cuisine===profile.cuisine));
 return {recipes,blocked,total,nextOffset:offset+number<total?offset+number:null,ingredientMatches:rawMatches.map(r=>({id:`spoon-${r.id}`,used:r.usedIngredients?.map(i=>i.name)||[],missing:r.missedIngredients?.map(i=>i.name)||[]}))};
}
