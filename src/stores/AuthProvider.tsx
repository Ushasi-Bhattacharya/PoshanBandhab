import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/lib/api';
import { authService, mapSupabaseUser, type AuthUser } from '@/lib/auth';
interface AuthContext { user: AuthUser|null; loading: boolean; logout: ()=>Promise<void>; }
const Context=createContext<AuthContext|null>(null);
export function AuthProvider({children}:{children:ReactNode}) {
 const [user,setUser]=useState<AuthUser|null>(null);const [loading,setLoading]=useState(true);const cache=useQueryClient();
 useEffect(()=>{let mounted=true;supabase.auth.getSession().then(({data:{session},error})=>{if(!mounted)return;if(error)toast.error('Unable to restore your session. Please sign in.');setUser(session?.user?mapSupabaseUser(session.user):null);setLoading(false);});
 const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{if(!mounted)return;if(event==='SIGNED_OUT'){setUser(null);setLoading(false);cache.clear();}else if(session?.user){setUser(mapSupabaseUser(session.user));setLoading(false);}else if(event==='INITIAL_SESSION')setLoading(false);});return()=>{mounted=false;subscription.unsubscribe();};},[cache]);
 const logout=async()=>{await authService.logout();setUser(null);cache.clear();};
 return <Context.Provider value={{user,loading,logout}}>{children}</Context.Provider>;
}
export function useAuth(){const value=useContext(Context);if(!value)throw new Error('AuthProvider required');return value;}
