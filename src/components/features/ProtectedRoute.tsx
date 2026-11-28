import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/stores/AuthProvider';
export default function ProtectedRoute({children}:{children:ReactNode}) {const {user,loading}=useAuth();if(loading)return <div role="status" className="p-12 text-primary">Restoring your secure session…</div>;if(!user)return <Navigate to="/login" replace/>;return <>{children}</>;}
