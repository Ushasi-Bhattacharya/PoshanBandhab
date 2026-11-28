import { Outlet } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import { useApp } from '@/stores/AppStore';
export default function Layout() { const {syncStatus}=useApp(); return <div className="min-h-screen"><Sidebar/><div className="lg:ml-[232px]"><Header/><main className="mx-auto max-w-[1600px] p-5 pb-12 md:p-8"><Outlet/></main><footer className="flex flex-wrap justify-between gap-2 px-8 pb-6 text-xs text-muted-foreground"><span>Poshan Bandhab · Nourishment, made personal.</span><span>Private cloud workspace · {syncStatus} · Updates checked every 15 seconds</span></footer></div></div>; }
