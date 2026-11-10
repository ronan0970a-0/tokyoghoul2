import test from 'node:test';
import assert from 'node:assert/strict';
import {toKatakana} from '../katakana.js';

test('nomes comuns', ()=>{
  assert.equal(toKatakana('Tom'),'トム');
  assert.equal(toKatakana('Koshi'),'コシ');
  assert.equal(toKatakana('Kaneki Ken'),'カネキ・ケン');
  assert.equal(toKatakana('Tiago Lucas'),'ティアゴ・ルカス');
  assert.equal(toKatakana('Luciana Machado'),'ルシアナ・マシャド');
});
test('vazio e símbolos não quebram', ()=>{
  assert.equal(toKatakana(''),'');
  assert.equal(toKatakana('   '),'');
  assert.equal(toKatakana('123 !!'),'');
});
