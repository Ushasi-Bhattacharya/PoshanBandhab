import type { Profile, Recipe } from '@/types/nutrition';
const aliases: Record<string,string[]> = { Milk:['milk','cheese','cream','butter','ghee','yogurt','whey','casein'], Egg:['egg','mayonnaise'], Peanut:['peanut','groundnut'], 'Tree nut':['almond','walnut','cashew','pistachio','hazelnut','pecan'], Soy:['soy','tofu','tempeh','edamame'], Wheat:['wheat','bread','pasta','semolina','couscous'], Gluten:['wheat','barley','rye','bread','pasta','oats','oat milk'], Fish:['fish','salmon','tuna','anchovy'], Shellfish:['shrimp','prawn','crab','lobster','mussel'], Sesame:['sesame','tahini'], Mustard:['mustard'], Celery:['celery','celeriac'], Lupin:['lupin','lupine'], Sulphites:['sulphite','sulfite'] };
export function validateRecipe(recipe: Recipe, profile: Profile): { allowed: boolean; reasons: string[] } {
 const reasons: string[] = [];
 if (!recipe.complete || !recipe.ingredients.length) reasons.push('Complete ingredient information is required.');
 recipe.ingredients.forEach(i => {
  profile.allergies.forEach(a => { if (i.allergens.includes(a) || (aliases[a] || [a.toLowerCase()]).some(term => i.name.toLowerCase().includes(term))) reasons.push(`${i.name} conflicts with ${a}.`); });
  profile.dislikes.toLowerCase().split(',').map(s=>s.trim()).filter(Boolean).forEach(d => { if(i.name.toLowerCase().includes(d)) reasons.push(`Excluded ingredient: ${i.name}.`); });
 });
 if (profile.diet !== 'Any' && !recipe.diets.includes(profile.diet)) reasons.push(`Not compatible with ${profile.diet}.`);
 return { allowed: reasons.length === 0, reasons: [...new Set(reasons)] };
}
export const SAFETY_NOTICE = 'Ingredient checks are not a cross-contamination guarantee. Check product labels and preparation surfaces. Demo recipes are not professionally tested.';
