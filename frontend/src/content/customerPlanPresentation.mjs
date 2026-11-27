/** Customer-readable pricing; keep the actual price and commercial conditions. */
export function customerPlanPrice(value){return typeof value==='number'&&Number.isFinite(value)&&value>0?`$${Number.isInteger(value)?value.toFixed(0):value.toFixed(2)}/mo`:'';}
export function customerPlanTerms(value){return typeof value==='string'?value.trim().replace(/^Archived(?: [A-Za-z0-9-]+)* retail plan listing;\s*/i,'').replace(/^check current address-specific terms\.\s*/i,'').trim():'';}
