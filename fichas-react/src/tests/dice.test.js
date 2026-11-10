import test from 'node:test';
import assert from 'node:assert/strict';
import {roll} from '../rollDice.js';

const stats={'Força':3,'Defesa':2,'Auto Controle':4};

test('soma dados, números e atributos', ()=>{
  for(let i=0;i<200;i++){
    const r=roll('1d20+Força+2',stats);
    assert.ok(r.total>=6&&r.total<=25);
  }
});
test('atributo com espaço, maiúsculas e acento', ()=>{
  assert.equal(roll('1d20+auto controle',stats).parts[1].val,4);
});
test('rejeita expressão inválida com mensagem clara', ()=>{
  assert.throws(()=>roll('',stats),/Digite/);
  assert.throws(()=>roll('1d20+Magia',stats),/desconhecido/);
  assert.throws(()=>roll('1d20Força',stats),/Use \+ ou −/);
  assert.throws(()=>roll('0d6',stats),/1 a 100/);
  assert.throws(()=>roll('1d1',stats),/2 a 1000/);
});
test('vantagem e desvantagem mantêm o dado certo', ()=>{
  for(let i=0;i<200;i++){
    const hi=roll('2d20kh1',stats),lo=roll('2d20kl1',stats);
    const [a,b]=hi.parts[0].rs;
    assert.equal(hi.total,Math.max(a,b));
    const [c,d]=lo.parts[0].rs;
    assert.equal(lo.total,Math.min(c,d));
  }
});
test('subtração e espaços', ()=>{
  const r=roll('1d4 + Defesa − 1',stats);
  assert.equal(r.total,r.parts[0].rs[0]+2-1);
});
