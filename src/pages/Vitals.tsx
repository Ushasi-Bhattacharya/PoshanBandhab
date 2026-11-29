/*Lazy import:*/
const Connections=lazy(()=>import('@/pages/Connections'));
const Vitals = lazy(() => import('@/pages/Vitals'));
/*Rpute:*/
<Route path="/connections" element={<Connections/>}/>
<Route path="/vitals" element={<Vitals/>}/>


