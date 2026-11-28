import type { Profile, Recipe } from './model.ts';
export const ALLERGEN_ALIASES: Record<string, string[]> = {
 Milk: ['milk','cheese','cream','butter','ghee','yogurt','yoghurt','whey','casein','curd','paneer'], Egg: ['egg','mayonnaise','meringue'], Peanut: ['peanut','groundnut','arachis'], 'Tree nut': ['almond','walnut','cashew','pistachio','hazelnut','pecan','macadamia','brazil nut','pine nut'], Soy: ['soy','soya','tofu','tempeh','edamame','miso'], Wheat: ['wheat','bread','pasta','semolina','couscous','flour','seitan','bulgur'], Gluten: ['wheat','barley','rye','bread','pasta','oat','flour','malt','seitan','bulgur'], Fish: ['fish','salmon','tuna','anchovy','cod','sardine','tilapia','trout'], Shellfish: ['shrimp','prawn','crab','lobster','mussel','oyster','scallop','clam'], Sesame: ['sesame','tahini'], Mustard: ['mustard'], Celery: ['celery','celeriac'], Lupin: ['lupin','lupine'], Sulphites: ['sulphite','sulfite','wine','dried fruit']
};
const SIMPLE = new Set(('rice,quinoa,red lentil,lentil,chickpea,pea,carrot,tomato,cucumber,spinach,lemon,olive oil,sweet potato,potato,garlic,onion,banana,avocado,turmeric,cumin,coriander,cilantro,parsley,basil,mint,rosemary,thyme,ginger,salt,water,black pepper,bell pepper,broccoli,cauliflower,cabbage,zucchini,aubergine,eggplant,apple,orange,strawberry,blueberry,mushroom,green bean,kidney bean,black bean,coconut oil,sunflower oil,sugar,honey,maple syrup,chilli,chili,lettuce,beetroot,beet,butternut squash,pumpkin,radish,asparagus').split(','));
const normalize = (name: string) => name.toLowerCase().replace(/\b(fresh|raw|cooked|uncooked|diced|chopped|sliced|peeled|organic|large|small|medium|ripe|extra virgin|dried|ground|whole)\b/g,'').replace(/\s+/g,' ').trim().replace(/(tomatoes|potatoes)$/g,m=>m.slice(0,-2)).replace(/s$/,'');
export function matches(text: string, term: string) { return new RegExp(`(^|[^a-z])${term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}[a-z]*(?=$|[^a-z])`, 'i').test(text); }
export function validateRecipe(recipe: Recipe, profile: Profile): { allowed: boolean; reasons: string[] } {
 const reasons: string[] = [];
 if (!recipe.complete || !recipe.ingredients.length || !recipe.ingredients.every(i=>!!i.name.trim()&&Number.isFinite(i.amount)&&i.amount>0&&!!i.unit) || !Number.isFinite(recipe.servings) || recipe.servings<=0) reasons.push('Full ingredient names, quantities, units and serving information are required.');
 if (recipe.source === 'spoonacular' && (!recipe.fetchedAt || Date.now()-recipe.fetchedAt >= 3600000)) reasons.push('Provider information has expired; refresh before use.');
 const exclusions = profile.dislikes.split(',').map(s=>s.trim()).filter(Boolean);
 const texts = [...recipe.ingredients.map(i=>i.original || i.name), ...recipe.instructions, ...(recipe.tips || []), ...(recipe.substitutions || []).flatMap(s=>[s.replacement,s.note])];
 profile.allergies.forEach(a=>{ if (texts.some(t=>(ALLERGEN_ALIASES[a] || [a]).some(term=>matches(t,term))) || recipe.ingredients.some(i=>i.allergens.includes(a))) reasons.push(`Ingredient or instructions conflict with ${a}.`); });
 exclusions.forEach(d=>{ if(texts.some(t=>matches(t,d))) reasons.push(`Excluded ingredient: ${d}.`); });
 if(profile.allergies.length) {
  if(recipe.instructions.some(step=>/\b(store.bought|stock|broth|spice mix|seasoning mix|packaged sauce)\b/i.test(step))) reasons.push('Cooking instructions reference an unverified compound ingredient.');
  const unknown = recipe.ingredients.filter(i=>!SIMPLE.has(normalize(i.name)));
  unknown.forEach(i=>reasons.push(`Unverified ingredient composition: ${i.name}. Blocked until verified.`));
  recipe.substitutions?.forEach(s=>{if(!SIMPLE.has(normalize(s.replacement))) reasons.push(`Unverified substitute: ${s.replacement}.`);});
 }
 if (profile.diet !== 'Any' && !recipe.diets.some(d=>d.toLowerCase()===profile.diet.toLowerCase())) reasons.push(`Dietary compatibility with ${profile.diet} is not established.`);
 const animal = ['chicken','beef','pork','lamb','turkey','bacon','gelatin','gelatine','lard','duck','fish','shrimp','prawn','anchovy','salmon','tuna'];
 const dietExclusions = profile.diet==='Vegan' ? [...animal,...ALLERGEN_ALIASES.Milk,...ALLERGEN_ALIASES.Egg,'honey'] : profile.diet==='Vegetarian' ? animal : profile.diet==='Gluten free' ? ALLERGEN_ALIASES.Gluten : [];
 if(texts.some(t=>dietExclusions.some(d=>matches(t,d)))) reasons.push(`Ingredients conflict with ${profile.diet}.`);
 if(recipe.source.startsWith('ai-') && profile.diet!=='Any' && recipe.ingredients.some(i=>!SIMPLE.has(normalize(i.name)))) reasons.push('Generated dietary compatibility cannot be verified for a compound ingredient.');
 return { allowed: reasons.length===0, reasons: [...new Set(reasons)] };
}
export const SAFETY_NOTICE = 'Automated ingredient checks are not a cross-contamination guarantee or medical certification. Check product labels, hidden ingredients and preparation surfaces. AI recipes are untested.';
