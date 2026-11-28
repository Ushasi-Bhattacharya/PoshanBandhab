import { RECIPES } from '@/constants/recipes';
import { validateRecipe } from '@/lib/allergyValidationService';
import type { Profile } from '@/types/nutrition';
export interface SearchFilters { query: string; cuisine: string; meal: string; minutes: number; ingredients: string; ranking: string; }
export function searchRecipes(filters: SearchFilters, profile: Profile) {
 const names = filters.ingredients.toLowerCase().split(',').map(s=>s.trim()).filter(Boolean);
 return RECIPES.filter(r => validateRecipe(r,profile).allowed && (!filters.query || `${r.title} ${r.description} ${r.ingredients.map(i=>i.name).join(' ')}`.toLowerCase().includes(filters.query.toLowerCase())) && (!filters.cuisine || r.cuisine===filters.cuisine) && (!filters.meal || r.meal===filters.meal) && r.minutes<=filters.minutes)
 .map(recipe => { const used = recipe.ingredients.filter(i=>names.includes(i.name.toLowerCase())); const missing = recipe.ingredients.filter(i=>!names.includes(i.name.toLowerCase())); return {recipe,used,missing}; })
 .filter(r=>!names.length || r.used.length>0)
 .sort((a,b)=> names.length ? filters.ranking==='missing' ? a.missing.length-b.missing.length : b.used.length-a.used.length : Number(b.recipe.cuisine===profile.cuisine)-Number(a.recipe.cuisine===profile.cuisine));
}
