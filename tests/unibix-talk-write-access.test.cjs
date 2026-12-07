const { test } = require("node:test")
const assert = require("node:assert/strict")
const fs = require("node:fs")
const vm = require("node:vm")
const ts = require("typescript")
const owner = "11111111-1111-4111-8111-111111111111"
const post = "22222222-2222-4222-8222-222222222222"
const comment = "33333333-3333-4333-8333-333333333333"

function fixture({ enabled = true, allowed = true, validTarget = true } = {}) {
  const writes = []
  const rpc = []
  const exports = {}
  const { outputText } = ts.transpileModule(fs.readFileSync("lib/unibix/talk-v11.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  vm.runInNewContext(outputText, { exports, Response, process: { env: { UNIBIX_TALK_NATIVE_WRITES: enabled ? "1" : "0" } },
    require: id => id === "./identity" ? { uidPattern: /^[0-9a-f-]{36}$/i } : {} })
  const db = {
    rpc: async (name, args) => { rpc.push([name,args.p_owner]); return { data: allowed } },
    from(table) {
      const q = {
        select() { return q }, eq() { return q },
        async maybeSingle() { return { data: table === "talk_posts" ? { id: post, like_count: 1 } :
          validTarget ? { id: comment, like_count: 1, post_id: post, parent_comment_id: null, body: "Campus question", display_name: "Student" } : null } },
        async insert(payload) { writes.push([table,payload]); return {} },
      }
      return q
    },
  }
  const call = (action, payload, authOwner = owner) => exports.talkApi(db, { userId:owner }, {auth_user_id:authOwner,name:"Student"}, action, payload)
  return {call,writes,rpc}
}
test("native comments and post/comment likes use the verified member, not a submitted identity", async () => {
  const f = fixture()
  const r = await f.call("talk-comment", { p_post: post, p_body: "Campus question", p_request: comment, user_id: "ignored" })
  assert.equal(r.status, 201)
  assert.equal(f.writes[0][1].user_id, owner)
  assert.equal(f.writes[0][1].display_name, "Student")
  assert.equal((await f.call("talk-like", { p_post: post, p_comment: comment, p_liked: true })).status, 200)
  assert.equal(f.writes[1][1].comment_id, comment)
  assert.equal(f.rpc.length, 2)
})
test("closed gate, wrong owner, missing parent/target and quota never mutate a discussion", async () => {
  const payload = { p_post: post, p_comment: comment, p_liked: true }
  for (const [f, expected, uid] of [
    [fixture({ enabled: false }), 403, owner],
    [fixture(), 403, post],
    [fixture({ validTarget: false }), 404, owner],
    [fixture({ allowed: false }), 429, owner],
  ]) {
    assert.equal((await f.call("talk-like", payload, uid)).status, expected)
    assert.equal(f.writes.length, 0)
  }
})
