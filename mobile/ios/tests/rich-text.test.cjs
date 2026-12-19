const test = require("node:test")
const assert = require("node:assert/strict")
const { richRuns, richBlocks } = require("../src/rich-text-model.ts")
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
