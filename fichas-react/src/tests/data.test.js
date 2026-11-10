import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,fieldsFor,statsFor,barsFor,hideFor,isAgent,TABS} from '../data.js';

const keys=(t,c)=>fieldsFor(t,c).map(x=>x[0]);

test('ficha nova tem todas as listas e valores padrão', ()=>{
  const c=blank();
  for(const k of ['equip','acess','kag','pas','hab','npc','anot','promo','cond'])assert.ok(Array.isArray(c[k]),k);
  assert.deepEqual(c.lvl,{n:1,xp:0,next:100});
});
test('ghoul tem local, ocupação e kagune; ccg tem patente', ()=>{
  assert.ok(['localAtual','ocup','kagune','tipo'].every(k=>keys('ghoul',blank()).includes(k)));
  assert.ok(keys('ccg',blank()).includes('patente'));
  assert.ok(!keys('humano',blank()).includes('patente'));
});
test('ghoul que também é CCG ganha campos e atributo de CCG', ()=>{
  const c={...blank(),agent:true};
  assert.ok(keys('ghoul',c).includes('patente'));
  assert.ok(statsFor('ghoul',c).includes('Quinque'));
  assert.ok(isAgent('ghoul',c));
});
test('CCG que também é ghoul ganha Fome e atributos de ghoul', ()=>{
  const c={...blank(),hybrid:true};
  assert.ok(barsFor('ccg',c).includes('Fome'));
  assert.ok(statsFor('ccg',c).includes('Kagune'));
});
test('Status do ghoul não tem DEF Kagune', ()=>{
  assert.ok(!statsFor('ghoul',blank()).includes('DEF Kagune'));
});
test('Promoções só aparece para CCG', ()=>{
  assert.ok(hideFor('ghoul',blank()).includes('promo'));
  assert.ok(!hideFor('ccg',blank()).includes('promo'));
  assert.ok(!hideFor('ghoul',{...blank(),agent:true}).includes('promo'));
  assert.ok(TABS.some(t=>t[0]==='promo'));
});
