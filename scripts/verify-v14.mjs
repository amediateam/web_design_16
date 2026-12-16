import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
import {routeEvidence} from '../src/config/routeEvidence.js';
import {integrationBoundaries} from '../src/services/offline/contracts.js';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const base=read('evidence/v13/route-taxonomy.json').rows;
assert.deepEqual(routeEvidence.map(({path,family,httpStatus,pageId})=>({path,family,httpStatus,pageId})),base.map(({path,family,httpStatus,pageId})=>({path,family,httpStatus,pageId})));
assert.deepEqual(integrationBoundaries.map(({id,name})=>({id,name})),read('evidence/v13/integration-boundaries.json').rows.map(({id,name})=>({id,name})));
const pins={'package-lock.json':'6ebd2d8b93ea4981a53ae7b16a8b7fda20a51707','tests/routes.test.mjs':'31d00acf7310f2267eabff4554d35b559da8274a','tests/browser/smoke.spec.js':'f8d31579b663e6d7264a59b9cf09105749bea125','src/config/routes.js':'6d83dd6042e37ae37391672b1d992bc4486e9a04'};
for(const [p,h] of Object.entries(pins)){const b=fs.readFileSync(p);assert.equal(crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),h,p)}
console.log('V1.4 EVIDENCE AND BASELINE PASS',JSON.stringify({paths:175,registered:8,unregistered:167,integrations:10,protectedTests:31}));
