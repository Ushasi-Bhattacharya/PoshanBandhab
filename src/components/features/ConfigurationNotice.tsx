import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useApp } from '@/stores/AppStore';
export default function ConfigurationNotice(){const {syncStatus}=useApp();return <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-secondary p-4 text-sm"><span className="flex items-center gap-2"><ShieldCheck size={18}/>Server-side recipe intelligence · Private workspace {syncStatus.toLowerCase()}</span><Link to="/connections" className="flex min-h-11 items-center font-semibold text-primary">Provider and quota details</Link></div>;}
