/* What can be exported, filtering, grouping, and a small .xlsx writer (no library). No page code here, so tests/export.test.js can check it.
   A column is [title, type]: t text, n sum, p percent, d date (YYYY-MM-DD), m month (YYYY-MM). dims: the columns that one can filter and group by. */
(function(root){
const MON=['ינואר','פברואר','מרץ','אפריל','מאי','יוני','יולי','אוגוסט','ספטמבר','אוקטובר','נובמבר','דצמבר'],month=m=>m?MON[+m.slice(5,7)-1]+' '+m.slice(0,4):'בלי תאריך',none='ללא';
const KIND={invoice:'חשבונית לקוח',stage:'שלב לחיוב',supplier:'ספקים',payroll:'שכר',fixed:'תשלום קבוע'},STATE={over:'חריגה מהתקציב',ahead:'העלויות מקדימות',ok:'תקין',fixed:'עלות ועוד אחוז קבוע'},PACE={act:'דורש טיפול',call:'להתקשר',ok:'בקצב הרגיל'};

/* D = the data, R = calc(D), nm = the project name of an order line, tx = tidies the dates inside a text */
function sets(D,R,nm,tx){const byNo=Object.fromEntries(D.projects.map(p=>[p.no,p.name]));return {
  days:{name:'תזרים צפוי, כל התנועות',cols:[['תאריך','d'],['סוג','t'],['לקוח או פרויקט','t'],['פירוט','t'],['נכנס','n'],['יוצא','n'],['יתרה אחרי התנועה','n']],when:0,dims:[1,2],sum:[4,5],
    rows:R.cash.ev.map(e=>[e.date,KIND[e.kind],e.who||none,tx(e.what),e.in||null,e.out||null,e.bal])},
  months:{name:'תזרים צפוי לפי חודש',cols:[['חודש','m'],['פתיחה','n'],['נכנס','n'],['יוצא','n'],['מזה שכר','n'],['סגירה','n'],['היתרה הנמוכה ביותר','n'],['בתאריך','d']],when:0,dims:[],sum:[2,3,4],
    rows:R.cash.months.map(m=>[m.m,m.open,m.in,m.out,m.pay,m.end,m.low,m.lowDate])},
  past:{name:'נכנס מלקוחות ויצא לספקים, לפי חודש',cols:[['חודש','m'],['נכנס מלקוחות','n'],['יצא לספקים','n']],when:0,dims:[],sum:[1,2],rows:Object.entries(D.flow).map(([m,v])=>[m,v[0],v[1]])},
  sales:{name:'מכירות לפי חודש',cols:[['חודש','m'],['הכנסות לפני מע"מ','n']],when:0,dims:[],sum:[1],rows:Object.entries(D.income).map(([m,v])=>[m,v])},
  projects:{name:'פרויקטים ותקציב',cols:[['מספר','t'],['פרויקט','t'],['קבוצה','t'],['שלב','t'],['מסירה','d'],['מצב','t'],['חוזה','n'],['חויב','n'],['נשאר לחייב','n'],['חויב באחוזים','p'],['תקציב עלויות','n'],['עלויות עד היום','n'],['נוצל באחוזים','p'],['נשאר בתקציב','n'],['הלקוח חייב, כולל מע"מ','n'],['תזרים אחרי הרווח','n']],when:4,dims:[1,2,3,5],sum:[6,7,8,10,11,13,14,15],
    rows:R.P.map(p=>[p.no,p.name,p.group,p.stage,p.dl,STATE[p.state],p.contract,p.cr,p.rem,p.billed,p.fixed?null:p.budget,p.db,p.fixed?null:p.used,p.fixed?null:p.room,p.ar,p.after])},
  bill:{name:'שלבים שעוד לא חויבו',cols:[['פרויקט','t'],['הזמנה','t'],['שלב','t'],['תאריך צפוי','d'],['מצב','t'],['סכום לפני מע"מ','n']],when:3,dims:[0,4],sum:[5],
    rows:D.left.map(l=>[nm(l),l.order,tx(l.what),l.date,!l.date?'בלי תאריך':l.date<D.today?'התאריך עבר':'עתידי',l.sum])},
  debts:{name:'חובות לקוחות, לפי חשבונית',cols:[['לקוח','t'],['פרויקט','t'],['חשבונית','t'],['תאריך חשבונית','d'],['מצב','t'],['ימים מהחשבונית','i'],['ימי איחור','i'],['סכום מקורי','n'],['פתוח','n'],['על מה','t']],when:3,dims:[0,1,4],sum:[7,8],
    rows:R.C.flatMap(c=>c.inv.filter(i=>i.left>5).map(i=>[c.cust,byNo[i.no]||i.no||none,i.num,i.date,PACE[i.s],i.days,i.late,i.total,i.left,tx(i.what)]))}}}

/* f = {from, to, pick:{column:[values]}}. With a period chosen, a row without a date is left out */
function filter(set,f={}){const t=set.cols[set.when]?.[1];return set.rows.filter(r=>{const v=r[set.when];
  if(f.from&&(!v||(t==='m'?v<f.from.slice(0,7):v<f.from)))return false;if(f.to&&(!v||(t==='m'?v>f.to.slice(0,7):v>f.to)))return false;
  return Object.entries(f.pick||{}).every(([c,vals])=>!vals.length||vals.includes(r[c]))})}
const total=(set,rows)=>set.sum.map(c=>rows.reduce((s,r)=>s+(r[c]||0),0));
/* by: a column to group by, or 'month' for the month of the date */
function summary(set,rows,by){const cols=[[by==='month'?'חודש':by===''||by==null?'':set.cols[by][0],by==='month'?'m':'t'],['שורות','i'],...set.sum.map(c=>set.cols[c])],g=new Map();
  if(by!==''&&by!=null)for(const r of rows){const k=by==='month'?(r[set.when]||'').slice(0,7):r[by];if(!g.has(k))g.set(k,[]);g.get(k).push(r)}
  const keys=[...g.keys()].sort((a,b)=>by==='month'?(a||'9')<(b||'9')?-1:1:String(a).localeCompare(String(b),'he'));
  return {cols,rows:keys.map(k=>[k,g.get(k).length,...total(set,g.get(k))]),foot:['סה"כ',rows.length,...total(set,rows)]}}

const enc=new TextEncoder(),X=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const col=i=>i<26?String.fromCharCode(65+i):col(Math.floor(i/26)-1)+String.fromCharCode(65+i%26),serial=d=>Math.round(Date.parse(d+'T00:00Z')/864e5)+25569;
const ST={t:0,n:2,d:3,p:4,i:5},BOLD={t:6,n:7,d:6,p:6,i:8,m:6};
/* text is always written as text (inlineStr), so nothing that came from Odoo can run as a formula */
function cell(ref,v,t,bold){const st=bold?BOLD[t]:ST[t]??0;if(v==null||v==='')return t==='m'?cell(ref,month(''),'t',bold):bold?`<c r="${ref}" s="${st}"/>`:'';
  if((t==='n'||t==='p'||t==='i')&&typeof v==='number')return `<c r="${ref}" s="${st}"><v>${t==='p'?Math.round(v*1e4)/1e4:Math.round(v*100)/100}</v></c>`;
  if(t==='d'&&/^\d{4}-/.test(v))return `<c r="${ref}" s="${st}"><v>${serial(v)}</v></c>`;
  return `<c r="${ref}" t="inlineStr" s="${bold?6:0}"><is><t xml:space="preserve">${X(t==='m'&&/^\d{4}-/.test(v)?month(v):v)}</t></is></c>`}
function sheet(s){const n=s.cols.length,all=[...s.rows,...(s.foot?[s.foot]:[])],w=s.cols.map(([h,t],i)=>Math.min(60,Math.max(h.length+4,t==='n'?14:t==='d'?12:t==='m'?14:8,...all.map(r=>['t'].includes(t)?String(r[i]??'').length+2:0))));
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${w.map((x,i)=>`<col min="${i+1}" max="${i+1}" width="${x}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${s.cols.map(([h],i)=>`<c r="${col(i)}1" t="inlineStr" s="1"><is><t>${X(h)}</t></is></c>`).join('')}</row>${all.map((r,k)=>`<row r="${k+2}">${r.map((v,i)=>cell(col(i)+(k+2),v,s.foot&&k===all.length-1&&i===0?'t':s.cols[i][1],s.foot&&k===all.length-1)).join('')}</row>`).join('')}</sheetData>${s.rows.length&&!s.plain?`<autoFilter ref="A1:${col(n-1)}${s.rows.length+1}"/>`:''}</worksheet>`}
const T=[...Array(256)].map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0}),crc=b=>{let c=~0;for(const x of b)c=T[(c^x)&255]^c>>>8;return ~c>>>0};
function zip(files){const out=[],dir=[];let at=0;const le=(...p)=>Uint8Array.from(p.flatMap(([v,n])=>[...Array(n)].map((_,i)=>v>>>8*i&255)));
  for(const [name,text] of files){const f=enc.encode(name),b=enc.encode(text),h=[[20,2],[0x800,2],[0,2],[0,2],[0x21,2],[crc(b),4],[b.length,4],[b.length,4],[f.length,2],[0,2]];
    out.push(le([0x04034b50,4],...h),f,b);dir.push(le([0x02014b50,4],[20,2],...h,[0,2],[0,2],[0,2],[0,4],[at,4]),f);at+=30+f.length+b.length}
  const size=dir.reduce((s,x)=>s+x.length,0),all=[...out,...dir,le([0x06054b50,4],[0,4],[files.length,2],[files.length,2],[size,4],[at,4],[0,2])],r=new Uint8Array(at+size+22);let p=0;for(const x of all){r.set(x,p);p+=x.length}return r}
/* sheets: [{name, cols, rows, foot}] -> the bytes of an .xlsx file, right to left */
function xlsx(sheets){const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',M='http://schemas.openxmlformats.org/spreadsheetml/2006/main',O='http://schemas.openxmlformats.org/officeDocument/2006/relationships',N='application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const xf=(num,font,fill)=>`<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/>`;
  return zip([['[Content_Types].xml',`${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${N}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${N}styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="${N}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels',`${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${O}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml',`${H}<workbook xmlns="${M}" xmlns:r="${O}"><sheets>${sheets.map((s,i)=>`<sheet name="${X(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels',`${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${O}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="${O}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',`${H}<styleSheet xmlns="${M}"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0;[Red]\\-#,##0"/><numFmt numFmtId="165" formatCode="dd\\/mm\\/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1ECE5"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="9">${xf(0,0,0)}${xf(0,1,2)}${xf(164,0,0)}${xf(165,0,0)}${xf(9,0,0)}${xf(1,0,0)}${xf(0,1,2)}${xf(164,1,2)}${xf(1,1,2)}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map((s,i)=>[`xl/worksheets/sheet${i+1}.xml`,sheet(s)])])}
const E={sets,filter,summary,xlsx,month};if(typeof module!=='undefined')module.exports=E;else root.XP=E;
})(globalThis);
