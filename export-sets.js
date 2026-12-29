/* What this dashboard can export. The window and the files are made by export.js */
const exportSets=(()=>{
const KIND={invoice:'חשבונית לקוח',stage:'שלב לחיוב',supplier:'ספקים',payroll:'שכר',fixed:'תשלום קבוע'},STATE={over:'חריגה מהתקציב',ahead:'העלויות מקדימות',ok:'תקין',fixed:'עלות ועוד אחוז קבוע'},PACE={act:'דורש טיפול',call:'להתקשר',ok:'בקצב הרגיל'};
/* the same colours as on the screens (D-012): 'up' green above zero, 'dn' red */
const key='ירוק: לטובתנו (נכנס, בפלוס, נשאר). אדום: דורש תשומת לב (יוצא, במינוס, באיחור, חריגה).',word=s=>s==='תקין'||s==='בקצב הרגיל'||s==='עתידי'?'up':['חריגה מהתקציב','העלויות מקדימות','דורש טיפול','להתקשר','התאריך עבר'].includes(s)?'dn':'';
/* D = the data, R = calc(D), nm = the project name of an order line */
return (D,R,nm)=>{const none='ללא',byNo=Object.fromEntries(D.projects.map(p=>[p.no,p.name])),sets={
  days:{name:'תזרים צפוי, כל התנועות',cols:[['תאריך','d'],['סוג','t'],['לקוח או פרויקט','t'],['פירוט','t'],['נכנס','n','up'],['יוצא','n','dn'],['יתרה אחרי התנועה','n','up']],when:0,dims:[1,2],sum:[4,5],
    rows:R.cash.ev.map(e=>[e.date,KIND[e.kind],e.who||none,e.what,e.in||null,e.out||null,e.bal])},
  months:{name:'תזרים צפוי לפי חודש',cols:[['חודש','m'],['פתיחה','n','up'],['נכנס','n','up'],['יוצא','n','dn'],['מזה שכר','n','dn'],['סגירה','n','up'],['היתרה הנמוכה ביותר','n','up'],['בתאריך','d']],when:0,dims:[],sum:[2,3,4],
    rows:R.cash.months.map(m=>[m.m,m.open,m.in,m.out,m.pay,m.end,m.low,m.lowDate])},
  past:{name:'נכנס מלקוחות ויצא לספקים, לפי חודש',cols:[['חודש','m'],['נכנס מלקוחות','n','up'],['יצא לספקים','n','dn']],when:0,dims:[],sum:[1,2],rows:Object.entries(D.flow).map(([m,v])=>[m,v[0],v[1]])},
  sales:{name:'מכירות לפי חודש',cols:[['חודש','m'],['הכנסות לפני מע"מ','n','up']],when:0,dims:[],sum:[1],rows:Object.entries(D.income).map(([m,v])=>[m,v])},
  projects:{name:'פרויקטים ותקציב',cols:[['מספר','t'],['פרויקט','t'],['קבוצה','t'],['שלב','t'],['מסירה','d',r=>r[4]&&r[4]<D.today?'dn':''],['מצב','t',r=>word(r[5])],['חוזה','n'],['חויב','n','up'],['נשאר לחייב','n'],['חויב באחוזים','p','up'],['תקציב עלויות (הערכה)','n'],['עלויות עד היום','n','dn'],['נוצל באחוזים','p','dn'],['נשאר בתקציב (הערכה)','n','up'],['הלקוח חייב, כולל מע"מ','n'],['תזרים אחרי הרווח','n','up'],['תקציב באודו','n'],['התקציב עודכן באודו','d'],['נשאר לפי התקציב באודו','n','up']],when:4,dims:[1,2,3,5],sum:[6,7,8,10,11,13,14,15],hide:[0,2,8,15],
    rows:R.P.map(p=>[p.no,p.name,p.group,p.stage,p.dl,STATE[p.state],p.contract,p.cr,p.rem,p.billed,p.fixed?null:p.budget,p.db,p.fixed?null:p.used,p.fixed?null:p.room,p.ar,p.after,p.odoo?.cost??null,p.odoo?.upd??null,p.oroom??null])},
  bill:{name:'שלבים שעוד לא חויבו',cols:[['פרויקט','t'],['הזמנה','t'],['שלב','t'],['תאריך צפוי','d'],['מצב','t',r=>word(r[4])],['סכום לפני מע"מ','n',r=>r[5]<0?'dn':word(r[4])]],when:3,dims:[0,4],sum:[5],
    rows:D.left.map(l=>[nm(l),l.order,l.what,l.date,!l.date?'בלי תאריך':l.date<D.today?'התאריך עבר':'עתידי',l.sum])},
  debts:{name:'חובות לקוחות, לפי חשבונית',cols:[['לקוח','t'],['פרויקט','t'],['חשבונית','t'],['תאריך חשבונית','d'],['מצב','t',r=>word(r[4])],['ימים מהחשבונית','i'],['ימי איחור','i','dn'],['סכום מקורי','n'],['פתוח','n',r=>r[6]>0?'dn':''],['על מה','t']],when:3,dims:[0,1,4],sum:[7,8],
    rows:R.C.flatMap(c=>c.inv.filter(i=>i.left>5).map(i=>[c.cust,byNo[i.no]||i.no||none,i.num,i.date,PACE[i.s],i.days,i.late,i.total,i.left,i.what]))}};for(const s of Object.values(sets))s.key=key;return sets}
})();
if(typeof module!=='undefined')module.exports=exportSets;
