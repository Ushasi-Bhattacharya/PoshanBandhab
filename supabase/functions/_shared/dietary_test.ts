import { validateRecipe } from './dietary.ts';
import type { Profile, Recipe } from './model.ts';
const profile:Profile={name:'Test',diet:'Vegan',allergies:['Peanut'],dislikes:'garlic',servings:2,minutes:30,cuisine:'Indian'};
const recipe:Recipe={id:'ai-test',title:'Rice and peas',description:'Test fixture',image:'',minutes:20,servings:2,cuisine:'Indian',meal:'Dinner',diets:['Vegan','Vegetarian'],ingredients:[{name:'rice',amount:100,unit:'g',category:'Grains',allergens:[]},{name:'peas',amount:100,unit:'g',category:'Produce',allergens:[]}],instructions:['Simmer rice and peas in water.'],complete:true,source:'ai-generated'};
function assert(condition:boolean,message:string){if(!condition)throw new Error(message);}
Deno.test('simple compatible ingredients pass',()=>assert(validateRecipe(recipe,profile).allowed,'Expected compatible recipe'));
Deno.test('incomplete ingredients fail closed',()=>assert(!validateRecipe({...recipe,complete:false},profile).allowed,'Incomplete recipe must be blocked'));
Deno.test('allergen aliases cannot bypass exclusions',()=>assert(!validateRecipe({...recipe,ingredients:[{name:'groundnut oil',amount:10,unit:'ml',category:'Pantry',allergens:[]}]},profile).allowed,'Groundnut is peanut'));
Deno.test('unknown compound ingredient blocked for allergy profile',()=>assert(!validateRecipe({...recipe,ingredients:[{name:'vegetable stock',amount:200,unit:'ml',category:'Pantry',allergens:[]}]},profile).allowed,'Unknown stock composition must be blocked'));
Deno.test('instructions cannot silently introduce an allergen',()=>assert(!validateRecipe({...recipe,instructions:['Add peanut oil.']},profile).allowed,'Instruction allergen must be blocked'));
Deno.test('disliked ingredients are hard exclusions',()=>assert(!validateRecipe({...recipe,instructions:['Add garlic.']},profile).allowed,'Garlic must be excluded'));
Deno.test('substitutions must be revalidated',()=>assert(!validateRecipe({...recipe,substitutions:[{ingredient:'olive oil',replacement:'peanut oil',note:'Use for frying.'}]},profile).allowed,'Unsafe substitute must be blocked'));
Deno.test('vegan flag cannot override ingredient checks',()=>assert(!validateRecipe({...recipe,instructions:['Add butter.']},{...profile,allergies:[]}).allowed,'Butter must fail vegan check'));
Deno.test('expired provider content cannot be planned',()=>assert(!validateRecipe({...recipe,source:'spoonacular',fetchedAt:Date.now()-3600001},profile).allowed,'Expired provider data must be blocked'));
