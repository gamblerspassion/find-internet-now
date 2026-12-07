/** Shared checkout input formatting and date validation. Dates are calendar dates,
 * not timestamps; Eastern business dates keep client and intake validation aligned. */
export const phoneDigits=value=>{const d=String(value??'').replace(/\D/g,'');return d.length===11&&d.startsWith('1')?d.slice(1):d;};
export function formatRequestPhone(value){const d=phoneDigits(value).slice(0,10);return d.length<=3?d:d.length<=6?'('+d.slice(0,3)+') '+d.slice(3):'('+d.slice(0,3)+') '+d.slice(3,6)+'-'+d.slice(6);}
export const validRequestPhone=value=>/^[2-9]\d{2}[2-9]\d{6}$/.test(phoneDigits(value));
export function formatDobInput(value){const d=String(value??'').replace(/\D/g,'').slice(0,8);return d.length<=2?d:d.length<=4?d.slice(0,2)+'/'+d.slice(2):d.slice(0,2)+'/'+d.slice(2,4)+'/'+d.slice(4);}
export function validIsoDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return false;const t=Date.parse(value+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===value;}
export function dobInputToIso(value){if(!/^\d{2}\/\d{2}\/\d{4}$/.test(value||''))return '';const [m,d,y]=value.split('/'),iso=y+'-'+m+'-'+d;return validIsoDate(iso)?iso:'';}
export function displayRequestDate(value){if(!validIsoDate(value))return '';const [y,m,d]=value.split('-');return m+'/'+d+'/'+y;}
export function requestToday(now=new Date()){const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const v=Object.fromEntries(parts.map(p=>[p.type,p.value]));return v.year+'-'+v.month+'-'+v.day;}
export function addRequestDays(date,days){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
export function installWindow(today=requestToday()){return {min:addRequestDays(today,2),max:addRequestDays(today,14)};}
export function validInstallDate(date,today=requestToday()){const {min,max}=installWindow(today);return validIsoDate(date)&&date>=min&&date<=max;}
export const validOptionalDob=(value,today=requestToday())=>!value||Boolean(dobInputToIso(value)&&dobInputToIso(value)<=today&&dobInputToIso(value)>='1900-01-01');
export function requestMonthDays(month){const first=month+'-01',start=addRequestDays(first,-new Date(first+'T00:00:00Z').getUTCDay());return Array.from({length:42},(_,i)=>addRequestDays(start,i));}
