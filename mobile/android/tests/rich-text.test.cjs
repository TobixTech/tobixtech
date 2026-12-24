const test = require("node:test")
const assert = require("node:assert/strict")
const { richRuns, richBlocks, chatLink } = require("../src/rich-text-model.ts")
test("single and double stars render bold; code, italic and math are preserved appropriately", () => {
  assert.deepEqual(richRuns("*Example* and **Study**"), [
    { text: "Example", style: "bold" }, { text: " and " }, { text: "Study", style: "bold" }
  ])
  assert.deepEqual(richRuns("x*y*z `*hello*` _notes_"), [
    { text: "x*y*z " }, { text: "*hello*", style: "code" }, { text: " " }, { text: "notes", style: "italic" }
  ])
})
test("AI headings, rules, lists, and a study-plan table become mobile blocks", () => {
  const v = richBlocks("### Gather the basics\n\n---\n1. Choose a course\n* Save a guide\n| What you need | Where to find it |\n| --- | --- |\n| Course guide | Study |")
  assert.deepEqual(v, [
    { kind: "heading", text: "Gather the basics" }, { kind: "rule" },
    { kind: "number", text: "Choose a course", marker: "1." },
    { kind: "bullet", text: "Save a guide", marker: "•" },
    { kind: "table", headings: ["What you need", "Where to find it"], rows: [["Course guide", "Study"]] },
  ])
})
test("untrusted markup stays inert text, not an action", () => {
  assert.deepEqual(richBlocks("<script>bad</script>\nhttps://example.invalid"), [
    { kind: "paragraph", text: "<script>bad</script>" }, { kind: "paragraph", text: "https://example.invalid" },
  ])
})

test("chat resource links shorten raw URLs and preserve ordinary markdown", () => {
  const id = "99734062-015f-5fdf-a18c-8cc0c287c043"
  const url = "https://tobixfuoye.com.ng/exam-practice/" + id
  const reply = "**CBT practice**\n- SEN 201 · Day 1: Software Engineering Foundations and SDLC – " + url
  const blocks = richBlocks(reply)
  assert.deepEqual(richRuns(blocks[0].text, true), [{ text: "CBT practice", style: "bold" }])
  const runs = richRuns(blocks[1].text, true)
  assert.equal(runs.map(r => r.text).join(""), "SEN 201 · Day 1: Software Engineering Foundations and SDLC – Open CBT practice")
  assert.equal(runs.find(r=>r.link).link.resourcePath, "/exam-practice/exams/" + id)
  assert.equal(runs.find(r=>r.link).link.url, url)
  assert.equal(richRuns(url)[0].text, url)
  assert.equal(richRuns(url)[0].link, undefined)
})
test("markdown guide labels and inline formatting retain only validated URLs", () => {
  const url = "https://app.unibix.com.ng/study-resources/guides/sen-201-foundations"
  const link = richRuns("**[Read SEN 201](" + url + ")**", true)[0]
  assert.equal(link.text, "Read SEN 201")
  assert.equal(link.link.resourcePath, "/study-resources/guides/sen-201-foundations")
  const bold = richRuns("**Read " + url + "**", true)
  assert.equal(bold.map(r=>r.text).join(""), "Read Read study guide")
  assert.equal(bold[0].style, "bold")
  assert.equal(bold[1].link.resourcePath, "/study-resources/guides/sen-201-foundations")
  assert.equal(richRuns(url + ".", true).at(-1).text, ".")
})
test("reject credentials, unsafe schemes, ports, backslashes and malformed hosts", () => {
  const rejected = [
    "javascript:alert(1)", "http://tobixfuoye.com.ng", "//tobixfuoye.com.ng",
    "https://tobixfuoye.com.ng@evil.example", "https://evil.example:443", "https://tobixfuoye.com.ng\\@evil.example",
    "https://.evil.example", "https://evil..example", "https://127.0.0.1", "https://evil.example\n/foo",
    "https://tobixfuoye.com.ng%2fevil.example", "https://evil.example/<script>"
  ]
  for (const url of rejected) assert.equal(chatLink(url), null, url)
  assert.equal(richRuns("[Unsafe](javascript:alert(1))", true).some(r=>r.link), false)
  assert.equal(richRuns("[Unsafe](data:text/html,evil)", true).some(r=>r.link), false)
  const spoof = chatLink("https://tobixfuoye.com.ng.evil.example/exam-practice", "Official CBT")
  assert.equal(spoof.resourcePath, undefined)
  assert.equal(spoof.label, "Official CBT · tobixfuoye.com.ng.evil.example")
})
test("external URLs expose their actual host, images and code are inert", () => {
  const url = "https://ies.ed.gov/path/to/reference"
  assert.equal(richRuns("[Reference](" + url + ")", true)[0].text, "Reference · ies.ed.gov")
  assert.equal(richRuns("![Remote image](" + url + ")", true).some(r=>r.link), false)
  assert.equal(richRuns(String.fromCharCode(96) + url + String.fromCharCode(96), true)[0].link, undefined)
  const fence = String.fromCharCode(96).repeat(3)
  assert.deepEqual(richBlocks(fence+"c++\n"+url+"\n"+fence), [{kind:"code",text:url}])
})
test("native chat hands exact resource paths to the campus route and gates external links", () => {
  const fs=require("node:fs"), path=require("node:path")
  const chat=fs.readFileSync(path.join(__dirname,"../src/tobix-ai/index.tsx"),"utf8")
  const workspace=fs.readFileSync(path.join(__dirname,"../src/campus/workspace.tsx"),"utf8")
  const rich=fs.readFileSync(path.join(__dirname,"../src/ui-rich-text.tsx"),"utf8")
  assert.match(chat,/ai: \{ alignSelf: "stretch"/)
  assert.match(chat,/linkify onLinkPress=\{onLinkPress\}/)
  assert.match(chat,/<RichText linkify text=\{preview\}/)
  assert.match(chat,/Alert\.alert\("Open in browser\?", link\.host/)
  assert.match(chat,/onOpenResource\?\.\(link\.resourcePath\)/)
  assert.match(chat,/followLatest\.current && \(history\.length/)
  assert.match(workspace,/const target=sharedPath\(path\)/)
  assert.match(workspace,/if\(contentHeld\|\|!target/)
  assert.match(workspace,/setShared\(\{target,at:String\(Date\.now\(\)\)\}\)/)
  assert.match(rich,/onPress=\{link && onLinkPress \? \(\) => onLinkPress\(link\) : undefined\}/)
})
