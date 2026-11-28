import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';
export default function NotFound() {return <div className="panel flex min-h-[60vh] flex-col items-center justify-center p-8 text-center"><Sprout size={40} className="text-primary"/><p className="eyebrow mt-5">404 · A little off the path</p><h1 className="mt-3 text-3xl font-bold">Let’s get you back to nourishment.</h1><p className="mt-3 text-sm text-muted-foreground">This page could not be found.</p><Link to="/" className="btn-primary mt-6">Return to overview</Link></div>;}
