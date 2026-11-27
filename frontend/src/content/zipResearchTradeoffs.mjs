import {localReportVisible} from './localResearchVisibility.mjs';
import {readablePeriod} from './cityEvidenceCitations.mjs';
export function speedResearchPeriodLabel(period){const m=/^FCC (\d{4})-(\d{2}) reporting; imported \d{4}-\d{2}$/.exec(period||'');return m?`${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(m[2])-1]||m[2]} ${m[1]}`:readablePeriod(period);}
const tech=new Set(['fiber','cable','fixed_wireless','dsl']);
const good=n=>typeof n==='number'&&Number.isFinite(n)&&n>0&&n<=10000;
/** Compare download/upload within a shared reporting period. Never confuse
 * source-reported maxima with speed tiers available to buy. */
export function zipResearchTradeoff(record){
 const rows=(record?.speeds||[]).filter(s=>tech.has(s.technology)&&s.operator&&good(s.down)&&good(s.up)&&(/^(?:\d{4}-\d{2}-\d{2}|FCC \d{4}-\d{2} reporting; imported \d{4}-\d{2})$/.test(s.period||''))&&s.locations>=10&&localReportVisible(s,record.zip));
 const candidates=[];
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
  const a=rows[i],b=rows[j];if(a.period!==b.period||a.technology===b.technology)continue;
  const [high,low]=a.up>=b.up?[a,b]:[b,a];const uploadRatio=high.up/low.up;
  if(uploadRatio<2||high.up-low.up<20)continue;
  candidates.push({high,low,uploadRatio,downloadTradeoff:high.down<low.down});
 }
 candidates.sort((a,b)=>b.high.period.localeCompare(a.high.period)||Number(b.downloadTradeoff)-Number(a.downloadTradeoff)||b.high.up-b.low.up-(a.high.up-a.low.up)||b.uploadRatio-a.uploadRatio||a.high.operator.localeCompare(b.high.operator));
 return candidates[0]||null;
}
