import type { ReactNode } from 'react';
interface Props { title: string; description: string; eyebrow?: string; action?: ReactNode; }
export default function PageHeading({title,description,eyebrow='Your nourishment workspace',action}:Props) { return <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow mb-2">{eyebrow}</p><h1 className="text-[28px] font-bold tracking-tight">{title}</h1><p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p></div>{action}</div>; }
