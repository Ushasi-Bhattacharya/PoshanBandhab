import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import { useApp } from '@/stores/AppStore';

import { validateRecipe } from '@/lib/allergyValidationService';
import PageHeading from '@/components/features/PageHeading';
import RecipeCard from '@/components/features/RecipeCard';
export default function SavedRecipes() { const {state,recipes:library}=useApp();const recipes=library.filter(r=>state.saved.includes(r.id)&&validateRecipe(r,state.profile).allowed);return <><PageHeading title="Good recipes are worth keeping." description="Private favourites, synchronised to your account and checked against current exclusions." eyebrow="Saved Recipes"/>{state.saved.length>recipes.length&&<p className="panel mb-5 p-4">Some references are still loading, expired or blocked by your current exclusions. Open Recipe Studio to refresh them.</p>}<div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{recipes.map(r=><RecipeCard key={r.id} recipe={r}/>)}</div>{!recipes.length&&<div className="panel py-16 text-center"><Heart size={36} className="mx-auto text-primary"/><h2 className="section-title mt-4">Your favourites will feel at home here.</h2><p className="mt-2 text-sm text-muted-foreground">Save recipes using the heart button in Recipe Studio.</p><Link to="/recipes" className="btn-primary mt-5">Discover a favourite <ArrowRight size={16}/></Link></div>}</>; }
