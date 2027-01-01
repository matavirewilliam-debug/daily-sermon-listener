{
const DAN=["61-0730M","61-0730E","61-0806"],AGES=["60-1204M","60-1204E","60-1205","60-1206","60-1207","60-1208","60-1209","60-1210","60-1211E"],SEALS=["63-0317M","63-0317E","63-0318","63-0319","63-0320","63-0321","63-0322","63-0323","63-0324M","63-0324E"];
const REV=["60-1231","61-0101","61-0108","61-0611","61-0618"],HEB=["57-0821","57-0825M","57-0825E","57-0828","57-0901M","57-0901E","57-0908M","57-0908E","57-0915M","57-0915E","57-0922E","57-0925","57-1002","57-1006"];
const SETS={"The Seven Church Ages":AGES,"Revelation, Chapters Four and Five":REV,"Daniel's Seventy Weeks":DAN,"The Seven Seals":SEALS,"The Book of Hebrews":HEB};
// day 1 of every plan is the start date each person chooses
const start=()=>get("_plan").start||day(),dateOf=(n,f=start())=>{const[y,m,d]=f.split("-");return new Date(y,m-1,+d+n-1,12)};
const dayNo=()=>{const[y,m,d]=start().split("-"),t=new Date();return Math.round((Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())-Date.UTC(y,m-1,d))/864e5)+1};
const short=n=>dateOf(n).toLocaleDateString(undefined,{weekday:"short",day:"numeric",month:"short",year:"numeric"});
const PLANS={_nt:{name:"New Testament in 1 month",r:[]},_bible:{name:"Whole Bible in 6 months",r:[]}};let rp="";
const MINE="Added by me",RE=/^\s*(\d\d-\d{4}[A-Za-z]?)[\s|,:;.\u2013-]+(.+?)\s*$/;
const parse=(txt,g)=>txt.split("\n").map(l=>l.match(RE)).filter(Boolean).map(m=>({id:m[1].toUpperCase(),t:m[2].slice(0,200),g}));
let BASE=[];const opened=new Set();
const $=i=>document.getElementById(i),esc=s=>String(s??"").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const day=(d=new Date())=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const ago=n=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()-n);return d};
const nice=id=>{const m=id.match(/^(\d\d)-(\d\d)(\d\d)(\w?)/),d=new Date(1900+ +m[1],m[2]-1,+m[3]);
 if(d.getMonth()!=m[2]-1)return id;
 return d.toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"})+({M:", morning",E:", evening",A:", afternoon",B:", breakfast"}[m[4]]||"")};
const fmt=s=>{const[y,m,d]=s.split("-");return new Date(y,m-1,d).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"})};
let my=new Map(),ready=false,col=null,cur=null,timer=null,dirty=new Set();
let pl=false,LAST=0;const FLD=["gist","pts","scr","learn","notes"],draft={},wrote=d=>FLD.some(k=>k!="notes"&&d[k]?.trim());
const chain={},busy={};
const get=id=>my.get(id)||{};
const all=()=>[...BASE,...[...my].filter(([id,d])=>d.title&&!BASE.some(b=>b.id===id)).map(([id,d])=>({id,t:d.title,g:MINE})).sort((a,b)=>a.id<b.id?-1:1)];
const say=t=>{$("msg").textContent=t;$("msg").hidden=!t};
const why=e=>e?.code==="quota_exceeded"?"This device has no space left, so that was not saved.":"That did not save. Please try again.";

function save(id,patch){
 if(!ready)return Promise.resolve(false);
 const old=get(id),had=my.has(id);my.set(id,{...old,...patch});busy[id]=(busy[id]||0)+1;draw();
 const p=(chain[id]||Promise.resolve()).then(async()=>{
  const ref=col.doc(id);
  try{had?await ref.update(patch):await ref.set(patch);say("");return true}
  catch(e){const back={...get(id)};for(const k in patch){if(k in old)back[k]=old[k];else delete back[k]}
   if(!had&&!Object.keys(back).length)my.delete(id);else my.set(id,back);say(why(e));return false}
  finally{busy[id]--;draw()}});
 chain[id]=p;return p}
const tick=id=>save(id,{done:get(id).done?"":day()});
function nextUp(L){const x=get("_plan").next,i=Math.max(0,L.findIndex(s=>s.id===x)),un=s=>!get(s.id).done;
 if(plan().k=="pdf")return L.find(s=>s.id===x&&un(s))||L.find(un);
 return[...L.slice(i),...L.slice(0,i)].find(un)}
const hm=m=>m<60?m+" min":Math.floor(m/60)+" h"+(m%60?" "+m%60+" min":"");
// minutes heard per day: saved places, plus the rest of a sermon on the day it was ticked
function heard(L){const H={};for(const s of L){const d=get(s.id);for(const k in d.log||{})if(d.log[k]>0)H[k]=(H[k]||0)+d.log[k];if(d.done)H[d.done]=(H[d.done]||0)+Math.max(0,(s.m||0)-(d.at||0))}return H}
const plan=()=>{const x=get("_plan");return{k:["pdf","day","week","min"].includes(x.k)?x.k:"pdf",n:x.n>0?x.n:1,from:x.from||""}};
function finish(P,L){const left=L.filter(s=>!get(s.id).done);if(P.k=="pdf"){const n=left.filter(s=>s.d).length;return n?{left:n,d:dateOf(LAST,P.start||start())}:null};const q=P.k=="min"?left.reduce((a,s)=>a+Math.max(0,(s.m||0)-(get(s.id).at||0)),0)/P.n:left.length/(P.k=="day"?P.n:P.n/7);return left.length?{left:left.length,d:ago(-Math.max(0,Math.ceil(q)-1))}:null}
function week(L,H){const P=plan(),dow=(new Date().getDay()+6)%7;
 if(P.k=="pdf"){const n=dayNo(),a=n-dow,w=L.filter(s=>s.d>=a&&s.d<a+7),since=day(ago(dow));return{P,goal:w.length,got:L.filter(s=>get(s.id).done>=since&&get(s.id).done<=day()).length,due:0,more:6-dow,late:L.filter(s=>s.d<n&&!get(s.id).done).length}}
 let i=dow;if(P.from&&P.from>day(ago(dow))&&P.from<=day())while(day(ago(i))<P.from)i--;
 const days=i+7-dow,rate=P.k=="week"?P.n/7:P.n,goal=Math.max(1,Math.ceil(rate*days-1e-9)),due=Math.min(goal,Math.floor(rate*i+1e-9));let got=0;
 for(let j=0;j<=i;j++){const k=day(ago(j));got+=P.k=="min"?H[k]||0:L.filter(s=>get(s.id).done===k).length}
 return{P,goal,due:P.from?due:0,got,more:6-dow,short:days<7}}
const meta=s=>[s.d?"Day "+s.d:"",s.p,s.m?s.m+" min":""].filter(Boolean).join(" · ");

function reel(x,r,a){return `<circle cx="${x}" cy="102" r="84" fill="#5d1834"/><circle cx="${x}" cy="102" r="${r}" fill="#a8683e"/><circle cx="${x}" cy="102" r="${Math.max(30,r-7)}" fill="none" stroke="#c98a5a" stroke-width="1.5"/>`+
 [0,120,240].map(k=>`<path transform="rotate(${k+a} ${x} 102)" d="M${x-9} 76L${x-13} 20A84 84 0 0 1 ${x+13} 20L${x+9} 76Z" fill="#f3d9e0"/>`).join("")+
 `<circle cx="${x}" cy="102" r="82" fill="none" stroke="#f3d9e0" stroke-width="5"/><circle cx="${x}" cy="102" r="27" fill="#f3d9e0"/><circle cx="${x}" cy="102" r="10" fill="#3b081d"/>`}
function draw(){
 const L=all();if(!L.length)return;const D=L.filter(s=>get(s.id).done),n=nextUp(L),td=day(),today=D.filter(s=>get(s.id).done===td).length,p=D.length/L.length;
 const at=n&&get(n.id).at||0;$("bar").hidden=!(at&&n.m);if(at&&n.m)$("bar").firstChild.style.width=Math.min(100,at/n.m*100)+"%";
 $("tl").textContent=at?`Carry on from ${hm(at)}`:!n?"":!n.d?"Next up":n.d==dayNo()?(x=>x.length>1?`Today's sermons, ${x.filter(s=>get(s.id).done).length+1} of ${x.length}`:"Today's sermon")(L.filter(s=>s.d==n.d)):n.d>dayNo()?(dayNo()<1?"Your plan has not started yet. ":today?"Today's listening is done. ":"You are ahead. ")+"Next, for "+short(n.d):"Next to hear, planned for "+short(n.d);
 $("tt").textContent=n?n.t:"You have heard them all";$("ts").textContent=n?[nice(n.id),meta(n)].filter(Boolean).join(" · "):"Add more sermons below to keep going.";
 $("tick").hidden=$("topen").hidden=!n;$("tick").disabled=!ready;$("tick").dataset.id=$("topen").dataset.id=n?.id||"";
 const r=q=>Math.sqrt(900+q*(76*76-900)),a=r(1-p),b=r(p);
 $("reels").innerHTML=reel(118,a,p*300)+reel(362,b,p*300+40);
 $("tape").setAttribute("d",`M${118-a} 102Q${118-a} 200 200 200H280Q${362+b} 200 ${362+b} 102`);
 const H=heard(L),set=new Set([...D.map(s=>get(s.id).done),...Object.keys(H).filter(k=>H[k]>0)]);let k=0,i=set.has(td)?0:1;while(set.has(day(ago(i)))){k++;i++}
 $("f1").textContent=ready?D.length:"–";$("f1l").textContent=`of ${L.length} listened`;$("f2").textContent=ready?k:"–";$("f3").textContent=ready?L.filter(s=>wrote(get(s.id))).length:"–";
 $("days").innerHTML=[...Array(14)].map((_,j)=>{const d=ago(13-j),on=set.has(day(d));return `<div class="${on?"on":""}${j==13?" now":""}" title="${on?"Listened":"Nothing saved"}"><i></i>${d.toLocaleDateString(undefined,{weekday:"short"})}<br>${d.getDate()}</div>`}).join("");
 drawB();
 const G=[...new Set(L.map(s=>s.g))];
 $("bars").innerHTML=G.map(g=>{const x=L.filter(s=>s.g===g),c=x.filter(s=>get(s.id).done).length;return `<div><p><span>${esc(g)}</span><b>${c} of ${x.length}</b></p><u><i style="width:${c/x.length*100}%"></i></u></div>`}).join("");
 const q=$("q").value.trim().toLowerCase(),f=$("f").value;
 const V=L.filter(s=>{const d=get(s.id);return(f=="all"||(f=="todo"&&!d.done)||(f=="done"&&d.done)||(f=="sum"&&wrote(d)))&&(!q||(s.id+" "+s.t+" "+nice(s.id)+" "+(s.p||"")+" "+FLD.map(k=>d[k]||"").join(" ")).toLowerCase().includes(q))});
 const act=document.activeElement?.dataset?.k,hunt=q||f!="all";let room=200;
 const item=s=>{const d=get(s.id);return `<div class="s ${d.done?"done":""}"><button class="ck" data-k="c${s.id}" data-tick="${s.id}" role="checkbox" aria-checked="${!!d.done}" aria-label="Listened: ${esc(s.t)}" ${ready?"":"disabled"}><i>${d.done?"✓":""}</i></button><button class="op" data-k="o${s.id}" data-open="${s.id}">${esc(s.t)}<small>${esc(s.id)} · ${d.done?"Listened "+esc(fmt(d.done)):esc([nice(s.id),meta(s)].filter(Boolean).join(" · "))+(d.at?" · Stopped at "+hm(d.at):"")}${wrote(d)?" · Summary":""}${d.notes?" · Notes":""}</small></button></div>`};
 $("list").innerHTML=G.map(g=>{const x=V.filter(s=>s.g===g);if(!x.length)return"";const o=q?room>0:opened.has(g),y=o?x.slice(0,q?room:x.length):[];if(q)room-=y.length;
  return `<button class="grp" data-k="g${esc(g)}" data-g="${esc(g)}" aria-expanded="${o}"><span>${esc(g)}</span><span>${hunt?x.length+" found":x.filter(s=>get(s.id).done).length+" of "+x.length} ${o?"−":"+"}</span></button>`+y.map(item).join("")+(o&&y.length<x.length?`<p class="hint">Type more to narrow this down.</p>`:"")}).join("")||`<p style="padding:24px 0">No sermons match. Clear the search or choose All sermons.</p>`;
 const W=week(L,H),unit=W.P.k=="min"?"minutes":"sermons",F=finish(W.P,L),go=Math.max(0,W.goal-W.got),num=x=>x+" "+(x==1?unit.slice(0,-1):unit);
 $("pi").style.width=(ready&&W.goal?Math.min(100,W.got/W.goal*100):0)+"%";$("pu").setAttribute("aria-label",`${W.got} of ${W.goal} ${unit}`);
 $("pg").textContent=ready?`${W.got} of ${num(W.goal)}. `+(!go?"Week's goal reached.":!W.P.from?"":W.got>=W.due?"You are on track.":`${num(go)} to go, with ${W.more?W.more+1+" days":"today"} left.`):"";
 $("pedit").textContent="Change my plans";const pdf=W.P.k=="pdf";
 if(pdf)$("pg").textContent=ready&&dayNo()<1?`Your plan starts on ${short(1)}.`:ready?(W.goal?`${W.got} of ${num(W.goal)}. `:"")+(W.late?`${num(W.late)} from earlier days still to hear.`:go?"You are on track.":"Well done, this week is complete."):"";
 $("ps").textContent=F&&pdf?(W.late?"Catch up when you can; the app keeps them in order for you. ":"")+`Your sermon plan runs to ${short(LAST)}. ${F.left} still to hear.`:F?`${W.got<W.due&&go?"Missed days are fine: every Monday starts fresh. ":W.short?"Your first week is shorter because you started part way through it. ":""}At ${W.P.n} ${W.P.k=="min"?"minutes a day":(W.P.n==1?"sermon":"sermons")+" a "+W.P.k}, you would finish the ${F.left} still to hear around ${F.d.toLocaleDateString(undefined,{month:"long",year:"numeric"})}.`:"You have heard every sermon in your list.";
 if(act)[...document.querySelectorAll("[data-k]")].find(e=>e.dataset.k===act)?.focus({preventScroll:true});
 if(cur)head();note();
}
function drawB(){const act=document.activeElement?.dataset?.b,n=dayNo();
 const shown=Object.entries(PLANS).filter(([id])=>get("_plan").show?.[id]!==false);$("rd").closest("section").hidden=!shown.length;
 $("rd").innerHTML=shown.map(([id,B])=>{const N=B.r.length,T=get(id).ticks||{},c=B.r.filter((_,i)=>T[i+1]).length,first=B.r.findIndex((_,i)=>!T[i+1])+1;if(!N)return"";
  const k=n>=1&&n<=N?n:first||N,miss=first&&first<k?first:0,late=B.r.filter((_,i)=>i+1<k&&!T[i+1]).length,b=(d,t,c="")=>`<button class="${c}" data-b="${id}${t[0]}${d}" data-p="${id}" data-d="${d}" ${ready?"":"disabled"}>${t}</button>`;
  return `<div><p class="hint">${esc(B.name)} · Day ${k} of ${N}</p><p class="big">${esc(B.r[k-1])}</p><div class="row">${b(k,T[k]?"Undo tick":"Tick as read",T[k]?"":"go")}<a class="btn" target="_blank" rel="noopener" href="https://www.biblegateway.com/passage/?search=${encodeURIComponent(B.r[k-1].replace(/–/g,"-"))}&version=KJV">Read it (KJV)</a></div>`+
  (miss?`<div class="miss"><p>${late} earlier ${late==1?"day":"days"} not ticked. First: Day ${miss}, ${esc(B.r[miss-1])}</p>${b(miss,"Mark Day "+miss+" as read")}</div>`:"")+
  `<u role="img" aria-label="${c} of ${N} days read"><i style="width:${c/N*100}%"></i></u><div class="row" style="justify-content:space-between"><span>${c==N?"Finished, all "+N+" days read":c+" of "+N+" days read"}</span><button data-b="${id}all" data-all="${id}">See all days</button></div></div>`}).join("");
 if(rp){const B=PLANS[rp],T=get(rp).ticks||{};$("rt").textContent=B.name;$("rs").textContent=`${B.r.filter((_,i)=>T[i+1]).length} of ${B.r.length} days read`;
  $("rl").innerHTML=B.r.map((x,i)=>`<div class="s ${T[i+1]?"done":""}"><button class="op" role="checkbox" aria-checked="${!!T[i+1]}" data-b="l${i+1}" data-p="${rp}" data-d="${i+1}" style="display:flex;gap:14px;align-items:center" ${ready?"":"disabled"}><span class="ck" style="flex:none"><i>${T[i+1]?"✓":""}</i></span><span>${esc(x)}<small>Day ${i+1} · ${short(i+1)}${i+1==n?" · Today":""}</small></span></button></div>`).join("")}
 if(act)[...document.querySelectorAll("[data-b]")].find(e=>e.dataset.b===act)?.focus({preventScroll:true})}
const bclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.all){rp=b.dataset.all;drawB();$("rdl").showModal();const n=dayNo();$("rl").children[Math.min(n,PLANS[rp].r.length)-1]?.scrollIntoView({block:"center"});return}
 const{p,d}=b.dataset,T=get(p).ticks||{};save(p,{ticks:{...T,[d]:T[d]?"":day()}})};
function head(){const s=all().find(x=>x.id===cur);if(!s)return;const d=get(cur);
 $("dt").textContent=s.t;$("dd").textContent=[s.id,nice(s.id),meta(s)].filter(Boolean).join(" · ");
 $("lk").hidden=s.g===MINE;if(s.g!==MINE){$("la").hidden=!!s.x;$("la").href="https://branham.org/en/messagestream/ENG="+s.id;$("lp").href="https://s3.amazonaws.com/download.branham.org/pdf/ENG/"+encodeURIComponent(s.f||s.id+" "+s.t+" VGR.pdf")}
 $("dplace").hidden=!!d.done;$("psv").disabled=!ready;if(!pl){$("ph").value=d.at?Math.floor(d.at/60):"";$("pm").value=d.at?d.at%60:""}
 $("dtick").textContent=d.done?"Undo tick":"Tick as listened";$("dtick").disabled=$("dnext").disabled=$("ddel").disabled=!ready;for(const k of FLD)$(k).disabled=!ready;
 $("dnext").hidden=!!d.done;$("ddel").hidden=s.g!==MINE;$("dwhen").hidden=!d.done;if(document.activeElement!==$("when"))$("when").value=d.done||"";
 for(const k of FLD)if(!dirty.has(k)&&document.activeElement!==$(k))$(k).value=d[k]||"";
 const m=d.sum,ul=(h,a)=>a?.length?`<h4>${h}</h4><ul>${a.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"";
 $("old").hidden=!m;$("sum").innerHTML=m?`<p>${esc(m.overview)}</p>${ul("Main points",m.points)}${ul("Scriptures mentioned",m.scriptures)}${m.quotes?.length?"<h4>In his words</h4>"+m.quotes.map(x=>`<blockquote>“${esc(x)}”</blockquote>`).join(""):""}${ul("To think about",m.questions)}<p class="hint">Written by Claude from ${m.from==="notes"?"your notes, not the sermon itself":"the sermon text you gave"}. Check it against the sermon.</p>`:"";}
function open(id){cur=id;pl=false;$("pst").textContent="Saving your place also counts as listening today.";dirty=new Set();$("nst").textContent="Saves as you type.";document.activeElement?.blur();head();
 if(draft[id]){for(const k in draft[id]){$(k).value=draft[id][k];dirty.add(k)}$("nst").textContent="These words have not saved yet. Type to try again."}
 $("dlg").showModal();$("dlg").scrollTop=0}
async function flush(){clearTimeout(timer);if(!dirty.size||!cur||!ready)return;const id=cur,v={};for(const k of dirty)v[k]=$(k).value;dirty=new Set();$("nst").textContent="Saving…";
 const ok=await save(id,v);if(ok)delete draft[id];else draft[id]={...v,...draft[id]};
 if(cur===id){if(!ok)for(const k in v)if(!dirty.has(k)){dirty.add(k);$(k).value=v[k]}$("nst").textContent=ok?(dirty.size?"Saving…":"Saved."):"Not saved. Your words are still here; type to try again."}}
for(const k of FLD){$(k).oninput=()=>{dirty.add(k);clearTimeout(timer);timer=setTimeout(flush,900)};$(k).onblur=flush}
$("copy").onclick=async()=>{const t=$("dt").textContent+"\n"+$("dd").textContent+"\n"+FLD.filter(k=>$(k).value.trim()).map(k=>"\n"+document.querySelector(`label[for=${k}]`).textContent+"\n"+$(k).value.trim()+"\n").join("");
 try{await navigator.clipboard.writeText(t);$("nst").textContent="Copied."}catch(e){$("nst").textContent="Copying is not allowed here."}};
$("ph").oninput=$("pm").oninput=()=>{pl=true};
$("psv").onclick=async()=>{const id=cur,x=all().find(z=>z.id===id),d=get(id),h=+$("ph").value||0,m=+$("pm").value||0,v=Math.round(h*60+m),say2=t=>{if(cur===id)$("pst").textContent=t};
 if(h<0||m<0||v>900){say2("Enter the hours and minutes shown on the player.");return}
 if(x.m&&v>=x.m){say2(`This sermon is ${hm(x.m)} long. If you reached the end, tap Tick as listened.`);return}
 const old=d.at||0,k=day();if(v===old){pl=false;say2("That place is already saved.");return}
 const ok=await save(id,{at:v,log:{...d.log,[k]:Math.max(0,(d.log?.[k]||0)+v-old)}});
 if(!ok){say2("Not saved. Try again.");return}if(cur===id)pl=false;say2(v?`Saved. You will carry on from ${hm(v)}.`:"Place cleared.");if(v&&get("_plan").next!==id)save("_plan",{next:id})};
const form=()=>({k:$("pk").value,n:$("pk").value=="pdf"?1:Math.round(+$("pn").value),start:$("pf").value||day()}),okn=f=>f.k=="pdf"||f.n>=1&&f.n<=({day:20,week:100,min:600})[f.k];
const peek=()=>{const f=form();$("pnw").hidden=f.k=="pdf";const F=okn(f)&&finish(f,all());$("pv").textContent=F?`You would finish around ${F.d.toLocaleDateString(undefined,{month:"long",year:"numeric"})}.`:""};
$("pn").oninput=$("pk").onchange=$("pf").onchange=peek;
$("pedit").onclick=()=>{const P=plan(),isNew=!get("_plan").start;$("pn").value=P.n;$("pk").value=P.k;$("pf").value=start();for(const k in PLANS)$("s"+k).checked=get("_plan").show?.[k]!==false;$("hello").hidden=$("old2").hidden=!isNew;$("iosn").hidden=!(isNew&&ios&&!standalone);$("pe").textContent="";$("pgo").disabled=!ready;peek();$("pdl").showModal()};$("px").onclick=()=>$("pdl").close();
$("pgo").onclick=async()=>{const f=form();if(!okn(f)){$("pe").textContent="Choose up to 20 sermons a day, 100 a week or 600 minutes a day.";return}const P=get("_plan"),same=P.k===f.k&&P.n===f.n&&P.from;if(await save("_plan",{...f,from:same?P.from:day(),show:{_nt:$("s_nt").checked,_bible:$("s_bible").checked}}))$("pdl").close();else $("pe").textContent="Not saved. Try again."};
// backup
const DATE=/^\d{4}-\d\d-\d\d$/,KEY=/^(\d\d-\d{4}[A-Z]?|_plan|_nt|_bible)$/;
const give=async(filename,data)=>{try{await local.save({filename,data});$("bst").textContent=filename+" is ready. Keep it somewhere safe, such as your email or Google Drive.";return true}
 catch(e){$("bst").textContent="The file was not saved. Tap the button to try again.";return false}};
$("bsave").onclick=async()=>{if(ready&&await give("sermon-backup-"+day()+".json",JSON.stringify({app:"daily-sermon-listener",saved:day(),items:Object.fromEntries(my)},null,1)))save("_plan",{backup:day()})};
$("have").onclick=()=>$("bfile").click();
$("bread").onclick=()=>{const x=all().filter(s=>FLD.some(k=>get(s.id)[k]?.trim()));if(!x.length){$("bst").textContent="You have not written any summaries yet.";return}
 give("my-sermon-summaries-"+day()+".txt",x.map(s=>{const d=get(s.id);return s.t+"\n"+[s.id,nice(s.id),d.done?"Listened "+fmt(d.done):""].filter(Boolean).join(" · ")+"\n"+FLD.filter(k=>d[k]?.trim()).map(k=>"\n"+document.querySelector(`label[for=${k}]`).textContent+"\n"+d[k].trim()+"\n").join("")}).join("\n----------------------------------------\n\n"))};
function clean(id,d){const o={},str=(k,n)=>{if(typeof d[k]=="string"&&d[k].trim())o[k]=d[k].slice(0,n)};if(!d||typeof d!="object")return o;
 if(id=="_plan"){if(KEY.test(d.next))o.next=d.next;if(DATE.test(d.start))o.start=d.start;if(d.show)o.show={_nt:d.show._nt!==false,_bible:d.show._bible!==false};if(["pdf","day","week","min"].includes(d.k)&&d.n>=1&&d.n<=600){o.k=d.k;o.n=Math.round(d.n);if(DATE.test(d.from))o.from=d.from}return o}
 if(PLANS[id]){const l=Object.entries(d.ticks||{}).filter(([k,v])=>+k>=1&&+k<=PLANS[id].r.length&&DATE.test(v));if(l.length)o.ticks=Object.fromEntries(l);return o}
 for(const k of FLD)str(k,40000);str("title",200);if(DATE.test(d.done))o.done=d.done;if(d.at>0&&d.at<=900)o.at=Math.round(d.at);
 if(d.log&&typeof d.log=="object"){const l=Object.entries(d.log).filter(([k,v])=>DATE.test(k)&&v>=0&&v<=900);if(l.length)o.log=Object.fromEntries(l)}
 const m=d.sum;if(m&&typeof m.overview=="string"){const a=v=>Array.isArray(v)?v.filter(z=>typeof z=="string"):[];o.sum={overview:m.overview,points:a(m.points),scriptures:a(m.scriptures),quotes:a(m.quotes),questions:a(m.questions),from:m.from=="notes"?"notes":"text"}}return o}
$("bput").onclick=()=>$("bfile").click();
$("bfile").onchange=async e=>{const f=e.target.files[0];e.target.value="";if(!f||!ready)return;let J;try{J=JSON.parse(await f.text());if(J.app!=="daily-sermon-listener"||!J.items)throw 0}catch(x){$("bst").textContent="That is not a backup from this app. Choose a file named sermon-backup.";return}
 // the first version of this app had one fixed start date; its backups do not name it
 J.items._plan={start:"2027-01-01",...J.items._plan};const fresh=![...my].some(([id,d])=>d.done||d.at||PLANS[id]&&Object.values(d.ticks||{}).some(Boolean));
 const todo=[];for(const[id,d]of Object.entries(J.items)){if(!KEY.test(id))continue;const have=id=="_plan"&&fresh?{}:get(id),c=clean(id,d),n={};
  if(c.log&&have.at)delete c.log,delete c.at;if(c.ticks){const t={...c.ticks};for(const k in have.ticks||{})if(have.ticks[k])t[k]=have.ticks[k];if(Object.keys(t).some(k=>!have.ticks?.[k]))n.ticks=t;delete c.ticks}
  for(const k in c)if(have[k]==null||have[k]==="")n[k]=c[k];if(Object.keys(n).length)todo.push([id,n])}
 if(!todo.length){$("bst").textContent="Everything in that backup is already here.";return}
 $("bput").disabled=true;let n=0;for(const[id,x]of todo){$("bst").textContent=`Putting back ${n+1} of ${todo.length}…`;if(!await save(id,x))break;n++;}
 $("bput").disabled=false;if($("pdl").open&&n)$("pdl").close();$("bst").textContent=n==todo.length?`Put back ${n} saved ${n==1?"item":"items"}. Anything you already had here was kept as it is.`:`${n} of ${todo.length} put back. Wait a minute, then choose the same file again to finish.`};
$("rd").onclick=$("rl").onclick=bclick;$("rx").onclick=()=>$("rdl").close();$("rdl").onclose=()=>{rp=""};
$("odel").onclick=()=>save(cur,{sum:null});
$("dx").onclick=()=>$("dlg").close();$("dlg").onclose=()=>{flush();cur=null};
$("dtick").onclick=()=>tick(cur);$("when").onchange=e=>{if(e.target.value&&e.target.value<=day())save(cur,{done:e.target.value});else head()};
$("dnext").onclick=()=>{save("_plan",{next:cur});$("dlg").close()};
let sure=0;$("ddel").onclick=async()=>{if(Date.now()-sure>4000){sure=Date.now();$("ddel").textContent="Tap again to remove it and your summary";setTimeout(()=>$("ddel").textContent="Remove from list",4000);return}
 const id=cur;dirty=new Set();$("dlg").close();try{await chain[id];await col.doc(id).delete();my.delete(id);draw()}catch(e){say("That was not removed. Try again.")}};
let last="",lock=0;$("tick").onclick=e=>{if(Date.now()-lock<1200)return;lock=Date.now();last=e.target.dataset.id;tick(last);$("undo").hidden=false};
$("undo").onclick=()=>{$("undo").hidden=true;if(get(last).done)tick(last)};$("topen").onclick=e=>open(e.target.dataset.id);
$("list").onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.g){const g=b.dataset.g;opened.has(g)?opened.delete(g):opened.add(g);draw();return}b.dataset.tick?tick(b.dataset.tick):open(b.dataset.open)};
$("q").oninput=$("f").onchange=draw;
$("add").onclick=()=>{$("ast").textContent="";$("asave").disabled=!ready;$("adl").showModal()};$("ax").onclick=()=>$("adl").close();
$("asave").onclick=async()=>{const lines=$("bulk").value.split("\n").filter(l=>l.trim()),P=parse($("bulk").value,MINE),have=new Set(all().map(s=>s.id)),N=P.filter(s=>!have.has(s.id)&&have.add(s.id));
 if(!P.length){$("ast").textContent="Start each line with a code such as 58-0720, then the title.";return}
 $("asave").disabled=true;let ok=0;const left=[];
 for(const s of N){$("ast").textContent=`Adding ${ok+1} of ${N.length}…`;if(await save(s.id,{title:s.t}))ok++;else{left.push(...N.slice(N.indexOf(s)));break}}
 const bad=lines.filter(l=>!RE.test(l));$("bulk").value=[...left.map(s=>s.id+" "+s.t),...bad].join("\n");
 $("ast").textContent=`${ok} added, ${P.length-N.length} already in your list.`+(left.length?" The rest did not save; try again in a minute.":"")+(bad.length?` ${bad.length} lines had no date code.`:"");$("asave").disabled=false};

(async()=>{
 try{const[r,b]=await Promise.all([fetch("sermons.json"),fetch("bible.json")]);if(!r.ok||!b.ok)throw 0;const J=await r.json(),K=await b.json(),y=s=>s.d?"Sermons of 19"+s.id.slice(0,2):"Not in the sermon plan";
  PLANS._nt.r=K.nt;PLANS._bible.r=K.bible;LAST=Math.max(...J.map(s=>s.d||0));
  const inSet=new Set(Object.values(SETS).flat());
  BASE=[...Object.entries(SETS).flatMap(([g,a])=>a.map(i=>({...J.find(s=>s.id===i),g}))),...J.filter(s=>!inSet.has(s.id)).map(s=>({...s,g:y(s)}))]}
 catch(e){say("The sermon list did not load. Reload the page to try again.");return}
 draw();
 col=local.items;
 col.onSnapshot(q=>{const n=new Map(q.docs.map(d=>[d.id,d.data()]));for(const id in busy)if(busy[id])my.has(id)?n.set(id,my.get(id)):n.delete(id);my=n;
  if(!q.metadata.fromCache&&!ready){ready=true;$("pgo").disabled=false;say("");if(!get("_plan").start)$("pedit").onclick();navigator.storage?.persist?.().catch(()=>{});if(dirty.size)flush()}draw()},
  ()=>{ready=false;say("This browser is not letting the app save. If you are in private browsing, open the app in a normal window.");draw()});
})();
let seen=day();setInterval(()=>{if(day()!==seen){seen=day();draw()}},60000);

// sharing: a plain message the person can edit; it never holds summaries or notes
function message(){const L=all(),td=day(),n=dayNo(),D=L.filter(s=>get(s.id).done),now=D.filter(s=>get(s.id).done===td),part=L.filter(s=>!get(s.id).done&&get(s.id).log?.[td]>0),
  read=Object.keys(PLANS).flatMap(id=>PLANS[id].r.filter((_,i)=>get(id).ticks?.[i+1]===td)),k=+$("f2").textContent||0,o=[];
 o.push(plan().k=="pdf"&&n>=1&&n<=LAST?`My sermon listening, day ${n}`:"My sermon listening");
 if(now.length)o.push("Heard today: "+now.map(s=>s.t).join("; "));
 if(part.length)o.push("Listening to: "+part.map(s=>`${s.t} (${hm(get(s.id).at||0)} so far)`).join("; "));
 if(read.length)o.push("Read today: "+read.join("; "));
 o.push(`So far: ${D.length} ${D.length==1?"sermon":"sermons"}`+(k>1?`, ${k} days in a row`:""));return o.join("\n")}
const wa=()=>{$("swa").href="https://wa.me/?text="+encodeURIComponent($("smsg").value)};
$("share").onclick=()=>{if(!ready)return;$("smsg").value=message();$("sst").textContent="";$("sgo").hidden=!navigator.share;wa();$("sdl").showModal()};
$("smsg").oninput=wa;$("sx").onclick=()=>$("sdl").close();
$("sgo").onclick=async()=>{try{await navigator.share({text:$("smsg").value});$("sdl").close()}catch(e){if(e.name!="AbortError")$("sst").textContent="Sharing did not open. Try WhatsApp or Copy."}};
$("scopy").onclick=async()=>{try{await navigator.clipboard.writeText($("smsg").value);$("sst").textContent="Copied. Paste it into any chat."}catch(e){$("smsg").select();$("sst").textContent="Press and hold the message to copy it."}};
// installing, updates and the backup reminder share one bar under the header
let ask=null,fresh2=null,hideNote=false;const standalone=matchMedia("(display-mode: standalone)").matches||navigator.standalone;
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
function note(){let t="",b="",f=null;const P=get("_plan"),n=[...my.values()].filter(d=>d.done).length+Object.keys(PLANS).reduce((a,k)=>a+Object.values(get(k).ticks||{}).filter(Boolean).length,0);
 if(fresh2){t="A new version of the app is ready.";b="Update now";f=()=>fresh2.postMessage("update")}
 else if(hideNote){}
 else if(ios&&!standalone){t="On iPhone and iPad, add this app to your Home Screen before you begin: in Safari tap Share, then Add to Home Screen. It keeps its own separate progress.";b="Not now";f=()=>{hideNote=true;note()}}
 else if(ask){t="Put this app on your device so it opens with one tap, even without internet.";b="Install";f=async()=>{const a=ask;ask=null;a.prompt();await a.userChoice;note()}}
 else if(ready&&n>=10&&(!P.backup||P.backup<day(ago(30)))){t=P.backup?"Your last backup was on "+fmt(P.backup)+".":"You have not saved a backup yet. Your progress is only on this device.";b="Save a backup";f=()=>$("bsave").onclick()}
 $("note").hidden=!t;$("notet").textContent=t;$("noteb").textContent=b;$("noteb").onclick=f}
addEventListener("beforeinstallprompt",e=>{e.preventDefault();ask=e;note()});addEventListener("appinstalled",()=>{ask=null;note()});
if("serviceWorker"in navigator){const had=!!navigator.serviceWorker.controller;let going=false;
 navigator.serviceWorker.addEventListener("controllerchange",async()=>{if(had&&!going){going=true;await flush();location.reload()}});
 navigator.serviceWorker.register("sw.js").then(r=>{const w=s=>{if(s&&navigator.serviceWorker.controller){fresh2=s;note()}};w(r.waiting);
  r.addEventListener("updatefound",()=>{const s=r.installing;s?.addEventListener("statechange",()=>{if(s.state=="installed")w(s)})})}).catch(()=>{})}
}
