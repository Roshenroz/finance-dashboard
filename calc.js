/* All the arithmetic, apart from the page, so tests/calc.test.js can check it. D = data/finance.json (built by src/pull.py).
   Payroll is one average month (D-006), paid on the 8th, or on the working day before it. */
(function(root){
const day=86400000,sum=(a,f=x=>x)=>a.reduce((s,x)=>s+f(x),0),add=(d,n)=>new Date(Date.parse(d+'T00:00Z')+n*day).toISOString().slice(0,10),dow=d=>new Date(d+'T00:00Z').getUTCDay();
const gap=(a,b)=>Math.round((Date.parse(b+'T00:00Z')-Date.parse(a+'T00:00Z'))/day),work=d=>{while([5,6].includes(dow(d)))d=add(d,1);return d};
const monthEnd=m=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7),0)).toISOString().slice(0,10),nextM=(m,n=1)=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5,7)-1+n,1)).toISOString().slice(0,7);
const mondays=m=>{const o=[];for(let d=m+'-01',e=monthEnd(m);d<=e;d=add(d,1))if(dow(d)===1)o.push(d);return o};

function projects(D,S){return D.projects.map(p=>{
  const L=D.left.filter(l=>l.no===p.no),rem=sum(L,l=>l.sum),fixed=S.fixed[p.no]!=null,r=(S.fixed[p.no]??S.rates[p.no]??S.avg)/100,contract=p.cr+rem,budget=contract*(1-r);
  const billed=contract?p.cr/contract:0,used=budget?p.db/budget:0,collected=p.cr-p.ar/(1+S.vat),paid=p.db-p.ap,after=collected-paid-collected*r;
  return {...p,rem,oroom:p.odoo?p.odoo.cost-p.db:null,grew:p.odoo?contract-p.odoo.income:null,r,fixed,contract,budget,room:budget-p.db,billed,used,after,late:!!p.dl&&p.dl<D.today,lateBill:sum(L.filter(l=>l.date&&l.date<D.today),l=>l.sum),
    state:fixed?'fixed':used>1?'over':used>billed+.03?'ahead':'ok'}})}

function debts(D,S){
  const by=new Map();for(const i of D.invoices){const c=by.get(i.cust)||{cust:i.cust,inv:[],med:i.med,cnt:i.cnt};c.inv.push(i);by.set(i.cust,c)}
  return [...by.values()].map(c=>{const base=Math.max(c.med??S.termDays,S.termDays);let st='ok';
    const inv=c.inv.map(i=>{const d=gap(i.date,D.today),s=i.left<=5||d<=base+7?'ok':d<=base+35?'call':'act';if(s==='act'||s==='call'&&st==='ok')st=s;return {...i,days:d,late:Math.max(0,d-S.termDays),s}}).sort((a,b)=>b.days-a.days);
    return {...c,inv,st,open:sum(inv,i=>i.left),over:sum(inv.filter(i=>i.late&&i.left>5),i=>i.left),late:Math.max(0,...inv.filter(i=>i.left>5).map(i=>i.late))}}).sort((a,b)=>b.over-a.over||b.open-a.open)}

/* three months ahead: what is known, plus an average for supplier payments that nobody has billed yet */
function cash(D,S){
  const from=D.today,m0=from.slice(0,7),end=monthEnd(nextM(m0,3)),ev=[],out=[],exec=new Set(D.projects.map(p=>p.no)),nm=Object.fromEntries(D.projects.map(p=>[p.no,p.name]));
  const put=(date,what,v,kind,who)=>{if(date>=from&&date<=end&&Math.abs(v)>=1)ev.push({date,what,in:v>0?v:0,out:v<0?-v:0,kind,who})};
  const od=D.invoices.filter(i=>i.left>5&&add(i.date,S.termDays)<from),ok=D.invoices.filter(i=>i.left>5&&!od.includes(i));
  for(const i of ok)put(work(add(i.date,S.termDays)),`${i.cust}, חשבונית ${i.num.slice(-5).replace(/^0+/,'')}`,i.left*(1-S.caution),'invoice',i.cust);
  const L=D.left.filter(l=>exec.has(l.no)),dated=L.filter(l=>l.date&&!l.dup);
  for(const l of dated){const d=work(add(l.date<from?from:l.date,S.stageDays));put(d,`${nm[l.no]}: ${l.what}`,l.sum*(1+S.vat),'stage',nm[l.no])}
  const full=Object.entries(D.flow).filter(([m])=>m<m0&&m>=nextM(m0,-11)),avg=full.length?sum(full,([,v])=>v[1])/full.length:0;
  let prev='0000',known=0,guess=0;
  for(let k=0;k<=3;k++){const m=nextM(m0,k),M=mondays(m),w=M.length===5?[S.mondays[0],S.mondays[1],S.mondays[2],.03,S.mondays[1]]:S.mondays;
    M.forEach((d,i)=>{if(d<from||d>end)return;const b=sum(D.bills.filter(x=>x.due>prev&&x.due<=d),x=>x.sum),v=Math.max(b,avg*w[i]);prev=d;known+=b;guess+=v-b;put(d,v>b?`ספקים (ידוע ${Math.round(b/1000).toLocaleString('he-IL')} אלף, השאר לפי הממוצע)`:'ספקים, לפי החשבוניות באודו',-v,'supplier')});
    if(D.payroll){let d=m+'-08';while([5,6].includes(dow(d)))d=add(d,-1);put(d,'סך עלות שכר, לפי הממוצע',-D.payroll.avg,'payroll')}
    for(const f of S.fixedOut)put(f.day>=31?monthEnd(m):`${m}-${String(f.day).padStart(2,'0')}`,f.what,-f.sum,'fixed')}
  for(const f of S.onceOut)put(f.date,f.what,-f.sum,'fixed');
  ev.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:b.in-a.in);
  const open=sum(D.bank,b=>b.bal),line=sum(Object.values(S.facility));let bal=open;for(const e of ev){bal+=e.in-e.out;e.bal=bal}
  const months=[0,1,2,3].map(k=>{const m=nextM(m0,k),E=ev.filter(e=>e.date.startsWith(m)),before=ev.filter(e=>e.date<m+'-01').at(-1)?.bal??open;let low=before,lowDate=null;for(const e of E)if(E[E.findLastIndex(x=>x.date===e.date)]===e&&e.bal<low){low=e.bal;lowDate=e.date}
    return {m,open:before,in:sum(E,e=>e.in),out:sum(E,e=>e.out),pay:sum(E.filter(e=>e.kind==='payroll'),e=>e.out),end:E.at(-1)?.bal??before,low,lowDate}});
  const undated=L.filter(l=>!l.date),dup=L.filter(l=>l.dup),off=D.left.filter(l=>!exec.has(l.no)&&l.date),days=[];for(const e of ev){if(days.at(-1)?.date===e.date)days.at(-1).ev.push(e),days.at(-1).bal=e.bal;else days.push({date:e.date,ev:[e],bal:e.bal})}
  const daysEnd=days.map(d=>({...d,in:sum(d.ev,e=>e.in),out:sum(d.ev,e=>e.out)})),short=daysEnd.find(d=>d.bal+line<0),minus=daysEnd.find(d=>d.bal<0),low=daysEnd.reduce((a,d)=>!a||d.bal<a.bal?d:a,null);
  return {from,end,open,line,avg,known,guess,ev,days:daysEnd,months,short,minus,low,
    excluded:[['חשבוניות לקוח שעבר מועד התשלום שלהן',sum(od,i=>i.left),`${od.length} חשבוניות. ייכנסו לתחזית רק כשיהיה מועד תשלום.`],['מקדם זהירות על חשבוניות פתוחות',sum(ok,i=>i.left)*S.caution,`${S.caution*100}% הופחתו מ-${ok.length} חשבוניות שעוד לא הגיע מועדן.`],
      ['שלבים בלי תאריך צפוי בפרויקטים שבביצוע',sum(undated,l=>l.sum)*(1+S.vat),`${undated.length} שורות בהזמנות. ייכנסו לתחזית כשיהיה להן תאריך באודו.`],['שלבים עם תאריך בפרויקטים שאינם בביצוע',sum(off,l=>l.sum)*(1+S.vat),`${off.length} שורות, רובן תכנון, בדק ופרויקטים ישנים.`],
      ...(dup.length?[['שלבים שכנראה כבר חויבו בנפרד',sum(dup,l=>l.sum)*(1+S.vat),`${dup.length} שורות שיש להן חשבונית באותו סכום בלי קישור להזמנה.`]]:[])]}}

function calc(D){const S=D.settings,y=D.today.slice(0,4),goal=S.targets[y]||0,done=sum(Object.values(D.income)),yearEnd=y+'-12-31',mEnd=monthEnd(D.today.slice(0,7));
  const dated=D.left.filter(l=>l.date),soon=dated.filter(l=>l.date<=mEnd),toYear=sum(dated.filter(l=>l.date<=yearEnd),l=>l.sum),past=dated.filter(l=>l.date<D.today);
  const P=projects(D,S),C=debts(D,S),forecast=done+toYear,months=gap(y+'-01-01',D.today)/(365/12),byM={};for(const l of dated){const k=l.date<D.today?'late':l.date.slice(0,7);byM[k]=(byM[k]||0)+l.sum}
  return {P,C,cash:cash(D,S),target:{goal,done,toYear,forecast,gap:goal?Math.max(0,goal-forecast):0,pace:done/Math.max(months,.5),need:goal/12},
    bill:{soon,past,pastSum:sum(past,l=>l.sum),byM,undated:D.left.filter(l=>!l.date),total:sum(D.left,l=>l.sum),dated:sum(dated,l=>l.sum)},
    debt:{open:sum(C,c=>c.open),over:sum(C,c=>c.over),act:sum(C,c=>sum(c.inv.filter(i=>i.s==='act'),i=>i.left)),call:sum(C,c=>sum(c.inv.filter(i=>i.s==='call'),i=>i.left))},
    net:sum(P,p=>p.after),we:P.filter(p=>p.after<0).sort((a,b)=>a.after-b.after)}}
const local=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,0)}-${String(d.getDate()).padStart(2,0)}`;
const X={local,calc,work,mondays,monthEnd,nextM,add,gap,sum};if(typeof module!=='undefined')module.exports=X;else root.F=X;
})(globalThis);
