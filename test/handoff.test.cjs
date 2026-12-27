'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { handoff } = require('../apps/desktop/native/handoff.cjs')
function fixture() {
  let now = new Date(2026, 11, 27, 23, 59).getTime()
  const service = handoff(() => now)
  const space = {name:'Chemistry', task:'Review', minutes:25, resources:[{id:'local-only'}], note:'private'}
  service.observe({spaces:[space]})
  const prepare = {type:'prepare',version:1,spaceId:0,task:'Read',minutes:15,replaceId:null,
    revision:service.snapshot().spaces[0].revision}
  return {service, prepare, space, advance: ms => {now += ms}}
}
test('only current approved revisions queue and no launch targets are shared', () => {
  const {service, prepare, space} = fixture()
  assert.doesNotMatch(JSON.stringify(service.snapshot()), /private|local-only/)
  for (const change of [{version:2},{minutes:14},{minutes:121},{task:' '},{spaceId:1},{path:'x'},{revision:'old'}])
    assert.throws(() => service.action({...prepare,...change}))
  const first = service.action(prepare).preparation
  assert.throws(() => service.action(prepare))
  const next = service.action({...prepare,replaceId:first.id}).preparation
  assert.equal(service.claim(first.id),null)
  service.observe({spaces:[{...space, resources:[]}]})
  assert.equal(service.claim(next.id),null)
  assert.throws(() => service.action(prepare))
})
test('queued requests expire at PC midnight or cancel before Ready', () => {
  const {service, prepare, advance} = fixture()
  const {id} = service.action(prepare).preparation
  service.action({version:1,type:'cancel',id})
  assert.equal(service.claim(id), null)
  const second = service.action(prepare).preparation
  advance(60000)
  assert.equal(service.claim(second.id),null)
})
test('only one claim, reported partial result, one deadline, acknowledged early exit', () => {
  const {service, prepare, space, advance} = fixture()
  const {id} = service.action(prepare).preparation
  const start = {version:1,type:'start',id}
  assert.throws(() => service.action(start))
  assert.equal(service.claim(id).id,id)
  assert.equal(service.claim(id),null)
  const state = {spaces:[space], mode:'launch', run:{phoneId:id,results:[{status:'opened'},{status:'failed'}]}}
  service.observe(state)
  assert.equal(service.action(start).preparation.status,'partial')
  const deadline = service.poll().request.deadline
  advance(75000)
  service.action(start)
  assert.equal(service.poll().request.deadline,deadline)
  state.run.deadline = deadline
  state.mode = 'focus'
  service.observe(state)
  assert.equal(service.poll().request,null)
  assert.throws(() => service.action(start))
  service.action({...start,type:'end'})
  assert.equal(service.snapshot().preparation.status,'focus')
  service.observe({...state, mode:'complete'})
  assert.equal(service.snapshot().preparation.status,'complete')
  assert.equal(service.poll().request,null)
})
