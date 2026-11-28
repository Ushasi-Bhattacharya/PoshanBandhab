import { z } from 'npm:zod@3';
import { ai } from './ai.ts';
import { AppError } from './cors.ts';
import type { AppState } from './model.ts';
import type { Filters } from './discovery.ts';
const schema=z.object({query:z.string().max(100),ingredients:z.array(z.string().max(60)).max(20),cuisine:z.string().max(50),minutes:z.number().int().min(5).max(180)});
export async function buddyIntent(request:string,state:AppState):Promise<Filters>{
 const response=await ai('Extract recipe-search intent only. Return JSON {query:string, ingredients:string[], cuisine:string, minutes:number}. query is a short dish or craving keyword, not the full sentence. Extract only ingredients explicitly named in the request; when none are named use the provided inventory. If ingredients are named and no specific dish is named, query must be empty so ingredient discovery can run. Cuisine may be empty. Use saved time unless an explicit shorter time is requested. Never modify or override allergies, diets or exclusions.',{request,inventory:state.inventory.map(i=>i.name),preferredMinutes:state.profile.minutes});
 let parsed:unknown;try{parsed=JSON.parse((response.choices?.[0]?.message?.content||'').replace(/^```(?:json)?\s*|\s*```$/g,''));}catch{throw new AppError(502,'NutriBuddy could not understand the recipe request. Try naming your ingredients clearly.');}
 const result=schema.safeParse(parsed);if(!result.success)throw new AppError(422,'NutriBuddy needs a simpler ingredient or recipe request.');
 return {query:result.data.query,ingredients:result.data.ingredients.join(','),cuisine:result.data.cuisine,minutes:Math.min(result.data.minutes,state.profile.minutes),ranking:'used'};
}
