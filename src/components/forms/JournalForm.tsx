import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { journalSchema } from '@/lib/validations';
import { useApp } from '@/stores/AppStore';
import { toast } from 'sonner';
interface Values {note:string;sleep:number;activity:number;}
export default function JournalForm() {
 const {state,update,today}=useApp();const {register,handleSubmit,reset,formState:{errors}}=useForm<Values>({resolver:zodResolver(journalSchema),defaultValues:{note:'',sleep:8,activity:30}});
 const save=(values:Values)=>{update({journal:[{...values,id:crypto.randomUUID(),date:today,mood:state.mood||'Not logged'},...state.journal]});reset();toast.success('Reflection updated. Cloud synchronisation is queued.');};
 return <form className="panel p-5" onSubmit={handleSubmit(save)}><h2 className="section-title">A moment for yourself</h2><div className="mt-4"><label htmlFor="journal-note" className="mb-2 block text-sm font-medium">What nourished you today?</label><textarea id="journal-note" rows={5} className="field" placeholder="A good meal, a walk, a moment of calm…" {...register('note')}/>{errors.note&&<p role="alert" className="text-sm text-destructive">! {errors.note.message}</p>}</div><div className="mt-4 grid grid-cols-2 gap-4"><div><label htmlFor="journal-sleep" className="mb-2 block text-sm font-medium">Sleep (hours)</label><input id="journal-sleep" type="number" step="0.5" className="field" {...register('sleep')}/>{errors.sleep&&<p role="alert" className="text-sm text-destructive">! {errors.sleep.message}</p>}</div><div><label htmlFor="journal-activity" className="mb-2 block text-sm font-medium">Activity (minutes)</label><input id="journal-activity" type="number" className="field" {...register('activity')}/>{errors.activity&&<p role="alert" className="text-sm text-destructive">! {errors.activity.message}</p>}</div></div><p className="my-4 text-xs text-muted-foreground">Manual entries only. No wearable or device connection.</p><button className="btn-primary" type="submit">Save reflection</button></form>;
}
