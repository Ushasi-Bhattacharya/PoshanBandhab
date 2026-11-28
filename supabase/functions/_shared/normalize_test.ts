import { normalize, type RawRecipe } from './normalize.ts';
const base:RawRecipe={id:123,title:'Rice and peas',servings:2,readyInMinutes:20,vegetarian:true,vegan:true,extendedIngredients:[{id:20444,name:'rice',amount:100,unit:'g'}],analyzedInstructions:[{steps:[{step:'Simmer the rice.'}]}]};
function assert(value:boolean,message:string){if(!value)throw new Error(message);}
Deno.test('missing ingredient quantities do not establish completeness',()=>assert(!normalize({...base,extendedIngredients:[{id:20444,name:'rice'}]}).complete,'Incomplete quantities must block validation'));
Deno.test('original cache timestamp is retained across normalization',()=>{const timestamp=Date.now()-3000000;assert(normalize({...base,_receivedAt:timestamp}).fetchedAt===timestamp,'Normalizing a cache hit must not extend its license lifetime');});
Deno.test('missing nutrients remain unavailable',()=>assert(normalize(base).nutrition===undefined,'Nutrition must not be invented'));
Deno.test('provider nutrient units and values are preserved',()=>{const recipe=normalize({...base,nutrition:{nutrients:[{name:'Protein',amount:3.2,unit:'g'}]}});assert(recipe.nutrition?.provenance==='provider'&&recipe.nutrition.nutrients[0].amount===3.2,'Provider provenance must be preserved');});
Deno.test('unspecified units are labelled rather than converted to pieces',()=>assert(normalize({...base,extendedIngredients:[{id:20444,name:'rice',amount:1}]}).ingredients[0].unit.includes('not specified'),'Unknown provider units need an explicit label'));
