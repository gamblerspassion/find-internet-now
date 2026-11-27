import { shoppingPrice } from "../../data/commercial/shoppingPriceCatalog.mjs";
/** Existing customer offer adapter; informational examples require opt-in. */
export function providerPriceSummary(option,state="",includeResearch=false){return shoppingPrice(option,state,{includeResearch});}
