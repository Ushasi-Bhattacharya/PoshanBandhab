import { AppError } from './cors.ts';
interface AIResponse { choices?: { message?: { content?: string; images?: { image_url?: { url?: string } }[] } }[]; }
export async function ai(system: string, input: unknown, image = false): Promise<AIResponse> {
 const key=Deno.env.get('ONSPACE_AI_API_KEY'); const base=Deno.env.get('ONSPACE_AI_BASE_URL');
 if(!key||!base) throw new AppError(503,'OnSpace AI is not configured on this backend.');
 const response=await fetch(`${base.replace(/\/$/,'')}/chat/completions`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${key}`},body:JSON.stringify({model:image?'google/gemini-2.5-flash-image':'google/gemini-3-flash-preview',messages:[{role:'system',content:system},{role:'user',content:JSON.stringify(input)}],...(image?{modalities:['image','text'],image_config:{aspect_ratio:'4:3'}}:{response_format:{type:'json_object'}})}),signal:AbortSignal.timeout(120000)});
 if(!response.ok) throw new AppError(502,`OnSpace AI could not complete generation (HTTP ${response.status}).`);
 return await response.json() as AIResponse;
}
