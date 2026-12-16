import rows from './route-evidence.data.js';
import {routes} from './routes.js';
const local=new Set(routes.map(r=>r.path));
export const routeEvidence=Object.freeze(rows.map(r=>Object.freeze({...r,registered:local.has(r.path),status:r.httpStatus===200?'HISTORICAL_HTTP_200':'DISCOVERED_ONLY'})));
const index=new Map(routeEvidence.map(r=>[r.path,r]));
export function getRouteEvidence(path){return index.get(path)??null}
export function isRegisteredPath(path){return getRouteEvidence(path)?.registered===true}
export function getLayoutBoundary(path){return path==='/demo'?'demo':isRegisteredPath(path)?'marketing':'not-found'}
