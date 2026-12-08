import approval from './publication-approval.json';
import {makeCanonicalNavigation} from './canonicalNavigation.mjs';
export const canonicalNavigation=makeCanonicalNavigation(approval.approvedPaths);
