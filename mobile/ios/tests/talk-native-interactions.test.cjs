const assert = require('node:assert/strict')
const { test } = require('node:test')
const { readFileSync } = require('node:fs')
const vm = require('node:vm')
const ts = require('typescript')

const code = ts.transpileModule(readFileSync('src/campus/talk-v11.tsx', 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText
const id = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
const commentId = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
const post = {id, slug:'welcome', title:'Welcome', body:'Welcome in', category:'general', pinned:false, createdAt:'2026-12-01', commentCount:1, liked:false, likeCount:0}
const comment = {id:commentId, parent:null, name:'Member', staff:false, createdAt:'2026-12-01', body:'**Welcome**', liked:false, likeCount:0}
const nodes = (node) => node && typeof node === 'object' ? [node, ...[node.props?.children].flat(Infinity).flatMap(nodes)] : []
const text = (node) => [node.props?.children].flat(Infinity).filter(t => typeof t === 'string').join(' ')
const labeled = (items, label) => items.find(x => x.props?.accessibilityLabel === label &&
  (x.type === 'Pressable' || x.type === 'TextInput'))
const jsx = (type,props) => ({type,props})
const clone = value => JSON.parse(JSON.stringify(value))

function fixture({writes, selected=true, draft='', parent, answer=(action,payload)=>action==='talk-like'
  ? {liked:true,likeCount:1}
  : {comment:{...comment,id:'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',body:payload.p_body,parent:payload.p_parent}}}) {
  const state = [{items:[post], nextOffset:null, writes}, {post,items:[comment],nextOffset:null,writes}, selected?post:undefined, 'ready', 0, '', false, draft, parent, [], false]
  const calls=[], changes=[]
  let cursor=0, refCursor=0
  const focus=[];const scroll=[];const refs=[]
  const mod={exports:{}}
  vm.runInNewContext(code, { exports:mod.exports, requestAnimationFrame:fn=>fn(),
    require(module) {
      if(module==='./saved-items')return {useSavedItems:()=>({ready:true,has:()=>false,toggle(){},only:false,count:0})}
      if(module==='../study-progress/haptics')return {studyTap(){}}
      if(module==='react/jsx-runtime')return {jsx,jsxs:jsx,Fragment:'Fragment'}
      if(module==='react')return {useEffect(){},useState(){const i=cursor++;return [state[i],v=>{state[i]=typeof v==='function'?v(state[i]):v;changes.push(i)}]},useRef(initial){
        const i=refCursor++
        return refs[i]??(refs[i]={current:i===0?{focus:()=>focus.push(true)}:i===1?{scrollTo:v=>scroll.push(v)}:initial})
      }}
      if(module==='react-native')return {Keyboard:{dismiss(){}},Platform:{OS:'android'},StyleSheet:{create:x=>x},...Object.fromEntries(['Modal','KeyboardAvoidingView','Pressable','ScrollView','Text','TextInput','View'].map(x=>[x,x]))}
      if(module==='expo-web-browser')return {openBrowserAsync(){throw Error('discussion actions must stay in-app')}}
      if(module==='../theme')return {colors:{}}
      if(module==='../share/model')return require('../src/share/model.ts')
      if(module==='./talk-format')return require('../src/campus/talk-format.ts')
      if(module==='./request-id')return require('../src/campus/request-id.ts')
      return {Icon:'Icon',UnibixLoader:'UnibixLoader',ScreenHeading:'ScreenHeading',RichText:'RichText'}
    } })
  const render=()=>{
    cursor=0;refCursor=0
    return nodes(mod.exports.TalkScreen({request:async(action,payload)=>{
      calls.push({action,payload:clone(payload)})
      return answer(action,payload)
    }}))
  }
  return {state,calls,changes,render,focus,scroll}
}

test('read-only thread explicitly explains missing composer and disables likes', () => {
  const f=fixture({writes:false})
  const output=f.render()
  assert.equal(labeled(output,'Write a comment'),undefined)
  assert(output.find(n=>n.type==='Text'&&text(n)==='READ-ONLY'))
  assert(output.find(n=>n.type==='Text'&&text(n).includes('aren’t available')))
  assert.equal(labeled(output,'Like post').props.disabled,true)
  assert.equal(labeled(output,'Like comment').props.disabled,true)
  assert.equal(labeled(output,'Reply to Member'),undefined)
  assert.deepEqual(f.calls,[])
})

test('feed opens comments natively and thread opens formatted replies', async () => {
  const feed=fixture({writes:true,selected:false})
  labeled(feed.render(),'Open comments on Welcome').props.onPress()
  assert.equal(feed.state[2].id,id)
  const f=fixture({writes:true,draft:'Reply from the app'})
  let screen=f.render()
  assert.equal(screen.find(n=>n.type==='RichText').props.text,'**Welcome**')
  labeled(screen,'Reply to Member').props.onPress()
  screen=f.render()
  screen.find(n=>n.type==='Modal').props.onShow()
  assert.equal(f.focus.length,1)
  assert(labeled(screen,'Write a reply'))
  screen.find(n=>n.type==='Pressable'&&nodes(n).some(t=>t.type==='Text'&&text(t)==='Post reply')).props.onPress()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(f.calls[0].action,'talk-comment')
  assert.equal(f.calls[0].payload.p_post,id)
  assert.equal(f.calls[0].payload.p_parent,commentId)
  assert.equal(f.calls[0].payload.p_body,'Reply from the app')
  assert.match(f.calls[0].payload.p_request,/^[a-f0-9-]{36}$/)
  assert.equal(f.state[7],'')
  assert.equal(f.state[6],false)
  assert.equal(f.state[5],'Reply posted.')
})

test('comment and post likes send separate official app requests', async () => {
  const f=fixture({writes:true})
  labeled(f.render(),'Like comment').props.onPress()
  await new Promise(resolve=>setImmediate(resolve))
  labeled(f.render(),'Like post').props.onPress()
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(f.calls,[{action:'talk-like',payload:{p_post:id,p_comment:commentId,p_liked:true}},
    {action:'talk-like',payload:{p_post:id,p_liked:true}}])
  const screen=f.render()
  assert(labeled(screen,'Unlike comment'))
  assert(labeled(screen,'Unlike post'))
})


test('the mobile editor keeps a failed reply draft and retries the same request after reopening', async () => {
  let first = true
  const draft = 'This reply must stay'
  const f=fixture({writes:true,draft,answer:(action,payload)=>{
    if(first){first=false;throw Error('network lost')}
    return {comment:{...comment,id:'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',body:payload.p_body,parent:payload.p_parent}}
  }})
  const postReply = screen => screen.find(n=>n.type==='Pressable'&&nodes(n).some(t=>t.type==='Text'&&text(t)==='Post reply')).props.onPress()
  labeled(f.render(),'Reply to Member').props.onPress()
  postReply(f.render())
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(f.state[7],draft)
  assert.match(f.state[5],/retry/)
  f.render().find(n=>n.type==='Modal').props.onRequestClose()
  assert(!f.render().some(n=>n.type==='Modal'))
  labeled(f.render(),'Continue discussion draft').props.onPress()
  assert.equal(labeled(f.render(),'Write a reply').props.value,draft)
  postReply(f.render())
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(f.calls[1].payload,f.calls[0].payload)
  assert.equal(f.state[7],'')
  assert(!f.render().some(n=>n.type==='Modal'))
})
