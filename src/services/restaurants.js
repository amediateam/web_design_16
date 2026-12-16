import {executeOffline} from './offline/contracts.js';
// Preserve the existing service response for nonempty UI queries.
export function searchRestaurants(query){return executeOffline({kind:'restaurant.lookup',query:typeof query==='string'&&query.trim()?query:'(unspecified)'})}
