import type { InventoryItem, PlanMeal, Profile } from '@/types/nutrition';
import { getRecipe } from '@/constants/recipes';
import { validateRecipe } from '@/lib/allergyValidationService';
export interface GroceryItem { key:string;name:string;unit:string;category:string;required:number;available:number;remaining:number; }
const names=(name:string)=>name.toLowerCase().trim().replace(/tomatoes/g,'tomato').replace(/potatoes/g,'potato').replace(/s$/,'');
const units:Record<string,[string,number]>={g:['g',1],gram:['g',1],grams:['g',1],kg:['g',1000],kilogram:['g',1000],kilograms:['g',1000],oz:['g',28.3495],ounce:['g',28.3495],ounces:['g',28.3495],lb:['g',453.592],pound:['g',453.592],pounds:['g',453.592],ml:['ml',1],milliliter:['ml',1],milliliters:['ml',1],l:['ml',1000],liter:['ml',1000],liters:['ml',1000],piece:['piece',1],pieces:['piece',1],slice:['slice',1],slices:['slice',1]};
const quantity=(amount:number,unit:string)=>{const conversion=units[unit.toLowerCase()];return conversion?{unit:conversion[0],amount:amount*conversion[1]}:{unit:unit.toLowerCase(),amount};};
export function buildGroceries(plan:PlanMeal[],inventory:InventoryItem[],profile:Profile):GroceryItem[]{
 const totals=new Map<string,GroceryItem>();
 plan.forEach(meal=>{const recipe=getRecipe(meal.recipeId);if(!recipe||!validateRecipe(recipe,profile).allowed)return;recipe.ingredients.forEach(i=>{const q=quantity(i.amount*meal.servings/recipe.servings,i.unit);const name=names(i.name);const key=`${name}|${q.unit}`;const existing=totals.get(key);if(existing)existing.required+=q.amount;else totals.set(key,{key,name:i.name,unit:q.unit,category:i.category,required:q.amount,available:0,remaining:0});});});
 return [...totals.values()].map(i=>{const available=inventory.filter(p=>names(p.name)===names(i.name)).reduce((total,p)=>{const q=quantity(p.amount,p.unit);return total+(q.unit===i.unit?q.amount:0);},0);return {...i,available,remaining:Math.max(0,i.required-available)};});
}
