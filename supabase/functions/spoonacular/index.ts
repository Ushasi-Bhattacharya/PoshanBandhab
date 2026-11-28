import { context } from '../_shared/auth.ts';
import { corsHeaders, json, AppError } from '../_shared/cors.ts';
import { configured, spoon, quota } from '../_shared/provider.ts';
import { discover, information, type Filters } from '../_shared/discovery.ts';
import { validateRecipe } from '../_shared/dietary.ts';
import type { Recipe } from '../_shared/model.ts';
Deno.serve(async req=>{
 if(req.method==='OPTIONS') return new Response(null,{headers:corsHeaders});
 try {
  if(req.method!=='POST') throw new AppError(405,'Use POST.');
  const {state,user,db}=await context(req); const body=await req.json() as {action:string;id?:string;filters?:Filters;ingredient?:string};
  console.log('Recipe provider action',body.action);
  if(body.action==='status') return json({configured:configured(),quota,cacheMinutes:55,subscription:'Endpoint access is determined by provider responses. Check the API dashboard for your active plan.'});
  if(body.action==='search') return json({...await discover(body.filters||{},state.profile),quota});
  if(body.action==='information'||body.action==='validate') {
   let recipe: Recipe;
   if(/^spoon-\d+$/.test(body.id||'')) recipe=await information(body.id!);
   else {const {data,error}=await db.from('intelligent_recipes').select('recipe').eq('id',(body.id||'').replace('ai-','')).eq('user_id',user.id).maybeSingle();if(error||!data) throw new AppError(404,'Recipe not found.');recipe=data.recipe as Recipe;}
   const check=validateRecipe(recipe,state.profile);if(!check.allowed) throw new AppError(422,check.reasons.join(' '));return json({recipe,quota});
  }
  if(body.action==='substitutions') {
   const name=(body.ingredient||'').trim().slice(0,120);if(!name) throw new AppError(400,'Choose an ingredient.');
   const raw=await spoon<{status:string;substitutes?:string[];message?:string}>('/food/ingredients/substitutes',{ingredientName:name});
   // Free-form ratios and compound suggestions cannot prove ingredient completeness.
   const candidates=(raw.substitutes||[]).filter(text=>validateRecipe({id:'candidate',title:'Substitute',description:'',image:'',minutes:1,servings:1,cuisine:'',meal:'',diets:[state.profile.diet],ingredients:[{name:text,amount:1,unit:'piece',category:'Other',allergens:[]}],instructions:[],complete:true,source:'ai-generated'},state.profile).allowed);
   return json({suggestions:candidates,message:'Only exclusion-checked candidates are returned. Free-form substitutions still require recipe-specific adaptation and final validation.',requiresAssessment:true,quota});
  }
  throw new AppError(400,'Unsupported recipe action.');
 } catch(error) {const e=error instanceof AppError?error:new AppError(500,'The recipe service could not complete the request.');console.error('Recipe service error',e.status,e.message);return json({error:e.message},e.status);}
});
