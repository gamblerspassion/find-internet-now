import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {publicDataInventory,configuredDataOrigin,verifyRemoteRelease} from './public-data-release-identity.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../public/data');
const inventory=publicDataInventory(root);
if(process.argv.includes('--remote'))console.log(JSON.stringify(await verifyRemoteRelease({origin:configuredDataOrigin(),inventory,full:process.argv.includes('--full')}),null,2));
else console.log(JSON.stringify(inventory.identity));
