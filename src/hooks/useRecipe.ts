import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { spoonacularService } from '@/lib/spoonacularService';
import { useApp } from '@/stores/AppStore';
import { useAuth } from '@/stores/AuthProvider';
export function useRecipe(id:string) {
 const {user}=useAuth();const {state,remember,syncStatus}=useApp();
 const query=useQuery({queryKey:['recipe',user?.id,id,state.profile],queryFn:()=>spoonacularService.information(id),enabled:!!id&&syncStatus==='Synced',staleTime:5*60000,gcTime:55*60000,retry:false,refetchInterval:55*60000});
 useEffect(()=>{if(query.data)remember(query.data.recipe);},[query.data,remember]);return query;
}
