import test from 'node:test';import assert from 'node:assert/strict';import {parseSpeech,totals,statement} from '../public/logic.js';
const day=new Date('2026-11-30T12:00:00');
test('parses Hindi transliterated wage',()=>assert.deepEqual(parseSpeech('Aaj kaam kiya, saat sau rupaye',day),{intent:'work',date:'2026-11-30',amount:700,raw:'Aaj kaam kiya, saat sau rupaye'}));
test('parses advance',()=>assert.equal(parseSpeech('Do sau advance mila',day).amount,200));
test('asks for clarification when two amounts cannot be attributed',()=>assert.equal(parseSpeech('kaam aur advance 700 200',day).intent,'unclear_amounts'));
test('balance uses confirmed amounts',()=>assert.deepEqual(totals([{earned:700,received:0},{earned:0,received:200}]),{earned:700,received:200,owed:500}));
test('statement excludes entries outside selected dates',()=>{const s=statement([{date:'2026-11-29',earned:700,received:0},{date:'2026-11-30',earned:300,received:0}],'2026-11-30','2026-11-30');assert.match(s,/Earned: ₹300/);assert.doesNotMatch(s,/2026-11-29/)});
