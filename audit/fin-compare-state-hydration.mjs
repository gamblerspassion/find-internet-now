import fs from 'node:fs';import assert from 'node:assert/strict';
const a=JSON.parse(fs.readFileSync('evidence/baseline-state-results.json')),b=JSON.parse(fs.readFileSync('evidence/candidate-state-results.json'));
assert.equal(a.length,56);assert.equal(b.length,56);const summary=[];
for(let i=0;i<a.length;i++){const x=a[i],y=b[i];assert.equal(x.state,y.state);assert.equal(x.status,y.status,x.state+' status');if(x.status!=='ok'){assert.equal(x.error,y.error);continue;}
for(const k of ['htmlSha','headSha','otherDataSha','usedRegistrySha','networkCount'])assert.equal(x[k],y[k],x.state+' '+k);
assert.ok(y.registryCount<=x.registryCount);assert.ok(y.hydrationBytes<=x.hydrationBytes);
summary.push({state:x.state,oldBytes:x.hydrationBytes,newBytes:y.hydrationBytes,oldGzip:x.hydrationGzipBytes,newGzip:y.hydrationGzipBytes,networks:x.networkCount});
}
assert.ok(summary.length>=50);fs.writeFileSync('evidence/state-parity.json',JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));
