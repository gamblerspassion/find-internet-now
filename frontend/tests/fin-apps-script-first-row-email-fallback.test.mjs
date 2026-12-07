import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync(new URL('../../integrations/find-internet-now-apps-script/Code.gs',import.meta.url),'utf8');
function setup(existingHeaders=[]) {
 const rows=existingHeaders.length?[existingHeaders.slice()]:[];
 let columns=Math.max(2,existingHeaders.length),failGmail=false;
 const sent=[],config={};
 const sh={
  getLastRow(){let last=0;rows.forEach((r,i)=>{if(r?.some(v=>v!==''&&v!==undefined))last=i+1;});return last;},
  getLastColumn(){return Math.max(0,...rows.map(r=>r?.length||0));},
  getMaxColumns(){return columns;},
  insertColumnsAfter(_,n){columns+=n;},
  setFrozenRows(){},
  getRange(row,col,high=1,wide=1){
   const r={
    setValues(values){for(let i=0;i<values.length;i++){const dest=rows[row+i-1]||(rows[row+i-1]=[]);for(let j=0;j<values[i].length;j++)dest[col+j-1]=values[i][j];}return r;},
    setValue(v){return r.setValues([[v]]);},
    getValue(){return rows[row-1]?.[col-1]??'';},
    getDisplayValues(){return Array.from({length:high},(_,i)=>Array.from({length:wide},(_,j)=>String(rows[row+i-1]?.[col+j-1]??'')));},
    setFontWeight(){return r;},setBackground(){return r;},setFontColor(){return r;},setNumberFormat(){return r;},
    createTextFinder(value){return {matchEntireCell(){return this;},findNext(){
      for(let i=row-1;i<row+high-1;i++)if(String(rows[i]?.[col-1]??'')===String(value))return {getRow:()=>i+1};
      return null;
    }};}
   };return r;
  }
 };
 const ss={getId:()=> 'spreadsheet-synthetic',getSheetByName:()=>sh,insertSheet:()=>sh};
 const ctx=vm.createContext({
  SpreadsheetApp:{getActiveSpreadsheet:()=>ss,openById:()=>ss,flush(){}},
  LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>config[k]||'',setProperty:(k,v)=>{config[k]=v;}})},
  Utilities:{getUuid:()=> '12345678-1234-1234-1234-123456789012',formatDate:(_,__,format)=>format==='yyyy-MM-dd'?'2026-12-07':'12/07/2026 10:00:00 AM EST'},
  ContentService:{MimeType:{JSON:'json'},createTextOutput:value=>({getContent:()=>value,setMimeType(){return this;}})},
  GmailApp:{sendEmail(to,subject,text,options){if(failGmail)throw Error('simulated unavailable');sent.push({to,subject,text,options});}},
  UrlFetchApp:{fetch(){throw Error('unconfigured in QA');}},
  Logger:{log(){}},Date,Set,Array
 });
 vm.runInContext(source,ctx);
 const submit=data=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(data)}}).getContent());
 return {ctx,sh,rows,sent,submit,setFailGmail:value=>failGmail=value};
}
const lead={
 form_type:'contact',order_ref:'FIN-12345678',source:'FindInternetNow',consent:true,
 first_name:'Synthetic QA',last_name:'DO NOT PROCESS',email:'qa@example.com',
 phone:'5135550100',address:'123 Example Street',city:'Cincinnati',
 state:'OH',zip:'45240',provider:'Frontier',plan:'QA TEST ONLY',need:'Synthetic QA'
};
test('first POST creates all columns, appends a record and sends Gmail fallback',()=>{
 const a=setup(),res=a.submit({...lead});
 assert.equal(res.status,'ok');assert.equal(res.sheet_saved,true);assert.equal(res.sheet_row,2);
 assert.equal(res.order_ref,lead.order_ref);assert.equal(res.internal_email_status,'gmail_sent');
 assert.equal(a.rows[0].length,a.ctx.HEADERS.length);assert.equal(a.rows.length,2);
 assert.equal(a.rows[1][a.ctx.HEADERS.indexOf('email')],lead.email);
 assert.equal(a.sent.length,1);assert.equal(a.sent[0].to,'gamblerspassion@gmail.com');
 const repeat=a.submit({...lead});
 assert.equal(repeat.status,'ok');assert.equal(repeat.sheet_row,2);
 assert.equal(a.rows.length,2);assert.equal(a.sent.length,1);
});
test('a mail failure leaves the sheet record intact and a retry does not append another row',()=>{
 const a=setup();a.setFailGmail(true);
 const first=a.submit({...lead});
 assert.equal(first.status,'ok');assert.equal(first.sheet_saved,true);
 assert.equal(first.sheet_row,2);assert.equal(first.internal_email_status,'failed');
 assert.equal(a.rows.length,2);
 a.setFailGmail(false);const retry=a.submit({...lead});
 assert.equal(retry.status,'ok');assert.equal(retry.sheet_row,2);
 assert.equal(retry.internal_email_status,'gmail_sent');
 assert.equal(a.rows.length,2);assert.equal(a.sent.length,1);
});
test('old FIN headings are preserved and missing headings appended without losing field alignment',()=>{
 const a=setup(['timestamp','order_ref','legacy_note','email']);
 const res=a.submit({...lead});
 assert.equal(res.status,'ok');assert.equal(res.sheet_row,2);
 assert.deepEqual(a.rows[0].slice(0,4),['timestamp','order_ref','legacy_note','email']);
 assert.equal(a.rows[1][1],lead.order_ref);assert.equal(a.rows[1][3],lead.email);
 assert.equal(a.ctx.getRecord(a.sh,2).provider,'Frontier');
});
test('testEmail proves saved record, stable duplicate handling and owner notification',()=>{
 const a=setup(),result=a.ctx.testEmail();
 assert.equal(result.status,'ok');assert.equal(result.sheet_saved,true);
 assert.equal(result.sheet_row,2);assert.equal(result.internal_email_status,'gmail_sent');
 assert.equal(a.sent.length,1);assert.equal(a.rows.length,2);
});
