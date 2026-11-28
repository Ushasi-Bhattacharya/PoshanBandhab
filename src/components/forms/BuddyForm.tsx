import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Send } from 'lucide-react';
const schema=z.object({message:z.string().trim().min(1,'Enter your ingredients or a question.')});
interface Props { onSend:(message:string)=>void; disabled?:boolean; }
export default function BuddyForm({onSend,disabled=false}:Props) { const {register,handleSubmit,reset,formState:{errors}}=useForm<{message:string}>({resolver:zodResolver(schema)});return <form className="border-t p-5" onSubmit={handleSubmit(({message})=>{onSend(message);reset();})}><label htmlFor="buddy-message" className="mb-2 block text-sm font-medium">What ingredients would you like to use?</label><div className="flex gap-3"><input id="buddy-message" disabled={disabled} {...register('message')} className="field" placeholder="I have rice, tomatoes and peas…"/><button className="btn-primary" type="submit" disabled={disabled} aria-label={disabled?'Wait for recipe intelligence':'Send message'}><Send size={18}/></button></div>{errors.message&&<p role="alert" className="mt-2 text-sm text-destructive">! {errors.message.message}</p>}</form>; }
