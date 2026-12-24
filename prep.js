'use strict';
const Prep = (() => {
  const tabs={today:'Today',review:'Revision',dsa:'DSA',syllabus:'Syllabus',week:'Weekly report'};
  const subjects={
    DBMS:['Keys and relationships','Normalization','SQL joins and subqueries','Transactions and ACID','Indexes'],
    OS:['Processes and threads','CPU scheduling','Deadlocks','Memory and paging','Synchronization'],
    CN:['OSI and TCP/IP','TCP vs UDP','IP addressing and subnetting','DNS and HTTP','Routing'],
    OOPs:['Classes and objects','Encapsulation','Inheritance','Polymorphism','Abstraction']
  };
  const levels=['Easy','Medium','Hard'];
  const gaps=[1,2,4,7];
  let tab='today', week=0, filter='all', selectedDate='';
  function initial(){
    const items=[];
    for(const [subject,titles] of Object.entries(subjects)){
      titles.forEach((title,i)=>items.push({id:subject+i,kind:'syllabus',subject,title,level:'',notes:'',done:'',reviews:[]}));
    }
    return {goal:360,logs:[],items};
  }
  const data=()=>state.prep || initial();
  const validDate=s=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && dateKey(dateObj(s))===s;
  const minutes=n=>Number.isInteger(n)&&n>=1&&n<=1440;
  const name=s=>typeof s==='string'&&s.trim().length>0&&s.length<=140;
  function valid(p){
    if(p===undefined)return true;
    return !!(p&&minutes(p.goal)&&Array.isArray(p.logs)&&Array.isArray(p.items)&&
      p.logs.every(l=>l&&name(l.id)&&minutes(l.minutes)&&validDate(l.date)&&typeof l.title==='string')&&
      p.items.every(i=>i&&name(i.id)&&name(i.title)&&name(i.subject)&&typeof i.notes==='string'&&
        ['dsa','syllabus','review'].includes(i.kind)&&(i.kind!=='dsa'||levels.includes(i.level))&&
        (validDate(i.done)||(i.done===''&&i.kind!=='review'))&&Array.isArray(i.reviews)&&i.reviews.length<=4&&
        i.reviews.every((d,k)=>validDate(d)&&i.done&&d>(i.reviews[k-1]||i.done)))&&
      new Set([...p.logs,...p.items].map(x=>x.id)).size===p.logs.length+p.items.length);
  }
  const duration=m=>m>=60?Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':''):m+'m';
  const shift=(date,n)=>offsetDate(n,dateObj(date));
  const due=i=>!i.done||i.reviews.length>=4?'':shift(i.reviews.at(-1)||i.done,gaps[i.reviews.length]);
  const dueNow=i=>!!due(i)&&due(i)<=today();
  const pending=()=>data().items.filter(dueNow);
  const percent=(n,total)=>total?Math.round(100*n/total):0;
  const bar=(n,total)=>`<div class="prep-track"><i style="width:${Math.min(100,percent(n,total))}%"></i></div>`;
  function history(){
    const days=new Map();
    function day(date){
      if(!days.has(date))days.set(date,{focus:0,manual:0,tasks:0,dsa:0,topics:0,reviews:0,targets:0});
      return days.get(date);
    }
    for(const s of state.sessions)day(dateKey(new Date(s.at))).focus+=s.minutes;
    for(const t of doneTasks())if(!t.demo&&t.completedAt)day(dateKey(new Date(t.completedAt))).tasks++;
    for(const l of data().logs)day(l.date).manual+=l.minutes;
    for(const item of data().items){
      if(item.done)day(item.done)[item.kind==='dsa'?'dsa':'topics']++;
      for(const d of item.reviews)day(d).reviews++;
    }
    for(const target of targets())target.days.forEach((mark,i)=>{
      if(mark===1)day(shift(target.start,i)).targets++;
    });
    return date=>{
      const d=day(date),time=d.focus+d.manual;
      return {...d,date,time,activity:d.tasks+d.dsa+d.topics+d.reviews+d.targets+Math.ceil(time/30)};
    };
  }
  function summary(){
    const count=pending().length;
    const time=history()(today()).time;
    return `<button class="prep-summary" data-prep="${count?'review':'today'}"><strong>Placement prep</strong><span>Today · ${duration(time)} / ${duration(data().goal)}</span>${bar(time,data().goal)}<b>${count?count+' due for revision':'Open study plan'} ↗</b></button>`;
  }
  function goalCard(day){
    const goal=data().goal;
    return `<section class="panel prep-goal"><div class="panel-header"><h2>Study time today</h2><button class="text-btn" data-prep="goal">Edit goal</button></div>
      <div class="study-time">${duration(day.time)} <small>/ ${duration(goal)}</small></div>${bar(day.time,goal)}
      <p>${day.time>=goal?'Daily goal reached':duration(goal-day.time)+' remaining'} · ${duration(day.focus)} focus + ${duration(day.manual)} manual</p>
      <div class="prep-actions"><button class="primary" data-view="focus">Focus studio</button><button class="secondary" data-prep="log">+ Log study</button></div></section>`;
  }
  function heatmap(read){
    const end=today();
    const start=shift(end,-(dateObj(end).getDay()+6)%7-25*7);
    const cells=[];
    let streak=0,active=0;
    let cursor=read(end).activity?end:shift(end,-1);
    while(read(cursor).activity){streak++;cursor=shift(cursor,-1)}
    for(let n=0;n<182;n++){
      const date=shift(start,n);
      if(date>end)break;
      const d=read(date);
      if(d.activity)active++;
      const intensity=[1,3,6,10].filter(x=>d.activity>=x).length;
      const info=date+' · '+duration(d.time)+' · '+d.reviews+' reviews';
      cells.push(`<button data-prep="date" data-key="${date}" class="heat-cell heat-${intensity}" title="${info}" aria-label="${info}" aria-pressed="${selectedDate===date}"></button>`);
    }
    const selected=read(selectedDate||end);
    return `<section class="panel"><div class="panel-header"><h2>Consistency</h2><span class="pill">${streak} day streak</span></div>
      <p>${active} active days · Last 26 weeks · Monday to Sunday in each column</p>
      <div class="heat-scroll"><div class="heat-grid">${cells.join('')}</div></div>
      <div class="heat-legend"><span>${fmtDate(start)} – ${fmtDate(end)}</span> Less ${[0,1,2,3,4].map(i=>`<i class="heat-cell heat-${i}"></i>`).join('')} More</div>
      <p><strong>${selected.date}</strong> · ${duration(selected.time)} studied · ${selected.tasks} tasks · ${selected.dsa} problems · ${selected.topics} topics · ${selected.reviews} revisions · ${selected.targets} target check-ins</p>
      <details><summary>How activity is counted</summary><p>One point for each completed item, revision or successful target check-in, plus one per 30 minutes of study rounded up. Demo tasks are excluded. Darker greens in light mode and brighter greens in dark mode mean more activity.</p></details></section>`;
  }
  function dashboard(){
    const read=history(),items=pending();
    return `<div class="prep-split">${goalCard(read(today()))}
      <section class="panel"><div class="panel-header"><h2>Revision queue</h2><button class="text-btn" data-prep="review">View all ↗</button></div>
      <div class="study-time">${items.length} <small>due now</small></div>
      <p>${items.length?esc(items.sort((a,b)=>due(a).localeCompare(due(b)))[0].title)+' · due '+fmtDate(due(items[0])):'Learn a topic today and revisit it tomorrow.'}</p>
      <button class="secondary" data-prep="${items.length?'review':'new-review'}">${items.length?'Start revision':'+ Add topic'}</button></section></div>
      ${heatmap(read)}
      <section class="panel"><div class="panel-header"><h2>Manual study log</h2><button class="text-btn" data-prep="log">+ Log study</button></div>
      <p>Completed focus timers count automatically. Only log extra study here.</p>
      <div class="prep-list">${data().logs.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(l=>`<div class="prep-row"><div><strong>${esc(l.title||'Study')}</strong><small>${l.date} · ${duration(l.minutes)}</small></div>${actions(l.id,'log')}</div>`).join('')}</div></section>`;
  }
  function actions(id,edit='edit'){
    return `<button class="text-btn" data-prep="${edit}" data-key="${esc(id)}">Edit</button><button class="text-btn danger-btn" data-prep="remove" data-key="${esc(id)}">Delete</button>`;
  }
  function itemRow(i,review=false){
    const next=due(i),id=esc(i.id);
    const when=next?(next<today()?'Overdue · '+fmtDate(next):next===today()?'Due today':'Next · '+fmtDate(next)):'Revision complete';
    return `<div class="prep-row"><div><strong>${esc(i.title)}</strong><small>${esc(i.subject)}${i.kind==='dsa'?' · '+i.level:''}${i.done?' · '+when+' · '+i.reviews.length+'/4':''}</small>
      ${i.notes?`<details><summary>Notes</summary><p class="prep-notes">${esc(i.notes)}</p></details>`:''}</div>
      ${review?(dueNow(i)?`<button class="secondary" data-prep="revise" data-key="${id}">Reviewed ✓</button>`:
        i.reviews.at(-1)===today()?`<button class="text-btn" data-prep="undo-review" data-key="${id}">Undo review</button>`:''):
        `<button class="filter ${i.done?'active':''}" data-prep="toggle" data-key="${id}" aria-pressed="${!!i.done}">${i.done?'✓ Done':i.kind==='dsa'?'Mark solved':'Complete'}</button>`}
      ${actions(id)}</div>`;
  }
  function revision(){
    const items=data().items.filter(i=>i.done).sort((a,b)=>(due(a)||'z').localeCompare(due(b)||'z'));
    const ready=items.filter(dueNow),later=items.filter(i=>due(i)>today()),done=items.filter(i=>!due(i));
    return `<section class="panel"><div class="panel-header"><h2>Smart revision</h2><button class="primary" data-prep="new-review">+ Add topic</button></div>
      <p>Review on days 1, 3, 7 and 14. A late review shifts the next one to keep the spacing. Completed syllabus topics and DSA problems join automatically.</p>
      ${[['Due now',ready],['Upcoming',later],['Finished',done]].map(([title,group])=>`<h3>${title} · ${group.length}</h3>${group.length?group.map(i=>itemRow(i,true)).join(''):'<p>No items here yet.</p>'}`).join('')}</section>`;
  }
  function tracker(kind){
    const dsa=kind==='dsa';
    const all=data().items.filter(i=>i.kind===kind);
    const filtered=all.filter(i=>filter==='all'||i.level===filter);
    const groups=[...new Set(filtered.map(i=>i.subject))];
    const complete=all.filter(i=>i.done).length;
    return `<section class="panel"><div class="panel-header"><h2>${dsa?'DSA problems':'Syllabus'}</h2><button class="primary" data-prep="new-${kind}">+ Add ${dsa?'problem':'topic'}</button></div>
      <p>${complete} / ${all.length} completed · ${percent(complete,all.length)}%</p>${bar(complete,all.length)}
      ${dsa?`<div class="prep-actions">${['all',...levels].map(l=>`<button class="filter ${filter===l?'active':''}" data-prep="filter" data-key="${l}">${l==='all'?'All':l} · ${all.filter(i=>l==='all'||i.level===l).length}</button>`).join('')}</div>`:'<p>Start with the suggested topics or add your own subjects.</p>'}</section>
      ${groups.map(g=>{
        const items=filtered.filter(i=>i.subject===g),n=items.filter(i=>i.done).length;
        return `<section class="panel"><div class="panel-header"><h2>${esc(g)}</h2><span class="pill">${n}/${items.length} · ${percent(n,items.length)}%</span></div>${bar(n,items.length)}${items.map(i=>itemRow(i)).join('')}</section>`;
      }).join('')||'<p>No items in this view. Add one to start tracking.</p>'}`;
  }
  function report(){
    const read=history(),goal=data().goal;
    const period=w=>Array.from({length:7},(_,i)=>read(offsetDate(i-6-w*7)));
    const days=period(week),prev=period(week+1);
    const sum=(rows,k)=>rows.reduce((n,d)=>n+d[k],0);
    const count=(rows,test)=>rows.filter(test).length;
    const metrics=[
      ['Study time',rows=>sum(rows,'time'),duration],
      ['Active days',rows=>count(rows,d=>d.activity>0)],
      ['Days meeting current goal',rows=>count(rows,d=>d.time>=goal)],
      ['Tasks completed',rows=>sum(rows,'tasks')],
      ['DSA solved',rows=>sum(rows,'dsa')],
      ['Topics learned',rows=>sum(rows,'topics')],
      ['Revisions',rows=>sum(rows,'reviews')],
      ['Target check-ins',rows=>sum(rows,'targets')]
    ];
    const max=Math.max(goal,...days.map(d=>d.time));
    const weakest=data().items.filter(i=>i.kind==='syllabus'&&!i.done).reduce((map,i)=>map.set(i.subject,(map.get(i.subject)||0)+1),new Map());
    const gap=[...weakest].sort((a,b)=>b[1]-a[1])[0];
    return `<section class="panel"><div class="panel-header"><h2>${fmtDate(days[0].date)} – ${fmtDate(days[6].date)}</h2>
      <div class="prep-actions"><button class="secondary" data-prep="older">← Earlier</button><button class="secondary" data-prep="newer" ${week?'':'disabled'}>Later →</button></div></div>
      <p>Compared with ${fmtDate(prev[0].date)} – ${fmtDate(prev[6].date)} · Goal ${duration(goal)} per day</p>
      <div class="prep-report"><b>Metric</b><b>7 days</b><b>Previous</b><b>Change</b>
      ${metrics.map(([title,get,fmt=String])=>{
        const now=get(days),past=get(prev),delta=now-past;
        return `<span>${title}</span><strong>${fmt(now)}</strong><span>${fmt(past)}</span><span class="${delta<0?'decline':delta?'gain':''}">${delta?(delta>0?'+':'−')+fmt(Math.abs(delta)):'—'}</span>`;
      }).join('')}</div></section>
      <section class="panel"><h2>Daily study time</h2>${days.map(d=>`<div class="study-row"><span>${fmtDate(d.date)}</span>${bar(d.time,max)}<strong>${duration(d.time)}</strong></div>`).join('')}</section>
      <section class="panel"><h2>Next steps</h2><p>${pending().length} revisions due now. ${gap?esc(gap[0])+' has the most unfinished syllabus topics ('+gap[1]+').':'No unfinished syllabus topics.'}</p><button class="text-btn" data-prep="review">Open revision queue ↗</button></section>`;
  }
  function page(){
    const panels={today:dashboard,review:revision,dsa:()=>tracker('dsa'),syllabus:()=>tracker('syllabus'),week:report};
    return header('Placement prep','Plan your study, practise and revisit what you learned.')+
      `<div class="prep"><div class="prep-tabs">${Object.entries(tabs).map(([key,title])=>`<button class="filter ${tab===key?'active':''}" data-prep="${key}" aria-pressed="${tab===key}">${title}${key==='review'?' · '+pending().length:''}</button>`).join('')}</div>${panels[tab]()}</div>`;
  }
  function commit(p,message){
    if(!valid(p)){toast('Please check your entries.');return}
    state.prep=p;
    save();
    if(!modal.hidden)closeModal();
    render();
    if(message)toast(message);
  }
  function form(title,fields,apply){
    openModal(modalHead(title)+`<form id="prepForm" class="form">${fields}<div class="modal-actions"><button type="button" class="secondary" data-close>Cancel</button><button class="primary" type="submit">Save</button></div></form>`);
    $('#prepForm').onsubmit=e=>{
      e.preventDefault();
      apply(Object.fromEntries(new FormData(e.target)));
    };
  }
  function editor(p,kind,item){
    const dsa=kind==='dsa',review=kind==='review';
    const label=dsa?'problem':'topic';
    const options=dsa?['Arrays','Strings','Linked lists','Trees','Graphs','Dynamic programming','Sorting','Binary search','Stacks and queues']:Object.keys(subjects);
    const date=item?.done||(review?today():'');
    form((item?'Edit ':'Add ')+label,`
      <label>${dsa?'Problem name':'Topic'}<input required maxlength="140" name="title" value="${esc(item?.title)}"></label>
      <label>${dsa?'DSA topic':'Subject'}<input required name="subject" maxlength="60" list="prepSubjects" placeholder="Choose or type your own" value="${esc(item?.subject)}"></label>
      <datalist id="prepSubjects">${options.map(o=>`<option value="${o}"></option>`).join('')}</datalist>
      ${dsa?`<label>Difficulty<select name="level">${levels.map(l=>`<option ${(item?.level||filter)===l?'selected':''}>${l}</option>`).join('')}</select></label>`:''}
      <label>${dsa?'Solved':'Learned'} on ${review?'':'(leave blank if pending)'}<input type="date" name="done" max="${today()}" value="${date}" ${review?'required':''}></label>
      <label>Notes or problem link<textarea name="notes" maxlength="1500" rows="3">${esc(item?.notes)}</textarea></label>`,v=>{
      if(!v.title.trim()||!v.subject.trim())return toast('Enter a name and subject.');
      const next={id:item?.id||uid(),title:v.title.trim(),subject:v.subject.trim(),notes:v.notes.trim(),kind,level:v.level||'',done:v.done,reviews:item?.done===v.done?item.reviews:[]};
      const apply=()=>{
        if(item)Object.assign(item,next);
        else p.items.push(next);
        if(dsa)filter='all';
        commit(p,'Saved');
      };
      if(item?.reviews.length&&item.done!==v.done)confirmModal('Restart revision?','Changing this date clears the previous review history for this item.',apply);
      else apply();
    });
  }
  function action(key,id){
    if(Object.hasOwn(tabs,key)){
      tab=key;week=0;filter='all';selectedDate='';
      navigate('prep');return;
    }
    if(key==='filter'){filter=id;render();return}
    if(key==='date'){
      const scroll=$('.heat-scroll').scrollLeft;
      selectedDate=id;
      render();
      $('.heat-scroll').scrollLeft=scroll;
      return;
    }
    if(key==='older'||key==='newer'){week=Math.max(0,week+(key==='older'?1:-1));render();return}
    const p=structuredClone(data());
    const item=p.items.find(i=>i.id===id),log=p.logs.find(l=>l.id===id);
    if(key.startsWith('new-'))return editor(p,key.slice(4));
    if(key==='edit'&&item)return editor(p,item.kind,item);
    if(key==='goal'){
      form('Daily study goal',`<div class="form-row"><label>Hours<input type="number" name="hours" min="0" max="24" required value="${Math.floor(p.goal/60)}"></label><label>Minutes<input type="number" name="minutes" min="0" max="59" required value="${p.goal%60}"></label></div>`,v=>{
        const n=Number(v.hours)*60+Number(v.minutes);
        if(!minutes(n))return toast('Choose between 1 minute and 24 hours.');
        p.goal=n;commit(p);
      });return;
    }
    if(key==='log'){
      form('Log study time',`<label>Subject or activity<input name="title" maxlength="100" value="${esc(log?.title)}"></label>
        <label>Study date<input type="date" name="date" required max="${today()}" value="${log?.date||today()}"></label>
        <label>Minutes outside Focus Studio<input type="number" required name="minutes" min="1" max="1440" value="${log?.minutes||30}"></label>`,v=>{
        const n=Number(v.minutes);
        if(history()(v.date).time+n-(log?.date===v.date?log.minutes:0)>1440)return toast('Study time exceeds 24 hours for this date.');
        const entry={title:v.title.trim(),minutes:n,date:v.date,id:log?.id||uid()};
        if(log)Object.assign(log,entry);else p.logs.push(entry);
        commit(p);
      });return;
    }
    if(key==='remove'&&(item||log)){
      confirmModal('Delete entry?','This removes the entry and its history from your reports.',()=>{
        p.items=p.items.filter(i=>i.id!==id);
        p.logs=p.logs.filter(l=>l.id!==id);
        commit(p);
      });return;
    }
    if(!item)return;
    if(key==='undo-review'&&item.reviews.at(-1)===today()){
      item.reviews.pop();
      commit(p,'Review undone');
      return;
    }
    if(key==='toggle'){
      const apply=()=>{item.done=item.done?'':today();item.reviews=[];commit(p,item.done?'Revision scheduled for tomorrow':'Marked pending')};
      if(item.reviews.length)confirmModal('Mark pending?','This will clear the review history for this item.',apply);
      else apply();
    }
    if(key==='revise'&&dueNow(item)){
      item.reviews.push(today());
      commit(p,due(item)?'Next revision on '+fmtDate(due(item)):'All four revisions completed');
    }
  }
  return {page,summary,action,valid,due,history,initial};
})();

