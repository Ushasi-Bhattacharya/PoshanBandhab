import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/api';
export interface AuthUser { id: string; email: string; username: string; }
export function mapSupabaseUser(user: User): AuthUser { return { id:user.id,email:user.email||'',username:user.user_metadata?.username||user.user_metadata?.full_name||user.email?.split('@')[0]||'Friend' }; }
export const authService = {
 async signIn(email:string,password:string) {const {data,error}=await supabase.auth.signInWithPassword({email,password});if(error) throw error;return data.user;},
 async sendOtp(email:string) {const {error}=await supabase.auth.signInWithOtp({email,options:{shouldCreateUser:true}});if(error) throw error;},
 async verifyAndSetPassword(email:string,token:string,password:string,name:string) {const {error}=await supabase.auth.verifyOtp({email,token,type:'email'});if(error) throw error;const {data,error:passwordError}=await supabase.auth.updateUser({password,data:{username:name}});if(passwordError) throw passwordError;return data.user;},
 async logout() {const {error}=await supabase.auth.signOut();if(error) throw error;}
};
