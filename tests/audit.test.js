const {test} = require('node:test');
const assert = require('node:assert/strict');
const {parse,summarize,compare} = require('../analysis');
const file = (name, data) => new File([JSON.stringify(data)], name);
const followers = (...names) => file('followers_1.json', names.map(value => ({string_list_data:[{value}]})));
const following = (...names) => file('following.json', {relationships_following:names.map(title=>({title}))});

test('handles current and legacy fields and merges multiple numbered parts', async ()=>{
  const snapshot = await parse([
    file('followers_2.json',[{string_list_data:[{href:'https://www.instagram.com/_u/Sofia/'}]}]),
    followers('ANA','ana','@b'),
    following('ana','mary','sofia')
  ]);
  assert.deepEqual(summarize(snapshot),{mutual:['ana','sofia'],outgoing:['mary'],incoming:['b']});
});
test('missing followers differ from accounts that never followed back', async ()=>{
  const old=await parse([followers('former','friend'),following('friend','writer')]);
  const now=await parse([followers('friend','new'),following('friend','writer','artist')]);
  assert.deepEqual(compare(now,old),{joined:['new'],missing:['former'],added:['artist'],removed:[]});
  assert.deepEqual(summarize(now).outgoing,['writer','artist']);
});
test('empty lists are valid', async ()=>{
  assert.deepEqual(summarize(await parse([followers(),following()])),{mutual:[],outgoing:[],incoming:[]});
});
test('rejects duplicate parts, missing parts, wrong files and incomplete selections', async ()=>{
  await assert.rejects(parse([followers(),followers(),following()]),/Duplicate/);
  await assert.rejects(parse([file('followers_3.json',[]),following()]),/missing/);
  await assert.rejects(parse([file('likes.json',[])]),/only/);
  await assert.rejects(parse([following()]),/both/);
});
test('rejects invalid handles and malformed data', async ()=>{
  for (const name of ['<script>', '=formula', 'fake,user', 'a/b']) {
    await assert.rejects(parse([followers(name),following()]),/record/);
  }
  await assert.rejects(parse([new File(['{'],'followers.json')]),/read JSON/);
  await assert.rejects(parse([file('followers.json',{}),following()]),/structure/);
});
test('legacy array and wrapped followers use the same logic',async()=>{
  const data = await parse([file('followers.json',{relationships_followers:[{title:'abi'}]}),
    file('following.json',[{string_list_data:[{href:'https://instagram.com/abi/'}]}])]);
  assert.deepEqual(summarize(data).mutual,['abi']);
});
