import test from 'node:test';import assert from 'node:assert/strict';import {routes,findRoute} from '../src/config/routes.js';import {normalizeQuery} from '../src/utils/text.js';import {searchRestaurants} from '../src/services/restaurants.js';
test('eight unique observed routes',()=>{assert.equal(routes.length,8);assert.equal(new Set(routes.map(r=>r.path)).size,8)});
test('unknown routes are not invented',()=>assert.equal(findRoute('/unknown'),undefined));
test('query normalized',()=>assert.equal(normalizeQuery('  A   B '),'A B'));
test('unconnected service is explicit',()=>assert.equal(searchRestaurants('test').status,'unavailable'));
