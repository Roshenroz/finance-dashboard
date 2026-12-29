// The page: read only, nothing is saved. All the arithmetic is in calc.js.
const C=window.CFG||{},$=i=>document.getElementById(i),app=$('app');let D=null,R=null,tab='home',span='q',only='all',load=null;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const full=x=>Math.round(Math.abs(x)).toLocaleString('he-IL'),num=x=>`<bdi dir="ltr" class="n${x<-.5?' neg':''}">${x<-.5?'−':''}${full(x)}</bdi>`;
const abbr=x=>{const a=Math.abs(x);return (x<-.5?'−':'')+(a>=999500?(a/1e6).toFixed(2)+'M':a>=1000?Math.round(a/1000)+'K':Math.round(a))},sh=x=>`<bdi dir="ltr" class="n${x<-.5?' neg':''}">${abbr(x)}</bdi>`;
const sg=(x,f=num)=>x>.5?`<span class="pos">${f(x)}</span>`:f(x);   // a balance: above zero green, below zero red
const dmy=d=>`${d.slice(8,10)}/${d.slice(5,7)}/${d.slice(0,4)}`;   // every date on the page: DD/MM/YYYY (D-007)
// a full date that someone typed inside Odoo's text: the same format
const tidy=s=>String(s??'').replace(/(?<![\d.\/*])(\d{1,2})[.\/](\d{1,2})[.\/](20\d\d|\d\d)(?![\d.\/*])/g,(x,a,b,y)=>+a&&+a<32&&+b&&+b<13?`${a.padStart(2,0)}/${b.padStart(2,0)}/${y.length===2?'20'+y:y}`:x),txt=s=>esc(tidy(s));
const dm=d=>d?`<bdi dir="ltr">${dmy(d)}</bdi>`:'בלי תאריך',pc=x=>(x*100).toFixed(0)+'%';
const MON=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'],mon=m=>MON[+m.slice(5,7)-1]+(m.slice(0,4)===D.today.slice(0,4)?'':' '+m.slice(0,4));
const tile=(v,l,s,o={})=>{const g=o.go?`button data-go="${o.go}"`:'div';return `<${g} class="tile${o.r?' r':o.g?' g':''}"><span>${l}</span><b>${v}</b><span>${s||''}</span></${o.go?'button':'div'}>`};
const box=(h,s,b)=>`<section class="box"><h2>${h}</h2>${s?`<p class="sub">${s}</p>`:''}${b}</section>`;
const table=(H,rows,foot)=>`<div class="scr"><table class="stack"><thead><tr>${H.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td data-l="${H[i]}"><div>${c}</div></td>`).join('')}</tr>`).join('')}</tbody>${foot?`<tfoot><tr>${foot.map((c,i)=>c===''?'<td></td>':`<td data-l="${H[i]}">${c}</td>`).join('')}</tr></tfoot>`:''}</table></div>`;
const payNote=()=>D.payroll?`<div class="note"><b>התחזית כוללת שכר.</b> סך עלות השכר נכנס כסכום אחד לחודש, ${num(D.payroll.avg)}, ב-8 לחודש: הממוצע של ${mon(D.payroll.from)} עד ${mon(D.payroll.to)}. זו הערכה, והסכום בפועל משתנה מחודש לחודש.</div>`:'<div class="note"><b>התחזית היא לפני שכר,</b> כי עלות השכר לא נמצאה באודו. היתרות בפועל יהיו נמוכות יותר.</div>';
const TABS=[['home','סקירה'],['cash','תזרים'],['goal','יעד ומכירות'],['proj','פרויקטים ותקציב'],['bill','חיובים'],['debt','חובות לקוחות']];
const pair=(rows,a,b)=>{const m=Math.max(1,...rows.flatMap(r=>[r[1],r[2]??0]));const one=(v,c)=>`<span class="bar"><i style="width:${(v/m*74).toFixed(1)}%;background:var(--${c})"></i>${sh(v)}</span>`;
  return `${b?`<div class="key"><span><i style="background:var(--steel)"></i>${a}</span><span><i style="background:var(--red)"></i>${b}</span></div>`:''}<div class="bars">${rows.map(r=>`<span>${r[0]}</span><div>${one(r[1],'steel')}${b?one(r[2],'red'):''}</div>`).join('')}</div>`};
const STATE={over:'<span class="tag r">חריגה מהתקציב</span>',ahead:'<span class="tag b">העלויות מקדימות</span>',ok:'<span class="tag">תקין</span>',fixed:'<span class="tag">עלות ועוד אחוז קבוע</span>'};

function home(){
  const t=R.target,c=R.cash,d=R.debt,bad=R.P.filter(p=>p.state==='over'),ah=R.P.filter(p=>p.state==='ahead'),late=R.P.filter(p=>p.late),names=a=>a.map(p=>esc(p.name)).join(', '),li=[];
  const go=(k,x)=>`<li>${x} <button class="lnk" data-go="${k}">לפירוט</button></li>`;
  if(t.gap)li.push(go('goal',`יעד המכירות לא צפוי להתממש: הצפי הוא ${sh(t.forecast)}, וחסרים ${sh(t.gap)}.`));
  if(c.minus)li.push(go('cash',`היתרה בבנקים צפויה לרדת מתחת לאפס ב-${dm(c.minus.date)}${c.short?`, ולעבור גם את המסגרת ב-${dm(c.short.date)}`:''}. ${D.payroll?'התחזית כוללת שכר.':'התחזית היא לפני שכר.'}`));
  if(R.we.length)li.push(go('cash',`אנחנו מממנים ${R.we.length} פרויקטים מהקופה: ${R.we.map(p=>esc(p.name)+' '+sh(p.after)).join(', ')}.`));
  if(bad.length)li.push(go('proj',`חריגה מתקציב העלויות: ${names(bad)}.`));if(ah.length)li.push(go('proj',`העלויות מקדימות את החיוב: ${names(ah)}.`));
  if(late.length)li.push(go('proj',`מועד המסירה עבר והפרויקט עדיין בביצוע: ${names(late)}.`));
  if(R.bill.past.length)li.push(go('bill',`${R.bill.past.length} שלבים שהתאריך שלהם עבר ועוד לא חויבו, ${sh(R.bill.pastSum)} לפני מע"מ.`));
  if(d.act)li.push(go('debt',`חובות שלא ייכנסו בלי טיפול: ${sh(d.act)}.`));
  return `<div class="tiles">${tile(sh(t.done),'מכירות השנה',t.goal?`${pc(t.done/t.goal)} מהיעד של ${sh(t.goal)}`:'עוד לא נקבע יעד לשנה הזו',{go:'goal'})}${tile(sh(c.open),'יתרה בבנקים',D.bank.map(b=>`${b.name} ${sh(b.bal)}`).join(' · '),{go:'cash'})}${tile(sh(d.open),'לקוחות חייבים לנו',`${sh(d.over)} באיחור, כולל מע"מ`,{go:'debt'})}${tile(sh(R.net),'תזרים נטו מהפרויקטים','אחרי הורדת הרווח, לפני מע"מ',{go:'cash'})}</div>${box('מה דורש טיפול','',li.length?`<ul class="list">${li.join('')}</ul>`:'אין כרגע דברים חריגים.')}`}

function cash(){
  const c=R.cash,to=span==='2w'?F.add(D.today,13):span==='m'?F.monthEnd(F.nextM(D.today,1)):c.end,days=c.days.filter(d=>d.date<=to),end=days.at(-1)?.bal??c.open,I=F.sum(days,d=>d.in),O=F.sum(days,d=>d.out),low=days.reduce((a,d)=>!a||d.bal<a.bal?d:a,null);
  const seg=(o,v,k)=>`<div class="seg">${o.map(([i,t])=>`<button data-${k}="${i}" aria-pressed="${v===i}">${t}</button>`).join('')}</div>`;
  const rows=days.map(d=>({...d,ev:d.ev.filter(e=>only==='all'||(only==='in'?e.in:e.out))})).filter(d=>d.ev.length);
  const dayRow=d=>[`<b>${dm(d.date)}</b>`,d.in&&only!=='out'?num(d.in):'',d.out&&only!=='in'?num(-d.out):'',sg(d.bal),`<details><summary>${d.ev.length===1?txt(d.ev[0].what):d.ev.length+' תנועות'}</summary>${d.ev.map(e=>`<div>${txt(e.what)}: ${num(e.in||-e.out)}</div>`).join('')}</details>`];
  const past=Object.entries(D.flow).slice(-6).map(([m,v])=>[mon(m),v[0],v[1]]),by=[...R.P].sort((a,b)=>a.after-b.after);
  return `${payNote()}<div class="tiles">${D.bank.map(b=>tile(sh(b.bal),'בנק '+esc(b.name),`לפי אודו, עד ${dm(b.last)}${D.settings.facility[b.name]?` · מסגרת ${sh(D.settings.facility[b.name])}`:''}`,{r:b.bal<0,g:b.bal>0})).join('')}${tile(sh(c.open),'יתרה בשני הבנקים','היום',{r:c.open<0,g:c.open>0})}${tile(sh(c.open+c.line),'יתרה ועוד המסגרת','לא בהכרח זמין בכל אחד מהבנקים',{r:c.open+c.line<0,g:c.open+c.line>0})}</div>
  ${box('תחזית קדימה','ירוק: יתרה בפלוס. אדום: יתרה במינוס. הקו עובר דרך היתרה בסוף כל יום שצפויה בו תנועה. מבוסס על חשבוניות פתוחות, שלבים עם תאריך באודו, חשבוניות ספקים, ממוצע התשלומים לספקים ועלות השכר.',seg([['2w','שבועיים'],['m','עד סוף '+mon(F.nextM(D.today,1))],['q','עד סוף '+mon(c.end)]],span,'span')+`<div id="chart"></div><div class="tiles">${tile(sh(I),'צפוי להיכנס','בתקופה שנבחרה')}${tile(sh(O),'צפוי לצאת',D.payroll?'כולל שכר':'בלי שכר')}${tile(sh(end),'יתרה בסוף התקופה','לפני המסגרת',{r:end<0,g:end>0})}${low?tile(sh(low.bal),'היתרה הנמוכה ביותר',`ב-${dm(low.date)}, לפני המסגרת`,{r:low.bal<0,g:low.bal>0}):''}</div>`)}
  ${box('לפי חודש','החודשים הרחוקים חלקיים, כי לא לכל השלבים יש תאריך באודו.',table(['חודש','פתיחה','נכנס','יוצא','מזה שכר','סגירה','הנמוכה ביותר'],c.months.map(m=>[mon(m.m)+(m.m===D.today.slice(0,7)?' (מהיום)':''),sg(m.open),num(m.in),num(m.out),m.pay?num(m.pay):'אין',sg(m.end),sg(m.low)+(m.lowDate?` (${dm(m.lowDate)})`:'')])))}
  ${box('מי מממן את מי','כמה גבינו מהלקוח, פחות כמה ששילמנו לספקים ופחות הרווח הצפוי, לפני מע"מ. מספר שלילי: אנחנו מממנים את הפרויקט מהקופה.',table(['פרויקט','גבינו','שילמנו','אחרי הרווח'],by.map(p=>[esc(p.name),num(p.cr-p.ar/(1+D.settings.vat)),num(p.db-p.ap),sg(p.after)]),['סה"כ','','',sg(R.net)]))}
  ${box('מה נכנס ומה יצא בחצי השנה האחרונה','תקבולים מלקוחות מול תשלומים לספקים, כולל מע"מ. בלי שכר, מיסים והלוואות.',pair(past,'נכנס מלקוחות','יצא לספקים'))}
  ${box('פירוט לפי יום','התקופה היא זו שנבחרה בגרף.',seg([['all','הכול'],['in','נכנס'],['out','יוצא']],only,'only')+table(['תאריך','נכנס','יוצא','יתרה','מה'],rows.map(dayRow)))}
  ${box('מה לא נכלל בתחזית','',table(['מה','סכום','הסבר'],c.excluded.map(e=>[e[0],num(e[1]),e[2]])))}
  ${box('איך זה מחושב','',`<ul class="list"><li>חשבונית לקוח: ${D.settings.termDays} יום מהתאריך שלה, אחרי הפחתה של ${pc(D.settings.caution)}.</li><li>שלב בהזמנה: התאריך הצפוי באודו ועוד ${D.settings.stageDays} יום, כולל מע"מ. מה שנופל בשישי או בשבת עובר לראשון.</li><li>ספקים: בכל יום שני, הגבוה מבין החשבוניות שהגיע מועדן לבין חלקו של היום בממוצע החודשי (${num(c.avg)}). ${num(c.known)} ידועים, ${num(c.guess)} הם הערכה.</li><li>הלוואות, מע"מ, דלק ושיקים: לפי דוח התזרים מ-<bdi dir="ltr">29/12/2026</bdi>. הם לא מתעדכנים מאודו.</li><li>שכר: ממוצע שלושת החודשים האחרונים שנרשמו באודו. כולל משכורות ברוטו (כלומר גם מס הכנסה וניכויים של העובדים), ביטוח לאומי, פנסיה וגמל, פיצויים, השתלמות, וחשבוניות של עובדים ושל חברות עובדים זרים.</li><li>מס שמנכים מספקים ומעבירים למס הכנסה לא נכלל.</li></ul>`)}`}

/* a flowing line through the points that never goes above or below them (monotone cubic), so the lowest balance drawn is the real one */
function flow(q){const n=q.length;if(n<2)return `M${q[0]}`;const h=[],m=[],s=[];for(let i=0;i<n-1;i++){h[i]=q[i+1][0]-q[i][0];m[i]=(q[i+1][1]-q[i][1])/h[i]}
  for(let i=0;i<n;i++)s[i]=i===0?m[0]:i===n-1?m[n-2]:m[i-1]*m[i]<=0?0:3*(h[i-1]+h[i])/((2*h[i]+h[i-1])/m[i-1]+(h[i]+2*h[i-1])/m[i]);
  const f=x=>x.toFixed(1);let d=`M${f(q[0][0])},${f(q[0][1])}`;for(let i=0;i<n-1;i++)d+=`C${f(q[i][0]+h[i]/3)},${f(q[i][1]+s[i]*h[i]/3)} ${f(q[i+1][0]-h[i]/3)},${f(q[i+1][1]-s[i+1]*h[i]/3)} ${f(q[i+1][0])},${f(q[i+1][1])}`;return d}
const GREEN='#2FA36B',RED='#9C4E3F';
function drawChart(){
  const el=$('chart');if(!el)return;const c=R.cash,to=span==='2w'?F.add(D.today,13):span==='m'?F.monthEnd(F.nextM(D.today,1)):c.end,P=[...(c.days[0]?.date===D.today?[]:[{date:D.today,bal:c.open}]),...c.days.filter(d=>d.date<=to)];if(P.at(-1).date<to)P.push({date:to,bal:P.at(-1).bal});
  const W=Math.max(320,el.clientWidth),H=W<600?220:270,l=54,r=12,t=14,b=30,n=Math.max(1,F.gap(D.today,to)),lo=Math.min(0,...P.map(p=>p.bal)),hi=Math.max(1,...P.map(p=>p.bal)),raw=(hi-lo)/4,e=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].map(k=>k*e).find(k=>k>=raw),y0=Math.floor(lo/step)*step,y1=Math.ceil(hi/step)*step;
  const X=d=>W-r-F.gap(D.today,d)/n*(W-l-r),Y=v=>t+(y1-v)/(y1-y0)*(H-t-b);const ticks=W<600?2:W<800?4:6;let grid='';
  for(let v=y0;v<=y1+1;v+=step)grid+=`<line x1="${l}" x2="${W-r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${Math.abs(v)<1?'#262E40':'#D9DCE4'}"/><text x="${l-8}" y="${Y(v)+4}" text-anchor="end" direction="ltr" font-size="12" fill="#5C6B89">${abbr(v)}</text>`;
  for(let i=0;i<=ticks;i++){const k=ticks,d=F.add(D.today,Math.round(n*i/k));grid+=`<text x="${X(d)}" y="${H-8}" text-anchor="${i===0?'end':i===k?'start':'middle'}" direction="ltr" font-size="12" fill="#5C6B89">${dmy(d)}</text>`}
  const path=flow(P.map(p=>[X(p.date),Y(p.bal)])),area=`${path}L${X(P.at(-1).date)},${Y(0)}L${X(P[0].date)},${Y(0)}Z`;
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="יתרה צפויה בסוף כל יום"><clipPath id="up"><rect x="0" y="0" width="${W}" height="${Y(0)}"/></clipPath><clipPath id="dn"><rect x="0" y="${Y(0)}" width="${W}" height="${H}"/></clipPath>${grid}${[['up',GREEN],['dn',RED]].map(([k,c],i)=>`<g clip-path="url(#${k})"><path d="${area}" fill="${c}" fill-opacity=".14"/><path ${i?'':'id="line"'} d="${path}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></g>`).join('')}<g id="cur" visibility="hidden"><line y1="${t}" y2="${H-b}" stroke="#5C6B89"/><circle r="5" stroke="#FFFFFF" stroke-width="2"/></g></svg><div id="tip" hidden></div>`;
  const svg=el.firstChild;svg.onpointermove=ev=>{const x=(ev.clientX-svg.getBoundingClientRect().left)/svg.clientWidth*W,p=P.reduce((a,q)=>Math.abs(X(q.date)-x)<Math.abs(X(a.date)-x)?q:a),d=p.date,g=$('cur');g.setAttribute('visibility','visible');
    g.firstChild.setAttribute('x1',X(d));g.firstChild.setAttribute('x2',X(d));g.lastChild.setAttribute('cx',X(d));g.lastChild.setAttribute('cy',Y(p.bal));g.lastChild.setAttribute('fill',p.bal<0?RED:GREEN);const T=$('tip');T.hidden=false;T.innerHTML=`${dm(d)} · ${full(p.bal)}${p.bal<0?' במינוס':''}`;T.style.left=Math.min(el.clientWidth-T.offsetWidth,Math.max(0,X(d)/W*el.clientWidth-T.offsetWidth/2))+'px'};
  svg.onpointerleave=()=>{$('tip').hidden=true;$('cur').setAttribute('visibility','hidden')}}

function goal(){
  const t=R.target,w=x=>(x/Math.max(t.goal,t.forecast)*100).toFixed(1)+'%';
  return `<div class="tiles">${tile(sh(t.done),'בוצע השנה','הכנסות שנרשמו באודו, לפני מע"מ')}${tile(sh(t.toYear),'עוד לחייב עד סוף השנה','שלבים עם תאריך עד '+dm(D.today.slice(0,4)+'-12-31')+'')}${tile(sh(t.forecast),'צפי לסוף השנה',t.goal?pc(t.forecast/t.goal)+' מהיעד':'לפי מה שיש לו תאריך')}${t.goal?tile(sh(t.gap),t.gap?'חסר ליעד':'היעד הושג',`היעד: ${sh(t.goal)}`,{r:t.gap>0}):tile('אין','יעד לשנה הזו','עוד לא נקבע')}</div>
  ${t.goal?box('התקדמות ליעד','',`<div class="goal"><i style="width:${w(t.done)};background:var(--ink)"></i><i style="width:${w(t.toYear)};background:var(--steel)"></i><i style="flex:1;background:var(--sand);border:1px solid var(--red)"></i></div><div class="key"><span><i style="background:var(--ink)"></i>בוצע ${sh(t.done)}</span><span><i style="background:var(--steel)"></i>עוד לחייב ${sh(t.toYear)}</span><span><i style="background:var(--sand);border:1px solid var(--red)"></i>חסר ${sh(t.gap)}</span></div><p class="sub">קצב חודשי: ${sh(t.pace)} בפועל, מול ${sh(t.need)} שנדרש ליעד.</p>`):''}
  ${box('הכנסות לפי חודש','לפני מע"מ',pair(Object.entries(D.income).map(([m,v])=>[mon(m),v])))}`}

function proj(){
  const P=[...R.P].sort((a,b)=>({over:0,ahead:1,ok:2,fixed:3}[a.state]-{over:0,ahead:1,ok:2,fixed:3}[b.state])||b.used-b.billed-a.used+a.billed),reg=P.filter(p=>!p.fixed),g={};for(const p of P)(g[p.group]=g[p.group]||[]).push(p.name);const o=D.otherStages;
  return `<div class="tiles">${['שלד','תשתיות','טיח','גמרים','מסירה'].filter(k=>g[k]).map(k=>tile(g[k].length,k,g[k].map(esc).join(', '))).join('')}</div>
  ${box(`${P.length} פרויקטים בביצוע`,`${o['בדק']||0} פרויקטים נוספים בבדק. השלב ומועד המסירה מגיעים מחוברת הפרויקטים. הרווחיות הצפויה היא ${D.settings.avg}%, חוץ מפרויקטים שנקבעה להם רווחיות אחרת.`,`<div class="key"><span><i style="background:var(--steel)"></i>חויב מהחוזה</span><span><i style="background:var(--red)"></i>נוצל מתקציב העלויות</span></div>`+
  table(['פרויקט','שלב','מסירה','מצב','חויב מול נוצל','חוזה','נשאר בתקציב','הלקוח חייב'],P.map(p=>[`<span><b>${esc(p.name)}</b> <span class="sub">${p.no}</span></span>`,esc(p.stage),p.dl?dm(p.dl)+(p.late?' <span class="tag r">עבר</span>':''):'לא נרשם',STATE[p.state],
    `<span class="mini" title="חויב ${pc(p.billed)}, נוצל ${pc(p.used)}"><i style="width:${Math.min(100,p.billed*100)}%;background:var(--steel)"></i><i style="width:${Math.min(100,p.used*100)}%;background:var(--red)"></i><small>${pc(p.billed)} מול ${pc(p.used)}</small></span>`,num(p.contract),p.fixed?'לא רלוונטי':num(p.room),p.ar>5?num(p.ar):'אין']),['סה"כ, בלי עלות ועוד אחוז','','','','',num(F.sum(reg,p=>p.contract)),num(F.sum(reg,p=>p.room)),num(F.sum(P,p=>p.ar))]))}
  <p class="sub">חוזה: מה שחויב ועוד מה שנשאר לחייב לפי ההזמנות באודו, לפני מע"מ. "הלקוח חייב" כולל מע"מ.</p>`}

const rawName=l=>D.projects.find(p=>p.no===l.no)?.name||l.proj.replace(/^\s*\d{5}\s*(\(\d{5}\))?\s*\|?\s*/,''),nameOf=l=>esc(rawName(l));
function bill(){
  const b=R.bill,rows=Object.entries(b.byM).filter(([k])=>k!=='late').sort().slice(0,6),line=l=>[nameOf(l),txt(l.what),dm(l.date),num(l.sum)],next=b.soon.filter(l=>l.date>=D.today),nm=F.nextM(D.today,1),nx=D.left.filter(l=>l.date?.startsWith(nm)).sort((a,c)=>c.sum-a.sum),und=[...b.undated].sort((a,c)=>Math.abs(c.sum)-Math.abs(a.sum));
  return `<div class="tiles">${tile(sh(b.pastSum),'התאריך עבר ולא חויב',b.past.length+' שלבים',{r:b.past.length>0})}${tile(sh(b.byM[nm]||0),'לחיוב ב'+mon(nm),nx.length+' שלבים')}${tile(sh(b.dated),'סך הכול עם תאריך','לפני מע"מ')}${tile(sh(F.sum(und,l=>l.sum)),'בלי תאריך באודו',und.length+' שורות, לא בתחזית')}</div>
  ${box('התאריך עבר ועוד לא חויב','לפי התאריך הצפוי בהזמנה באודו. לפני מע"מ.',b.past.length?table(['פרויקט','שלב','תאריך','סכום'],[...b.past].sort((a,c)=>c.sum-a.sum).map(line)):'אין שלבים כאלה.')}
  ${next.length?box('עוד החודש','',table(['פרויקט','שלב','תאריך','סכום'],next.map(line))):''}
  ${box('לחיוב לפי חודש','לפני מע"מ',pair(rows.map(([m,v])=>[mon(m),Math.max(0,v)])))}
  ${box('השלבים של '+mon(nm),'מהסכום הגדול לקטן',table(['פרויקט','שלב','תאריך','סכום'],nx.map(line)))}
  ${box('שורות בלי תאריך','חלקן הזמנות ישנות. כדאי להשלים תאריך או לסגור אותן באודו.',`<details><summary>הצגת ${und.length} השורות</summary>${table(['פרויקט','מה','הזמנה','סכום'],und.map(l=>[nameOf(l),txt(l.what),`<bdi>${esc(l.order)}</bdi> (${l.year})`,num(l.sum)]))}</details>`)}`}

function debt(){
  const d=R.debt,S={act:'<span class="tag r">דורש טיפול</span>',call:'<span class="tag b">להתקשר</span>',ok:'<span class="tag">בקצב הרגיל</span>'};
  return `<div class="tiles">${tile(sh(d.open),'חוב פתוח',D.invoices.length+' חשבוניות, כולל מע"מ')}${tile(sh(d.over),'עבר מועד התשלום',`יותר מ-${D.settings.termDays} יום מהחשבונית`,{r:d.over>0})}${tile(sh(d.act),'לא ייכנס בלי טיפול','הרבה אחרי הקצב הרגיל',{r:d.act>0})}${tile(sh(d.call),'כדאי להתקשר','מעט אחרי הקצב הרגיל')}</div>
  ${box('לפי לקוח','"הקצב הרגיל" הוא מספר הימים שבדרך כלל עוברים אצל הלקוח מהחשבונית ועד התשלום, לפי חצי השנה האחרונה.',table(['לקוח','מצב','פתוח','באיחור','ימי איחור','קצב רגיל','על מה'],R.C.filter(c=>c.open>5).map(c=>[`<b>${esc(c.cust)}</b>`,S[c.st],num(c.open),c.over?num(c.over):'אין',c.late||'אין',c.med==null?'אין נתון':c.med+' ימים',`<details><summary>${c.inv.length===1?'חשבונית אחת':c.inv.length+' חשבוניות'}</summary>${c.inv.map(i=>`<div><bdi>${esc(i.num.slice(-5).replace(/^0+/,''))}</bdi>, ${dm(i.date)}: ${num(i.left)}. ${txt(i.what)}</div>`).join('')}</details>`]),['סה"כ','',num(d.open),num(d.over),'','','']))}`}

const VIEW={home,cash,goal,proj,bill,debt};
function draw(){
  R=F.calc(D);const at=new Date(D.at);$('asof').textContent='נכון ל-'+dmy(F.local(at))+' '+at.toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'});
  const old=(Date.now()-at)/36e5>36,w=[...(old?['הנתונים לא התעדכנו יותר מיום וחצי.']:[]),...D.warn.map(x=>x+'.')];
  app.innerHTML=`<div class="tabs" role="tablist">${TABS.map(([k,t])=>`<button role="tab" data-go="${k}" aria-selected="${k===tab}">${t}</button>`).join('')}</div>${w.length?`<div class="note">${w.map(esc).join(' ')}</div>`:''}${VIEW[tab]()}`;drawChart();
  const s=app.querySelector('[aria-selected=true]');s.parentElement.scrollLeft+=s.getBoundingClientRect().left-s.parentElement.getBoundingClientRect().left-60}
const fromHash=()=>{const k=location.hash.slice(1);tab=VIEW[k]?k:'home';if(D){draw();scrollTo(0,0)}};
app.addEventListener('click',e=>{const b=e.target.closest('[data-go],[data-span],[data-only]');if(!b)return;if(b.dataset.go){location.hash=b.dataset.go;return}const y=scrollY;if(b.dataset.span)span=b.dataset.span;else only=b.dataset.only;draw();scrollTo(0,y)});
addEventListener('hashchange',fromHash);let rs;addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(drawChart,150)});
function gate(text,label,fn){app.innerHTML=`<div class="gate"><p>${esc(text)}</p>${label?`<button class="btn">${label}</button>`:''}</div>`;if(label)app.querySelector('button').onclick=fn}
async function run(){try{D=await load();fromHash();$('export').hidden=false}catch(e){if(!D)gate(e.message,'לנסות שוב',run);else alert(e.message)}}

/* export: what, which period, which values, summed by what -> an Excel file made here in the browser */
const FIRST={home:'days',cash:'days',goal:'sales',proj:'projects',bill:'bill',debt:'debts'},xd=$('xp');let XS=null,xq=null;
const xset=()=>XS[xq.id],xrows=()=>XP.filter(xset(),xq);
function openExport(){XS=XP.sets(D,R,rawName,tidy);xq={id:FIRST[tab],from:'',to:'',pick:{},by:''};drawExport();xd.showModal()}
function drawExport(){const s=xset();
  xd.innerHTML=`<h2 id="xph">ייצוא לאקסל</h2><label class="f"><span>מה לייצא</span><select data-x="id">${Object.entries(XS).map(([k,v])=>`<option value="${k}"${k===xq.id?' selected':''}>${esc(v.name)}</option>`).join('')}</select></label>
  <div class="two">${[['from','מתאריך'],['to','עד תאריך']].map(([k,l])=>`<label class="f"><span>${l}</span><input data-x="${k}" inputmode="numeric" dir="ltr" placeholder="DD/MM/YYYY" maxlength="10" autocomplete="off"></label>`).join('')}</div><p class="sub">התקופה היא לפי "${esc(s.cols[s.when][0])}". אפשר להשאיר ריק.</p>
  ${s.dims.map(c=>`<details class="f" data-dim="${c}"><summary></summary><div class="opts">${[...new Set(s.rows.map(r=>r[c]))].sort((a,b)=>String(a).localeCompare(String(b),'he')).map((v,i)=>`<label><input type="checkbox" data-c="${c}" value="${esc(v)}">${esc(v)}</label>`).join('')}</div></details>`).join('')}
  <label class="f"><span>סיכום לפי</span><select data-x="by"><option value="">בלי חלוקה, רק סה"כ</option>${s.dims.map(c=>`<option value="${c}">${esc(s.cols[c][0])}</option>`).join('')}<option value="month">חודש</option></select></label>
  <p class="sub" id="xn" aria-live="polite"></p><div class="act"><button class="go" id="xgo">הורדה</button><button id="xno">ביטול</button></div>`;
  $('xgo').onclick=download;$('xno').onclick=()=>xd.close();count()}
function count(){const s=xset(),r=xrows(),z=XP.summary(s,r,'').foot;for(const d of xd.querySelectorAll('[data-dim]')){const n=(xq.pick[d.dataset.dim]||[]).length;d.firstChild.textContent=`${s.cols[d.dataset.dim][0]}: ${n?n+' נבחרו':'הכול'}`}
  const wrong=xq.from===null||xq.to===null;$('xgo').disabled=wrong||!r.length;if(wrong){$('xn').textContent='התאריך לא תקין. כותבים יום/חודש/שנה, למשל 31/01/2027.';return}
  $('xn').innerHTML=r.length?`${r.length===1?'שורה אחת':r.length+' שורות'}. ${s.sum.slice(0,3).map((c,i)=>`${esc(s.cols[c][0])}: ${num(z[i+2])}`).join(' · ')}`:'אין שורות שמתאימות לבחירה.'}
/* 5/1/27 or 05.01.2027 -> 2027-01-05; '' when empty, null when it is not a date */
const typed=s=>{s=s.trim();if(!s)return '';const m=s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})$/);if(!m)return null;const d=`${m[3].length===2?'20'+m[3]:m[3]}-${m[2].padStart(2,0)}-${m[1].padStart(2,0)}`,t=new Date(d+'T00:00Z');return !isNaN(t)&&t.toISOString().slice(0,10)===d?d:null};
xd.addEventListener('change',e=>{const t=e.target;if(t.dataset.x==='id'){xq={id:t.value,from:'',to:'',pick:{},by:''};return drawExport()}
  if(t.dataset.x==='from'||t.dataset.x==='to'){xq[t.dataset.x]=typed(t.value);if(xq[t.dataset.x])t.value=dmy(xq[t.dataset.x])}else if(t.dataset.x)xq[t.dataset.x]=t.value;else if(t.dataset.c)xq.pick[t.dataset.c]=[...xd.querySelectorAll(`[data-c="${t.dataset.c}"]:checked`)].map(i=>i.value);count()});
function download(){const s=xset(),r=xrows(),at=new Date(D.at),day=F.local(at),info=[['מה יוצא',s.name],['הנתונים נכונים ל',dmy(day)+' '+at.toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'})],['תקופה',xq.from||xq.to?`${xq.from?'מ-'+dmy(xq.from):''} ${xq.to?'עד '+dmy(xq.to):''}`.trim():'הכול'],
    ...s.dims.map(c=>[s.cols[c][0],(xq.pick[c]||[]).join(', ')||'הכול']),...(['days','months'].includes(xq.id)?[['שימו לב',D.payroll?'זו תחזית. היא כוללת שכר כסכום ממוצע אחד לחודש.':'זו תחזית לפני שכר.']]:[]),['לשימוש פנימי','הקובץ מכיל נתונים כספיים של החברה. הוא לא מוגן בהרשאות של הדשבורד.']];
  const b=XP.xlsx([{name:'נתונים',cols:s.cols,rows:r},{name:'סיכום',...XP.summary(s,r,xq.by===''||xq.by==='month'?xq.by:+xq.by),plain:true},{name:'על הייצוא',cols:[['פרט','t'],['ערך','t']],rows:info,plain:true}]);
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([b],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));a.download=`כלכלת החברה - ${s.name.replace(/[\\/:*?"<>|]/g,'')} - ${dmy(day).replaceAll('/','-')}.xlsx`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);xd.close()}
$('export').onclick=openExport;
$('refresh').onclick=()=>load&&run();
async function start(){
  if(window.DEMO){load=async()=>window.DEMO;return run()}
  const m=new msal.PublicClientApplication({auth:{clientId:C.clientId,authority:'https://login.microsoftonline.com/'+C.tenantId,redirectUri:C.redirectUri},cache:{cacheLocation:'localStorage'}}),login=()=>m.loginRedirect({scopes:C.scopes});
  try{await m.initialize();const r=await m.handleRedirectPromise();if(r?.account)m.setActiveAccount(r.account)}catch(e){return gate('הכניסה לא הצליחה: '+e.message,'כניסה עם Microsoft',login)}
  const a=m.getActiveAccount()||m.getAllAccounts()[0];if(!a)return gate('נכנסים עם חשבון ה-Microsoft של החברה.','כניסה עם Microsoft',login);m.setActiveAccount(a);$('who').textContent=a.name||a.username;
  load=async()=>{let k;try{k=(await m.acquireTokenSilent({scopes:C.scopes,account:a})).accessToken}catch(e){if(e instanceof msal.InteractionRequiredAuthError)await m.acquireTokenRedirect({scopes:C.scopes,account:a});throw e}
    const r=await fetch(`https://graph.microsoft.com/v1.0/drives/${C.driveId}/items/${C.itemId}/content`,{headers:{Authorization:'Bearer '+k},cache:'no-store'});
    if(!r.ok)throw new Error([403,404].includes(r.status)?'אין לך הרשאה לדשבורד הזה. אפשר לפנות למשרד.':'שגיאה מול Microsoft ('+r.status+')');const d=await r.json();if(d.schema!==1)throw new Error('קובץ הנתונים לא תקין');return d};
  await run()}
start().catch(e=>gate('הדף לא נטען: '+e.message,'לנסות שוב',()=>location.reload()));
