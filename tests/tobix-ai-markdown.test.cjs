const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), ts=require('typescript');
const src=fs.readFileSync(path.join(__dirname,'../lib/tobix-ai/markdown.ts'),'utf8');
const output=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const moduleResult={exports:{}};
new Function('module','exports',output)(moduleResult,moduleResult.exports);
const {parseInline,parseMessage}=moduleResult.exports;
const body='Here are your SEN 201 resources:\n\n**CBT practice**\n- “SEN 201 · Day 1 Foundations” – https://tobixfuoye.com.ng/exam-practice/99734062-015f-5fdf-a18c-8cc0c287c043\n- “SEN 201 · Day 1 Applied Cases” – https://tobixfuoye.com.ng/exam-practice/e94ad962-114d-54e7-a4c9-123456789abc\n\n## Guides\n[Read SEN 201 guide](/study-resources/guides/sen-201)'
const b=parseMessage(body)
assert.equal(b[0].kind,'paragraph')
assert.equal(parseInline(b[1].text)[0].kind,'strong')
assert.equal(b[2].kind,'list')
assert.equal(b[2].items.length,2)
const links=b[2].items.flatMap(t=>parseInline(t)).filter(t=>t.kind==='link')
assert.equal(links.length,2)
assert.equal(links[0].label,'Open CBT practice')
assert.equal(links[0].href,'https://tobixfuoye.com.ng/exam-practice/99734062-015f-5fdf-a18c-8cc0c287c043')
assert.equal(b[3].kind,'heading')
assert.equal(parseInline(b[4].text)[0].label,'Read SEN 201 guide')
assert.equal(parseInline('[bad](javascript:alert(1))').some(t=>t.kind==='link'),false)
assert.equal(parseInline('[bad](data:text/html,no)').some(t=>t.kind==='link'),false)
assert.equal(parseInline('[bad](//evil.test)').some(t=>t.kind==='link'),false)
assert.equal(parseInline('[bad](https://tobixfuoye.com.ng@evil.test/path)').some(t=>t.kind==='link'),false)
assert.equal(parseInline('<img src=x onerror=alert(1)>')[0].kind,'text')
assert.equal(parseInline('https://tobixfuoye.com.ng/exam-practice/99',true)[0].text,'Link loading…')
assert.equal(parseInline('https://tobixfuoye.com.ng/study-resources/guides/x.')[0].label,'Open study guide')
assert.equal(parseInline('https://tobixfuoye.com.ng/study-resources/guides/x.')[1].text,'.')
assert.equal(parseInline('https://example.org/a')[0].external,true)
assert.equal(parseInline('\x60https://example.org\x60')[0].kind,'code')
assert.deepEqual(parseMessage('1. First\n2. Second')[0].items,['First','Second'])
assert.equal(parseMessage('\x60\x60\x60js\nlet x = 2')[0].kind,'code')
assert.equal(parseMessage('\x60\x60\x60js\nlet x = 2')[0].text,'let x = 2')
assert.equal(parseInline('abc **unfinished')[0].text,'abc **unfinished')
console.log('22 parser and safety assertions passed')
