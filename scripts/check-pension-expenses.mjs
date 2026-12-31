import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { test } from "node:test";

const base = new URL("../public/pension/expenses/", import.meta.url);
const src = f => readFileSync(new URL(f, base), "utf8");
function setup() {
  const nodes = {};
  let csv;
  const ctx = {
    document: {
      getElementById(id) { return nodes[id] ??= { showModal() {} }; },
      querySelector: () => ({focus(){}}), querySelectorAll: () => [],
      createElement: () => ({click(){}, remove(){}}), body:{append(){}}
    },
    location:{pathname:"/pension/expenses",protocol:"https:"},
    history:{replaceState(){},pushState(){}}, window:{scrollTo(){}}, setTimeout(){},
    Blob, URL:{createObjectURL(b){csv=b;return "blob:test";}}
  };
  const run = js => runInNewContext(js, ctx);
  run(src("data.js")+"\n"+src("app.js"));
  const click = action => nodes.app.onclick({target:{ closest:()=>({dataset:{do:action}}) }});
  const html = () => nodes.app.innerHTML;
  return {run,click,html,exportFile:async()=>{click("csv");return await csv.text();}};
}
test("Every selectable track has comparable rows and source-backed exports",async()=>{
 const {run,click,html,exportFile}=setup();
 const seen=new Set();
 for (const year of [2024,2025]){
  const companies=new Set();
  const eligible=run("data.cost").filter(r=>r.y===year && !r.excluded);
  for(const r of eligible){
    assert.ok(r.p>0 && r.p<1 && Number.isInteger(r.id));
    assert.equal(new URL(r.url).protocol,"https:");
    const key=[r.f,r.y,r.t,r.basis].join("/");
    assert.ok(!seen.has(key),key);
    seen.add(key);
    companies.add(r.f);
  }
  assert.equal(companies.size,9);
  for(const t of new Set(eligible.map(r=>r.t))){
    click("reset"); click("year:"+year);
    assert.ok(html().includes('data-do="track:'+t+'"'));
    click("track:"+t);
    assert.equal((html().match(/scope="row"/g)||[]).length,9);
    for(const b of ["financial","direct","product"]){
      const rows=eligible.filter(r=>r.basis===b && r.t===t);
      assert.equal(html().includes('data-do="basis:'+b+'"'),rows.length>=2);
      if(rows.length<2)continue;
      click("basis:"+b);
      assert.equal(run("s.picks.length"),rows.length);
      click("go:2");click("skip");
      const csv=await exportFile();
      assert.equal(csv.trim().split("\n").length,rows.length+1);
      for(const r of rows){
        assert.ok(csv.includes('"'+r.id+'","'+r.p+'"'));
        assert.ok(csv.includes(r.url));
        assert.ok(html().includes("מס׳ "+r.id));
      }
      click("tab:1"); assert.equal((html().match(/class="bar fee"/g)||[]).length,rows.length);
      click("tab:2"); assert.doesNotMatch(html(),/undefined|NaN/);
      const matrix=await exportFile();
      for(const line of matrix.trim().split("\n").slice(1)){
        const cols=line.trim().slice(1,-1).split('","');
        assert.ok(eligible.some(r=>r.id===+cols[3]&&r.basis===b&&r.p===+cols[4]&&r.url===cols[7]&&rows.some(v=>v.f===r.f)));
      }
      click("go:1");
    }
  }
 }
});
test("Search selects a source with the requested company, not a substitute",()=>{
 const {run,click,html}=setup();
 for(const r of run("data.cost").filter(r=>!r.excluded)){
   click("reset"); click("year:"+r.y);
   run('s.query="'+r.id+'"');
   assert.ok(run("trackGrid(s.query)").includes('data-do="track:'+r.t+'"'));
   click("track:"+r.t);
   assert.ok(run("s.picks").includes(r.f),String(r.id));
 }
 click("reset");click("year:2024");click("track:0");click("basis:financial");
 assert.equal(run("s.picks.includes(5)"),false);
 assert.match(html(),/סוף השנה הקודמת/);
 click("reset");click("track:1");click("basis:product");
 assert.equal(run("s.picks.includes(7)"),false);
 assert.equal(run("s.picks.includes(6)"),false);
 assert.match(run("targets()"),/2055/);
 assert.doesNotMatch(run("trackGrid('15685')"),/data-do="track:/);
});
test("The S&P 500 annual expense gap on 100,000 is 31 shekels in Annex 1",async()=>{
 const {click,run,html,exportFile}=setup();
 click("track:4");click("basis:direct");click("go:2");click("sum:100000");run("go(3)");
 assert.match(html(),/31 ₪/);
 assert.match(await exportFile(),/"13415","0.009","100000","9.00"/);
 click("reset");assert.equal(run("s.amount"),"");
});

test("Rounding is identical on screen and in CSV; invalid pasted separators are rejected",async()=>{
  const {click,run,html,exportFile}=setup();
  click("track:2");
  click("basis:financial");
  click("go:2");
  run('$("amount").setSelectionRange=()=>{}');
  const enter=value=>run('$("amount").value='+JSON.stringify(value)+';readAmount()');
  for (const input of ["45,50","1,234,56","4.50","-500","1000000000"]) {
    assert.equal(enter(input),false);
    assert.equal(run("s.amount"),"");
  }
  assert.equal(enter("45,500 ₪"),true);
  click("result");
  assert.match(html(),/85\.09 ₪/);
  assert.match(await exportFile(),/"9827","0.187","45500","85.09"/);
});
