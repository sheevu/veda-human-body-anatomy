import test from 'node:test';
import assert from 'node:assert/strict';
import { initialAtlasState, atlasTransition as step, isPartVisible } from '../src/atlas-view-state.js';
test('multi-selection, isolation, hiding and restoring preserve independent structures', () => {
  const original = initialAtlasState();
  let state = step(original, {type:'select', id:'a', system:'muscles'});
  state = step(state, {type:'multi'});
  state = step(state, {type:'select', id:'b', system:'muscles'});
  state = step(state, {type:'isolate'});
  assert.deepEqual(state.isolated, ['a','b']);
  assert.equal(isPartVisible(state, {id:'c',system:'muscles'}), false);
  state = step(state, {type:'hide'});
  assert.equal(isPartVisible(state, {id:'a',system:'muscles'}), false);
  assert.deepEqual(original, initialAtlasState());
  assert.deepEqual(step(state, {type:'reset'}), original);
});
test('search selection reveals a hidden part in a disabled system and isolation', () => {
  let state = {...initialAtlasState(), hidden:['a'], isolated:['b']};
  state = step(state, {type:'select',id:'a',system:'viscera'});
  assert.equal(isPartVisible(state, {id:'a',system:'viscera'}), true);
});
test('pins toggle without duplicates, opacity is bounded, layers restore', () => {
  let state = {...initialAtlasState(), selected:['a','b']};
  state = step(state, {type:'pin'});
  assert.deepEqual(state.pins,['a','b']);
  assert.deepEqual(step(state,{type:'pin'}).pins,[]);
  assert.equal(step(state,{type:'opacity',value:0}).opacity,.08);
  assert.equal(step(state,{type:'opacity',value:2}).opacity,1);
  assert.deepEqual(step(step(state,{type:'layer',id:'muscles'}),{type:'layer',id:'muscles'}).layers.sort(),state.layers.sort());
});
