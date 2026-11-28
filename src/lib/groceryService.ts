import type { InventoryItem, PlanMeal } from '@/types/nutrition';
import { getRecipe } from '@/constants/recipes';
export interface GroceryItem { key: string; name: string; unit: string; category: string; required: number; available: number; remaining: number; }
export function buildGroceries(plan: PlanMeal[], inventory: InventoryItem[]): GroceryItem[] {
 const totals = new Map<string, GroceryItem>();
 plan.forEach(meal => { const recipe = getRecipe(meal.recipeId); if(!recipe) return; recipe.ingredients.forEach(i => {
  const key = `${i.name.toLowerCase().trim()}|${i.unit}`; const existing = totals.get(key);
  const required = i.amount * meal.servings / recipe.servings;
  if(existing) existing.required += required;
  else totals.set(key, { key, name: i.name, unit: i.unit, category: i.category, required, available: 0, remaining: 0 });
 }); });
 return [...totals.values()].map(i => { const available = inventory.filter(p=>p.name.toLowerCase().trim()===i.name.toLowerCase() && p.unit===i.unit).reduce((n,p)=>n+p.amount,0); return {...i, available, remaining: Math.max(0, i.required-available)}; });
}
