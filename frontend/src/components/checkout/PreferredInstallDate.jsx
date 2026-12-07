import {useState} from 'react';
import * as Popover from '@radix-ui/react-popover';
import {CalendarDays,ChevronLeft,ChevronRight} from 'lucide-react';
import {displayRequestDate,installWindow,requestToday,requestMonthDays,validInstallDate} from '@/content/requestContactFields.mjs';
const monthOffset=(month,n)=>{const d=new Date(month+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,7);};
export default function PreferredInstallDate({value,onChange,fieldClass,theme}){
 const today=requestToday(),{min,max}=installWindow(today),[open,setOpen]=useState(false),[month,setMonth]=useState(min.slice(0,7));
 const label=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(month+'-01T00:00:00Z'));
 return <div className="fin-install-picker" data-testid="request-install-picker">
 <label htmlFor="fin-install-date" className="fin-request-date-caption"><span className="fin-install-long-label">Preferred </span>install date <span className="font-normal text-dim">(optional)</span></label>
 <Popover.Root open={open} onOpenChange={v=>{if(v)setMonth((value&&validInstallDate(value,today)?value:min).slice(0,7));setOpen(v);}}>
 <Popover.Trigger asChild><button id="fin-install-date" type="button" className={fieldClass+' fin-install-trigger'} data-testid="request-install-date"><span>{displayRequestDate(value)||'MM/DD/YYYY'}</span><CalendarDays size={19} aria-hidden="true"/></button></Popover.Trigger>
 <Popover.Portal><Popover.Content side="top" align="end" sideOffset={8} collisionPadding={10} avoidCollisions={true} className="fin-install-calendar fin-install-floating" style={theme} aria-label="Preferred installation calendar">
 <div className="fin-install-header"><button type="button" aria-label="Previous month" disabled={month<=min.slice(0,7)} onClick={()=>setMonth(m=>monthOffset(m,-1))}><ChevronLeft size={18}/></button><strong aria-live="polite">{label}</strong><button type="button" aria-label="Next month" disabled={month>=max.slice(0,7)} onClick={()=>setMonth(m=>monthOffset(m,1))}><ChevronRight size={18}/></button></div>
 <div className="fin-install-grid">{['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=><span key={d} className="fin-install-weekday">{d}</span>)}{requestMonthDays(month).map(date=>{const available=validInstallDate(date,today);return <button type="button" key={date} aria-label={displayRequestDate(date)+(available?', available':', unavailable')} aria-pressed={value===date} disabled={!available} className={available?'fin-install-available':'fin-install-unavailable'} data-testid={'install-day-'+date} onClick={()=>{onChange(date);setOpen(false);document.getElementById('fin-install-date')?.focus();}}>{Number(date.slice(8))}</button>;})}</div>
 <div className="fin-install-legend"><span><i className="fin-install-available"/> Available</span><span><i className="fin-install-unavailable"/> Unavailable</span></div>
 <p className="fin-install-caption">Preferred date only. Provider confirmation required.</p>
 {value&&<button type="button" className="fin-install-clear" onClick={()=>{onChange('');setOpen(false);}}>Clear date</button>}
 </Popover.Content></Popover.Portal></Popover.Root>
 </div>;
}
