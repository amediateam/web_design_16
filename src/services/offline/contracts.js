// Independent local contracts; no original endpoints, credentials or provider schemas.
/** @typedef {{status:'unavailable',message:string}} OfflineResult */
/** @typedef {{kind:'restaurant.lookup',query:string}|{kind:'demo.status'}} OfflineRequest */
export const integrationBoundaries=Object.freeze([
  {
    "id": "INT-01",
    "name": "Consent/privacy"
  },
  {
    "id": "INT-02",
    "name": "Monitoring/analytics"
  },
  {
    "id": "INT-03",
    "name": "Marketing forms and input formatting"
  },
  {
    "id": "INT-04",
    "name": "Motion and UI libraries"
  },
  {
    "id": "INT-05",
    "name": "Video embed"
  },
  {
    "id": "INT-06",
    "name": "Maps reference"
  },
  {
    "id": "INT-07",
    "name": "Demo communications"
  },
  {
    "id": "INT-08",
    "name": "Demo application configuration"
  },
  {
    "id": "INT-09",
    "name": "Opaque/support resources"
  },
  {
    "id": "INT-10",
    "name": "Demo build entry/runtime candidates"
  }
].map(x=>Object.freeze({...x,runtime:'DISABLED',originalContract:'HOLD'})));
const messages=Object.freeze({'restaurant.lookup':'Restaurant lookup is not connected in this prototype.','demo.status':'The demo service is not connected. No personal information is collected or transmitted.'});
/** @param {unknown} request @returns {OfflineResult} */
export function executeOffline(request){
 if(!request||typeof request!=='object'||Array.isArray(request))throw new TypeError('Invalid local request');
 const keys=Object.keys(request).sort().join(',');
 if(request.kind==='restaurant.lookup'){
  if(keys!=='kind,query'||typeof request.query!=='string'||!request.query.trim())throw new TypeError('Invalid restaurant lookup');
 }else if(request.kind==='demo.status'){
  if(keys!=='kind')throw new TypeError('Unexpected demo input');
 }else throw new TypeError('Unknown local operation');
 return Object.freeze({status:'unavailable',message:messages[request.kind]});
}
export function getIntegrationBoundary(id){return integrationBoundaries.find(x=>x.id===id)??null}
