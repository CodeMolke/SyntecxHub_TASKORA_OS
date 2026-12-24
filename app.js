'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const offsetDate=(n,d=new Date())=>{let x=new Date(d);x.setDate(x.getDate()+n);return dateKey(x)};
const fmtDate=s=>s?new Date(s+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'}):'No deadline';
const dateObj=s=>new Date(s+'T12:00:00');
const categories=[{id:'career',name:'Career',color:'#b7f76a'},{id:'study',name:'Study',color:'#c9a8fa'},{id:'personal',name:'Personal',color:'#f1be79'},{id:'projects',name:'Projects',color:'#9cc2ed'}];
const colors=['#b7f76a','#c9a8fa','#f1be79','#9cc2ed','#f3a1af','#76d7bd','#f09778'];
const priorities={high:['High','#f3a1af'],medium:['Medium','#f1be79'],low:['Low','#9cc2ed']};
const statuses={todo:'To do',progress:'In progress',done:'Completed'};
const seed=()=>({version:1,theme:'dark',name:'Shubham',categories:structuredClone(categories),sessions:[],tasks:[
 {title:'Solve 3 DSA problems',category:'career',priority:'high',due:offsetDate(0),status:'progress',notes:'Practice without looking at solutions first.',subtasks:[{title:'Arrays',done:true},{title:'Sliding window',done:false},{title:'Two pointers',done:false}]},
 {title:'Build internship dashboard',category:'projects',priority:'high',due:offsetDate(0),status:'todo',notes:'Implement the responsive task interface.'},
 {title:'Review Java OOP notes',category:'study',priority:'medium',due:offsetDate(0),status:'done',completedAt:Date.now()-3600000},
 {title:'Read and journal',category:'personal',priority:'low',due:offsetDate(0),status:'todo'},
 {title:'Practice aptitude mock test',category:'career',priority:'medium',due:offsetDate(1),status:'todo'},
 {title:'Update project README',category:'projects',priority:'low',due:offsetDate(2),status:'done',completedAt:Date.now()-86400000},
 {title:'Plan next study sprint',category:'study',priority:'medium',due:offsetDate(3),status:'todo'},
 {title:'Organize study resources',category:'study',priority:'low',due:offsetDate(-1),status:'done',completedAt:Date.now()-2*86400000}
].map(t=>({id:uid(),createdAt:Date.now(),notes:'',subtasks:[],demo:true,...t})),timer:{mode:'focus',remaining:1500,total:1500,end:null,taskId:''}});
const STORE='taskora.workspace.v1';
function load(){try{let raw=localStorage.getItem(STORE);if(raw){const v=JSON.parse(raw);if(validData(v))return v;}}catch(e){console.warn(e)}return seed()}
function validData(v){return v&&Prep.valid(v.prep)&&validTargets(v)&&Array.isArray(v.tasks)&&Array.isArray(v.categories)&&Array.isArray(v.sessions)&&v.timer&&typeof v.name==='string'&&v.tasks.every(t=>typeof t.id==='string'&&typeof t.title==='string'&&typeof t.notes==='string'&&typeof t.category==='string'&&typeof t.due==='string'&&(!t.due||/^\d{4}-\d{2}-\d{2}$/.test(t.due))&&Number.isFinite(t.createdAt)&&Object.hasOwn(statuses,t.status)&&Object.hasOwn(priorities,t.priority)&&Array.isArray(t.subtasks)&&t.subtasks.every(s=>s&&typeof s.title==='string'&&typeof s.done==='boolean'))&&v.categories.every(c=>typeof c.id==='string'&&typeof c.name==='string'&&/^#[0-9a-f]{6}$/i.test(c.color))&&v.sessions.every(s=>Number.isFinite(s.minutes)&&Number.isFinite(s.at))&&['focus','short','long'].includes(v.timer.mode)&&Number.isFinite(v.timer.remaining)&&Number.isFinite(v.timer.total)&&v.timer.total>0&&(v.timer.end===null||Number.isFinite(v.timer.end))&&typeof v.timer.taskId==='string'}
if(typeof Prep==='undefined')throw new Error('Preparation module failed to load. Refresh TASKORA.');
let state=load(),view='overview',categoryFilter='',statusFilter='all',priorityFilter='all',query='',sortBy='date',month=new Date(),selectedDate=dateKey(),lastFocus=null,dragged=null;
const content=$('#content'),modal=$('#modal');
let sync=null;
function save(){if(sync)return sync.save();try{localStorage.setItem(STORE,JSON.stringify(state));return true}catch{toast('Storage is unavailable. Export a backup to keep your changes.');return false}}
const cat=id=>state.categories.find(c=>c.id===id)||{name:'Uncategorized',color:'#94a49b'};
const task=id=>state.tasks.find(t=>t.id===id);
const activeTasks=()=>state.tasks.filter(t=>t.status!=='done');
const doneTasks=()=>state.tasks.filter(t=>t.status==='done');
const today=()=>dateKey();
const isOverdue=t=>t.status!=='done'&&t.due&&t.due<today();
function toast(message,action,handler){const el=document.createElement('div');el.className='toast';el.innerHTML='<span style="color:var(--accent)">✦</span><span>'+esc(message)+'</span>';if(action){const b=document.createElement('button');b.textContent=action;b.onclick=()=>{handler();el.remove()};el.append(b)}$('#toasts').append(el);setTimeout(()=>el.remove(),4500)}
function navigate(next,category=''){view=next;categoryFilter=category;statusFilter='all';priorityFilter='all';query='';sortBy='date';render();closeMenu();window.scrollTo({top:0,behavior:'instant'})}
function applyTheme(){document.body.classList.toggle('light',state.theme==='light');$('#themeText').textContent=state.theme==='light'?'Dark mode':'Light mode'}
function renderNav(){
 $('.avatar').textContent=state.name.charAt(0).toUpperCase();
 $$('.nav[data-view]').forEach(b=>b.setAttribute('aria-current',b.dataset.view===view&&!categoryFilter?'page':'false'));
 $('#taskCount').textContent=activeTasks().length;
 $('#categoryNav').innerHTML=state.categories.map(c=>'<button class="nav '+(view==='tasks'&&categoryFilter===c.id?'active':'')+'" data-collection="'+esc(c.id)+'"><span class="cat-dot" style="--c:'+c.color+'"></span>'+esc(c.name)+'<span class="nav-count">'+activeTasks().filter(t=>t.category===c.id).length+'</span></button>').join('');
 $$('.nav[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view&&!categoryFilter));
 $('#crumb').textContent=categoryFilter?cat(categoryFilter).name:({overview:'Overview',prep:'Placement prep',targets:'Targets',tasks:'All tasks',board:'Kanban board',calendar:'Calendar',focus:'Focus studio',analytics:'Analytics',settings:'Settings'}[view]||view);
}
function header(title,subtitle,extra='',eyebrow=''){return '<div class="page-head"><div>'+(eyebrow?'<div class="eyebrow">'+esc(eyebrow)+'</div>':'')+'<h1>'+esc(title)+'</h1><p>'+esc(subtitle)+'</p></div>'+extra+'</div>'}
function stat(label,num,caption,icon,color){return '<article class="stat"><div class="stat-top">'+esc(label)+'<span class="stat-icon" style="--c:'+color+'">'+icon+'</span></div><strong>'+num+'</strong><small>'+esc(caption)+'</small></article>'}
function tag(t){let c=cat(t.category);return '<span class="tag" style="--c:'+c.color+'">'+esc(c.name)+'</span>'}
function prio(t){let p=priorities[t.priority]||priorities.medium;return '<span class="priority" style="--c:'+p[1]+'">'+p[0]+'</span>'}
function taskRow(t){const sub=t.subtasks.length?' · '+t.subtasks.filter(s=>s.done).length+'/'+t.subtasks.length+' steps':'';return '<div class="task-row"><button class="check '+(t.status==='done'?'checked':'')+'" data-toggle="'+esc(t.id)+'" aria-label="'+(t.status==='done'?'Mark incomplete':'Complete task')+'">✓</button><div class="task-main" role="button" tabindex="0" data-edit="'+esc(t.id)+'"><div class="task-title '+(t.status==='done'?'done':'')+'">'+esc(t.title)+'</div><div class="task-meta">'+tag(t)+'<span '+(isOverdue(t)?'style="color:var(--pink)"':'')+'>'+esc(isOverdue(t)?'Overdue · '+fmtDate(t.due):t.due===today()?'Today':fmtDate(t.due))+esc(sub)+'</span></div></div>'+prio(t)+'<div class="row-actions"><button data-edit="'+esc(t.id)+'" aria-label="Edit task" title="Edit task">✎</button><button class="danger" data-delete="'+esc(t.id)+'" aria-label="Delete task" title="Delete task">×</button></div></div>'}
function empty(message='No tasks here',note='Add a task to get started.'){return '<div class="empty"><div class="empty-symbol">✧</div><strong>'+esc(message)+'</strong>'+esc(note)+'</div>'}
function list(tasks){return tasks.length?'<div class="task-list">'+tasks.map(taskRow).join('')+'</div>':empty()}
function weekData(){return Array.from({length:7},(_,i)=>{const d=offsetDate(i-6);return {label:dateObj(d).toLocaleDateString(undefined,{weekday:'short'}).slice(0,2),count:doneTasks().filter(t=>t.completedAt&&dateKey(new Date(t.completedAt))===d).length}})}
function chart(big=false){let data=weekData(),max=Math.max(1,...data.map(d=>d.count));return '<div class="chart '+(big?'analytics-chart':'')+'" aria-label="Tasks completed over the last seven days">'+data.map((d,i)=>'<div class="chart-col"><b>'+d.count+'</b><div class="bar '+(i===6?'active':'')+'" style="height:'+Math.max(3,d.count/max*58)+'%" title="'+d.count+' completed" aria-label="'+d.count+' completed"></div><span>'+d.label+'</span></div>').join('')+'</div>'}
function overview(){let all=state.tasks.length,done=doneTasks().length,pct=all?Math.round(done/all*100):0,open=activeTasks(),todayOpen=open.filter(t=>t.due===today()),overdue=open.filter(isOverdue),mins=state.sessions.reduce((s,x)=>s+x.minutes,0);let hour=new Date().getHours(),greeting=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
 return header(greeting+', '+state.name+'.','','<div class="date-label">▦ &nbsp;'+esc(new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}))+'</div>')+homeCountdown()+
 '<section class="hero" data-progress="'+(pct/100)+'">'+landscape()+'<div class="hero-copy"><div class="eyebrow">Daily brief</div><h2>'+(todayOpen.length?todayOpen.length+(todayOpen.length===1?' task':' tasks')+' due today':'Nothing due today')+'</h2><p>'+done+' of '+all+' tasks completed'+(overdue.length?' &middot; '+overdue.length+' overdue':'')+'</p><button class="primary" data-view="focus"><svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5a8 8 0 1 0 .01 0M10 2h4M18 7l2-2M12 13l3-4"/></svg> Open focus studio</button></div></section>'+
 '<div class="stats home-stats">'+stat('Open tasks',open.length,'Ready to tackle','☷','#b7f76a')+stat('Due today',todayOpen.length,'On your agenda','◷','#f1be79')+stat('Completed',done,pct+'% of all tasks','✓','#c9a8fa')+stat('Focus time',mins+'m','Recorded sessions','◎','#9cc2ed')+'</div>'+
 Prep.summary()+
 '<div class="dashboard-grid"><section class="panel"><div class="panel-header"><h2>Up next</h2><button class="text-btn" data-view="tasks">All tasks ↗</button></div><p class="section-caption">'+(overdue.length?overdue.length+' overdue · ':'')+'Prioritized by deadline</p>'+list(open.slice().sort(compareTasks).slice(0,6))+'</section><div><section class="panel"><div class="panel-header"><h3>Weekly activity</h3><span class="pill">7 days</span></div>'+chart()+'<button class="text-btn" data-view="analytics">View analytics ↗</button></section><section class="panel focus-mini"><div class="panel-header"><h3>'+timerLabel(state.timer)+'</h3><span class="tag" style="--c:#c9a8fa">'+timerStatus(state.timer)+'</span></div><div class="mini-timer timer-display">'+timeText(timerRemaining())+'</div><button class="secondary full" data-view="focus">Open focus studio →</button></section></div></div>'+challengePanel()+(state.tasks.some(t=>t.demo)?'<div class="demo-note">Sample tasks included<button class="text-btn" data-view="settings">Manage samples</button></div>':'');
}
function compareTasks(a,b){let rank={high:0,medium:1,low:2};return (a.due||'9999').localeCompare(b.due||'9999')||rank[a.priority]-rank[b.priority]||b.createdAt-a.createdAt}
function filtered(){let items=state.tasks.filter(t=>(!categoryFilter||t.category===categoryFilter)&&(statusFilter==='all'||t.status===statusFilter)&&(priorityFilter==='all'||t.priority===priorityFilter)&&(!query||[t.title,t.notes,cat(t.category).name].join(' ').toLowerCase().includes(query.toLowerCase())));let rank={high:0,medium:1,low:2};return items.sort(sortBy==='priority'?(a,b)=>rank[a.priority]-rank[b.priority]||compareTasks(a,b):sortBy==='newest'?(a,b)=>b.createdAt-a.createdAt:compareTasks)}
function tasksPage(){return header(categoryFilter?cat(categoryFilter).name:'All tasks',categoryFilter?'Manage tasks in this collection.':'Capture, organize and complete your work.','<button class="primary" data-add>＋ Add task</button>')+'<section class="panel"><div class="toolbar"><input id="taskSearch" value="'+esc(query)+'" placeholder="Search tasks…" aria-label="Search tasks"><select id="statusFilter" aria-label="Status">'+[['all','All statuses'],...Object.entries(statuses)].map(([v,l])=>'<option value="'+v+'" '+(statusFilter===v?'selected':'')+'>'+l+'</option>').join('')+'</select><select id="priorityFilter" aria-label="Priority">'+[['all','Any priority'],...Object.entries(priorities).map(([v,a])=>[v,a[0]])].map(([v,l])=>'<option value="'+v+'" '+(priorityFilter===v?'selected':'')+'>'+l+'</option>').join('')+'</select><select id="sortBy" aria-label="Sort">'+[['date','Due date'],['priority','Priority'],['newest','Newest']].map(([v,l])=>'<option value="'+v+'" '+(sortBy===v?'selected':'')+'>'+l+'</option>').join('')+'</select></div><div class="section-caption" id="resultsCount">'+filtered().length+' tasks</div><div id="filteredList">'+list(filtered())+'</div></section>'}
function boardPage(){return header('Kanban board','Move tasks between stages as your work progresses.','<button class="primary" data-add>＋ Add task</button>')+'<div class="board">'+Object.entries(statuses).map(([s,label])=>{let ts=state.tasks.filter(t=>t.status===s);return '<section class="board-col" data-drop="'+s+'"><div class="board-head">'+label+' <span>'+ts.length+' tasks</span></div>'+ts.map(t=>'<article class="board-card" draggable="true" data-drag="'+esc(t.id)+'">'+tag(t)+'<h3>'+esc(t.title)+'</h3>'+(t.notes?'<p>'+esc(t.notes.slice(0,100))+'</p>':'')+'<footer>'+prio(t)+'<span class="muted">'+esc(fmtDate(t.due))+'</span></footer><div class="toolbar" style="margin:12px 0 0"><select data-move="'+esc(t.id)+'" aria-label="Move task">'+Object.entries(statuses).map(([v,l])=>'<option value="'+v+'" '+(v===s?'selected':'')+'>'+l+'</option>').join('')+'</select><button class="small-btn" data-edit="'+esc(t.id)+'">Edit</button></div></article>').join('')+'<button class="secondary full" data-add-status="'+s+'">＋ Add task</button></section>'}).join('')+'</div>'}
function calendarPage(){let y=month.getFullYear(),m=month.getMonth(),first=new Date(y,m,1),start=new Date(y,m,1-first.getDay());let days=Array.from({length:42},(_,i)=>{let d=new Date(start);d.setDate(d.getDate()+i);return d});return header('Calendar','See upcoming deadlines and plan your days.','<button class="primary" data-add>＋ Add task</button>')+'<div class="calendar-layout"><section class="panel"><div class="panel-header"><h2>'+month.toLocaleDateString(undefined,{month:'long',year:'numeric'})+'</h2><div><button class="icon-btn" data-month="-1" aria-label="Previous month">‹</button> <button class="secondary" data-today>Today</button> <button class="icon-btn" data-month="1" aria-label="Next month">›</button></div></div><div class="calendar-grid">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>'<div class="weekday">'+d+'</div>').join('')+days.map(d=>{let key=dateKey(d),ts=state.tasks.filter(t=>t.due===key);return '<button class="day '+(d.getMonth()!==m?'other ':'')+(key===today()?'today ':'')+(key===selectedDate?'selected':'')+'" data-day="'+key+'" aria-label="'+key+', '+ts.length+' tasks"><span class="day-number">'+d.getDate()+'</span>'+ts.slice(0,2).map(t=>'<span class="day-item" style="--c:'+cat(t.category).color+'">'+esc(t.title)+'</span>').join('')+(ts.length>2?'<span class="day-more">+'+(ts.length-2)+' more</span>':'')+'</button>'}).join('')+'</div></section><section class="panel"><div class="panel-header"><h2>'+esc(dateObj(selectedDate).toLocaleDateString(undefined,{month:'long',day:'numeric'}))+'</h2><button class="text-btn" data-add-date="'+selectedDate+'">＋ Add</button></div>'+list(state.tasks.filter(t=>t.due===selectedDate))+'</section></div>'}
const modes={focus:['Focus',25],short:['Short break',5],long:['Long break',15]};
function timerRemaining(){return state.timer.end?Math.max(0,Math.ceil((state.timer.end-Date.now())/1000)):state.timer.remaining}
function timeText(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function focusMinutes(){
 const minutes=state.focusMinutes;
 return Number.isInteger(minutes)&&minutes>=1&&minutes<=999?minutes:modes.focus[1]
}
function durationForm(){
 return '<form id="durationForm"><label for="focusMinutes">Focus minutes</label><input id="focusMinutes" name="minutes" type="number" min="1" max="999" required value="'+focusMinutes()+'"><button class="secondary" type="submit">Set</button></form>'
}
function setFocusMinutes(minutes){
 if(!Number.isInteger(minutes)||minutes<1||minutes>999||state.timer.mode!=='focus')return;
 if(minutes*60===state.timer.total)return;
 const apply=()=>{state.focusMinutes=minutes;resetTimer('focus')};
 if(state.timer.end||state.timer.remaining!==state.timer.total)
  confirmModal('Change focus time?','This will reset the unfinished session to '+minutes+' minutes.',apply);
 else apply()
}
function focusPage(){let t=state.timer,time=timerRemaining(),sessions=state.sessions.slice().reverse();return header('Focus studio','One task. One timer. No unnecessary distractions.')+'<div class="focus-layout"><section class="panel focus-stage"><div class="timer-mode">'+Object.entries(modes).map(([v,a])=>'<button class="filter '+(t.mode===v?'active':'')+'" data-mode="'+v+'">'+a[0]+'</button>').join('')+'</div>'+pomodoroPanel(t)+(t.mode==='focus'?durationForm():'')+'<div class="timer-ring" style="--progress:'+Math.round((1-time/t.total)*100)+'"><div class="timer-center"><div class="timer-digits timer-display">'+timeText(time)+'</div><small>'+timerLabel(t)+' · '+timerStatus(t)+'</small></div></div><div class="timer-actions"><button class="primary" id="timerToggle">'+(t.end?'Ⅱ Pause':(t.paused||t.remaining<t.total)?'▶ Resume':'▶ Start')+'</button><button class="secondary" id="timerReset">↻ Reset</button></div><div class="focus-note">Only completed focus sessions count as study time.</div>'+(t.end||(t.paused||t.remaining<t.total)||sessionNo(t)>1||t.mode!=='focus'?'<button id="endCycle" class="text-btn end-cycle">End cycle</button>':'')+'</section><div><section class="panel"><div class="panel-header"><h2>Focus intention</h2></div><label class="section-caption" for="focusTask">Choose an open task (optional)</label><select id="focusTask" class="full" style="margin:10px 0"><option value="">Independent focus</option>'+activeTasks().map(tk=>'<option value="'+esc(tk.id)+'" '+(tk.id===t.taskId?'selected':'')+'>'+esc(tk.title)+'</option>').join('')+'</select><p class="section-caption">Your selected task will be attached to the completed session.</p></section><section class="panel" style="margin-top:16px"><div class="panel-header"><h2>Session history</h2><span class="pill">'+sessions.length+'</span></div>'+ (sessions.length?sessions.slice(0,9).map(s=>'<div class="task-row"><span class="stat-icon" style="--c:#b7f76a">◎</span><div class="task-main"><div class="task-title">'+esc(s.taskTitle||'Independent focus')+'</div><div class="task-meta">'+esc(new Date(s.at).toLocaleDateString())+'</div></div><strong>'+s.minutes+'m</strong></div>').join(''):empty('No sessions yet','Complete your first focus timer.'))+'</section></div></div>'}
function analytics(){let total=state.tasks.length,done=doneTasks().length,focus=state.sessions.reduce((s,x)=>s+x.minutes,0);return header('Analytics','Track the work you complete and the time you invest.')+'<div class="stats">'+stat('Completion rate',(total?Math.round(done/total*100):0)+'%',done+' of '+total+' tasks','◈','#b7f76a')+stat('Completed',done,'All collections','✓','#c9a8fa')+stat('Focus sessions',state.sessions.length,'Finished timers','◎','#9cc2ed')+stat('Focus minutes',focus,'Total recorded','◷','#f1be79')+'</div><div class="analytics-grid"><section class="panel"><div class="panel-header"><h2>Last 7 days</h2><span class="pill">Tasks completed</span></div>'+chart(true)+'</section><section class="panel"><div class="panel-header"><h2>Collection progress</h2></div>'+state.categories.map(c=>{let ts=state.tasks.filter(t=>t.category===c.id),d=ts.filter(t=>t.status==='done').length;return '<div class="progress-line"><span>'+esc(c.name)+'</span><div class="track"><div style="--c:'+c.color+';--w:'+(ts.length?Math.round(d/ts.length*100):0)+'%"></div></div><span class="muted">'+d+'/'+ts.length+'</span></div>'}).join('')+'</section><section class="panel"><div class="panel-header"><h2>Task breakdown</h2></div>'+Object.entries(statuses).map(([s,l])=>{let n=state.tasks.filter(t=>t.status===s).length;return '<div class="progress-line"><span>'+l+'</span><div class="track"><div style="--w:'+(total?Math.round(n/total*100):0)+'%"></div></div><span>'+n+'</span></div>'}).join('')+'</section><section class="panel"><div class="panel-header"><h2>Priority breakdown</h2></div>'+Object.entries(priorities).map(([s,p])=>{let n=activeTasks().filter(t=>t.priority===s).length;return '<div class="progress-line"><span>'+p[0]+'</span><div class="track"><div style="--c:'+p[1]+';--w:'+(activeTasks().length?Math.round(n/activeTasks().length*100):0)+'%"></div></div><span>'+n+'</span></div>'}).join('')+'</section></div>'}
function settings(){return header('Settings','Personalize and manage your workspace.')+'<section class="panel" id="cloudPanel" style="margin-bottom:16px"><h2>Cloud sync</h2><p id="cloudStatus" role="status"></p><div id="cloudActions"></div></section><div class="settings-grid"><section class="panel"><h2>Profile</h2><p>Change the name displayed in your workspace.</p><form id="profileForm" class="form"><label>Display name<input name="name" maxlength="35" required value="'+esc(state.name)+'"></label><button class="primary" type="submit">Save profile</button></form></section><section class="panel"><h2>Appearance</h2><p>Choose a theme that suits your environment.</p><button class="secondary" data-theme="dark">◐ Dark</button><button class="secondary" data-theme="light">☀ Light</button></section><section class="panel"><h2>Data & backup</h2><p>Export a backup before importing data or switching workspaces.</p><button class="secondary" id="exportBtn">↓ Export backup</button><button class="secondary" id="importBtn">↑ Import backup</button><input id="importFile" type="file" accept=".json,application/json" hidden></section><section class="panel"><h2>Workspace cleanup</h2><p>Remove sample tasks or start with an empty workspace. Changes also apply to connected devices when synced.</p><button class="secondary" id="removeDemo">Remove sample tasks</button><button class="secondary danger-btn" id="clearTasks">Clear all tasks</button></section></div><section class="panel" style="margin-top:16px"><div class="panel-header"><h2>Collections</h2><button class="text-btn" id="newCollectionSettings">＋ New collection</button></div>'+state.categories.map(c=>'<div class="task-row"><span class="cat-dot" style="--c:'+c.color+'"></span><span class="task-main">'+esc(c.name)+'</span><button class="secondary" data-edit-cat="'+esc(c.id)+'">Rename</button><button class="secondary danger-btn" data-delete-cat="'+esc(c.id)+'">Delete</button></div>').join('')+'</section>'}
function render(){applyTheme();renderNav();content.innerHTML=({overview,prep:Prep.page,targets:targetsPage,tasks:tasksPage,board:boardPage,calendar:calendarPage,focus:focusPage,analytics,settings}[view]||overview)();updateTimerUI();globalThis.paintCloud?.();globalThis.mountValley?.()}
globalThis.valleyTasks=()=>doneTasks().sort((a,b)=>(b.completedAt||0)-(a.completedAt||0))
 .slice(0,12).map(({id,title,completedAt})=>({id,title,completedAt}));
function modalHead(title){return '<div class="modal-head"><h2 id="modalTitle">'+esc(title)+'</h2><button class="icon-btn" data-close aria-label="Close dialog">×</button></div>'}
function openModal(body){lastFocus=document.activeElement;$('#modalBody').innerHTML=body;modal.hidden=false;document.body.style.overflow='hidden';setTimeout(()=>modal.querySelector('input:not([type=checkbox]),select,button')?.focus(),40)}
function closeModal(){modal.hidden=true;document.body.style.overflow='';lastFocus?.isConnected&&lastFocus.focus();lastFocus=null}
function subHtml(s={title:'',done:false}){return '<div class="subtask-row"><input type="checkbox" aria-label="Complete subtask" '+(s.done?'checked':'')+'><input type="text" maxlength="120" placeholder="Subtask name" aria-label="Subtask name" value="'+esc(s.title)+'"><button type="button" data-remove-sub class="icon-btn" aria-label="Remove subtask">×</button></div>'}
function editTask(id='',defaults={}){let old=task(id),t=old||{title:'',notes:'',category:categoryFilter||state.categories[0]?.id||'',priority:'medium',status:'todo',due:today(),subtasks:[],...defaults};openModal(modalHead(old?'Edit task':'Create task')+'<form id="taskForm" class="form" data-id="'+esc(id)+'"><label>Task title<input name="title" placeholder="What needs to be done?" required maxlength="160" value="'+esc(t.title)+'"></label><label>Notes<textarea name="notes" maxlength="2000" placeholder="Add context or details…">'+esc(t.notes)+'</textarea></label><div class="form-row"><label>Collection<select name="category"><option value="">Uncategorized</option>'+state.categories.map(c=>'<option value="'+esc(c.id)+'" '+(c.id===t.category?'selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></label><label>Priority<select name="priority">'+Object.entries(priorities).map(([v,p])=>'<option value="'+v+'" '+(v===t.priority?'selected':'')+'>'+p[0]+'</option>').join('')+'</select></label></div><div class="form-row"><label>Deadline<input type="date" name="due" value="'+esc(t.due||'')+'"></label><label>Status<select name="status">'+Object.entries(statuses).map(([v,l])=>'<option value="'+v+'" '+(v===t.status?'selected':'')+'>'+l+'</option>').join('')+'</select></label></div><div><div class="panel-header" style="margin-bottom:7px"><span class="section-caption">Subtasks</span><button type="button" class="text-btn" id="addSub">＋ Add step</button></div><div id="subEditor" class="subtask-editor">'+t.subtasks.map(subHtml).join('')+'</div></div><div class="modal-actions"><button class="secondary" type="button" data-close>Cancel</button><button class="primary" type="submit">'+(old?'Save changes':'Create task')+'</button></div></form>')}
function updateStatus(id,status){let t=task(id);if(!t||!Object.hasOwn(statuses,status))return;let old=t.status;t.status=status;if(status==='done'&&old!=='done'){t.completedAt=Date.now();toast('Task completed. Nice work!')}else if(status!=='done')delete t.completedAt;save();render()}
function removeTask(id){let idx=state.tasks.findIndex(t=>t.id===id);if(idx<0)return;let [removed]=state.tasks.splice(idx,1);save();render();toast('Task deleted','Undo',()=>{state.tasks.splice(idx,0,removed);save();render();toast('Task restored')})}
function collectionModal(id=''){let c=state.categories.find(c=>c.id===id);openModal(modalHead(c?'Edit collection':'New collection')+'<form id="collectionForm" class="form" data-id="'+esc(id)+'"><label>Collection name<input name="name" required maxlength="32" value="'+esc(c?.name||'')+'"></label><label>Color<select name="color">'+colors.map((v,i)=>'<option value="'+v+'" '+((c?.color||colors[0])===v?'selected':'')+'>'+['Lime','Lavender','Amber','Sky','Rose','Mint','Coral'][i]+'</option>').join('')+'</select></label><div class="modal-actions"><button class="secondary" type="button" data-close>Cancel</button><button class="primary" type="submit">Save collection</button></div></form>')}
function confirmModal(title,message,action){openModal(modalHead(title)+'<p class="muted" style="margin:0 0 18px">'+esc(message)+'</p><div class="modal-actions"><button class="secondary" data-close>Cancel</button><button class="primary" id="confirmAction">Confirm</button></div>');$('#confirmAction').onclick=()=>{closeModal();action()}}
function openSearch(){openModal(modalHead('Search workspace')+'<input id="globalSearch" class="full" placeholder="Search task titles, notes or collections…" aria-label="Search workspace"><div id="globalResults" class="search-results"></div>');searchResults('');setTimeout(()=>$('#globalSearch')?.focus(),50)}
function searchResults(q){let ts=state.tasks.filter(t=>[t.title,t.notes,cat(t.category).name].join(' ').toLowerCase().includes(q.toLowerCase())).slice(0,12);$('#globalResults').innerHTML=ts.length?ts.map(t=>'<button class="search-result" data-search-edit="'+esc(t.id)+'">'+tag(t)+'<strong>'+esc(t.title)+'</strong></button>').join(''):empty('No matching tasks','Try another search.')}
function toggleTimer(){if(state.timer.end&&timerRemaining()===0)tick();let t=state.timer;if(t.end){t.remaining=timerRemaining();t.end=null;t.paused=true}else{t.paused=false;if(t.remaining<=0)t.remaining=t.total;t.end=Date.now()+t.remaining*1000}save();render()}
function sessionNo(t){
 return Number.isSafeInteger(t.session)&&t.session>0?t.session:1;
}
function timerLabel(t){
 return t.mode==='focus'?'Focus · Session '+sessionNo(t):modes[t.mode][0];
}
function timerStatus(t){
 return t.end?'Running':(t.paused||t.remaining<t.total)?'Paused':'Ready';
}
function nextPhase(t){
 const session=sessionNo(t);
 if(t.mode==='focus')return {mode:session%4===0?'long':'short',session};
 return {mode:'focus',session:t.session?session+1:1};
}
function phaseSeconds(mode){
 return (mode==='focus'?focusMinutes():modes[mode][1])*60;
}
function pomodoroPanel(t){
 const auto=state.autoPomodoro!==false,next=nextPhase(t);
 const label=next.mode==='focus'?'Focus session '+next.session:modes[next.mode][0];
 return '<div class="pomodoro"><label><input type="checkbox" id="autoPomodoro" '+(auto?'checked':'')+'> Auto Pomodoro</label>'+
  (auto?'<strong>Up next · '+label+' ('+phaseSeconds(next.mode)/60+' min)</strong><small>5 min break after focus · 15 min after every 4th session</small>':'<small>Timer stops after this session.</small>')+'</div>';
}
function resetTimer(mode=state.timer.mode,restart=false){
 const session=!restart&&mode===state.timer.mode?state.timer.session:undefined;
 const total=phaseSeconds(mode);
 state.timer={mode,total,remaining:total,end:null,taskId:state.timer.taskId,session};
 save();render();
}
function updateTimerUI(){let time=timerRemaining();$$('.timer-display').forEach(el=>el.textContent=timeText(time));let ring=$('.timer-ring');if(ring)ring.style.setProperty('--progress',Math.round((1-time/state.timer.total)*100))}
function tick(){
 const t=state.timer,now=Date.now();
 if(!t.end||t.end>now){updateTimerUI();return}
 if(t.mode==='focus'){
  state.sessions.push({id:uid(),at:t.end,minutes:Math.round(t.total/60),taskTitle:task(t.taskId)?.title||''});
 }
 if(state.autoPomodoro===false){
  t.end=null;t.remaining=t.total;
  toast(t.mode==='focus'?'Focus session complete!':'Break complete!');
 }else{
  const next=nextPhase(t),total=phaseSeconds(next.mode);
  // Keep the original boundary when a background tab wakes a little late.
  // Never award a full session that happened while the app was closed.
  const deadline=t.end+total*1000;
  const missed=deadline<=now;
  const phase=missed&&next.mode!=='focus'?nextPhase(next):next;
  const seconds=phaseSeconds(phase.mode);
  state.timer={...phase,taskId:t.taskId,total:seconds,remaining:seconds,end:missed?null:deadline};
  toast(timerLabel(state.timer)+(missed?' ready. Press Start to continue.':' started'));
 }
 save();
 if(['focus','overview','analytics','prep'].includes(view))render();
}
function closeMenu(){$('#sidebar').classList.remove('open');$('#mobileBackdrop').hidden=true}
document.addEventListener('click',e=>{let b=e.target.closest('button,[data-edit]');if(!b){if(e.target.matches('[data-close]'))closeModal();return}
 let d=b.dataset,id=b.id;
 if(d.prep){Prep.action(d.prep,d.key);return}
 if('countdown' in d){
  selectedTarget=Number(d.countdown);
  render();
  const card=$('[data-target-index="'+selectedTarget+'"]');
  card?.focus({preventScroll:true});
  card?.scrollIntoView({block:'center'});
  return;
 }
 if('targetIndex' in d){selectedTarget=Number(d.targetIndex);render();$('[data-target-index="'+selectedTarget+'"]')?.focus();return}
 if(id==='deleteTarget'){
  const target=currentTarget();
  confirmModal('Delete target?', 'Remove ?'+target.title+'? and its daily marks? Other targets will stay unchanged.',()=>{removeTarget(target);render()});
  return
 }
 if(id==='createChallenge'){createChallenge();return}
 if('checkin' in d){checkIn(Number(d.checkin));return}
 if('close'in d){closeModal();return}if(d.view){navigate(d.view);return}if(d.collection){navigate('tasks',d.collection);return}
 if('add'in d||id==='newTask'){editTask();return}if(d.addStatus){editTask('',{status:d.addStatus});return}if(d.addDate){editTask('',{due:d.addDate});return}
 if(d.edit){editTask(d.edit);return}if(d.toggle){let t=task(d.toggle);if(t)updateStatus(t.id,t.status==='done'?'todo':'done');return}if(d.delete){removeTask(d.delete);return}
 if(d.month){month=new Date(month.getFullYear(),month.getMonth()+Number(d.month),1);render();return}if('today'in d){month=new Date();selectedDate=today();render();return}if(d.day){selectedDate=d.day;render();return}
 if(d.mode){if(d.mode!==state.timer.mode){if(state.timer.end)confirmModal('Switch timer?','This will reset the current session.',()=>resetTimer(d.mode));else resetTimer(d.mode)}return}
 if(d.theme){state.theme=d.theme;save();render();return}if(d.editCat){collectionModal(d.editCat);return}if(d.deleteCat){confirmModal('Delete collection?','Tasks in this collection will become uncategorized.',()=>{state.categories=state.categories.filter(c=>c.id!==d.deleteCat);state.tasks.forEach(t=>{if(t.category===d.deleteCat)t.category=''});save();render()});return}
 if(d.searchEdit){closeModal();editTask(d.searchEdit);return}if('removeSub'in d){b.closest('.subtask-row').remove();return}
 switch(id){case 'addSub':$('#subEditor').insertAdjacentHTML('beforeend',subHtml());$('#subEditor .subtask-row:last-child input[type=text]').focus();break;case 'menuBtn':$('#sidebar').classList.add('open');$('#mobileBackdrop').hidden=false;break;
 case 'themeBtn':state.theme=state.theme==='dark'?'light':'dark';save();render();break;case 'workspaceBtn':navigate('settings');break;case 'addCategory':case 'newCollectionSettings':collectionModal();break;case 'searchBtn':openSearch();break;
 case 'helpBtn':openModal(modalHead('Keyboard shortcuts')+[['Search workspace','Ctrl / ⌘ K'],['Create task','N'],['Close dialog','Esc']].map(([a,k])=>'<div class="keyboard-row">'+a+' <kbd>'+k+'</kbd></div>').join(''));break;
 case 'endCycle':confirmModal('End Pomodoro cycle?','Stop the timer and return to Session 1. Completed sessions will be kept.',()=>resetTimer('focus',true));break;case 'timerToggle':toggleTimer();break;case 'timerReset':if(state.timer.end)confirmModal('Reset timer?','The unfinished session will not be recorded.',()=>resetTimer());else resetTimer();break;
 case 'exportBtn':{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.download='taskora-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('Backup exported');break}
 case 'importBtn':$('#importFile').click();break;
 case 'removeDemo':confirmModal('Remove sample tasks?','Only the initial demonstration tasks will be deleted.',()=>{state.tasks=state.tasks.filter(t=>!t.demo);save();render();toast('Sample tasks removed')});break;
 case 'clearTasks':confirmModal('Clear all tasks?','This removes every task. Export a backup first if you want to keep them.',()=>{state.tasks=[];save();render();toast('All tasks cleared')});break;
 }});
$('#mobileBackdrop').addEventListener('click',closeMenu);
document.addEventListener('submit',e=>{e.preventDefault();let f=e.target,fd=new FormData(f);if(f.id==='durationForm'){setFocusMinutes(Number(fd.get('minutes')));return}
 if(f.id==='taskForm'){let title=String(fd.get('title')).trim();if(!title){toast('Enter a task title');return}let old=task(f.dataset.id),s=String(fd.get('status')),props={title,notes:String(fd.get('notes')).trim(),category:String(fd.get('category')),priority:String(fd.get('priority')),status:s,due:String(fd.get('due')),subtasks:[...f.querySelectorAll('.subtask-row')].map(r=>({title:r.querySelector('input[type=text]').value.trim(),done:r.querySelector('input[type=checkbox]').checked})).filter(s=>s.title),demo:false};if(old){let was=old.status;Object.assign(old,props);if(s==='done'&&was!=='done')old.completedAt=Date.now();if(s!=='done')delete old.completedAt}else state.tasks.push({id:uid(),createdAt:Date.now(),...(s==='done'?{completedAt:Date.now()}:{}),...props});save();closeModal();render();toast(old?'Task updated':'Task created')}
 if(f.id==='collectionForm'){let name=String(fd.get('name')).trim(),color=String(fd.get('color'));if(!name)return;let c=state.categories.find(c=>c.id===f.dataset.id);if(c)Object.assign(c,{name,color});else state.categories.push({id:uid(),name,color});save();closeModal();render();toast('Collection saved')}
 if(f.id==='profileForm'){let name=String(fd.get('name')).trim();if(name){state.name=name;save();render();toast('Profile saved')}}
});
document.addEventListener('input',e=>{if(e.target.id==='taskSearch'){query=e.target.value;$('#filteredList').innerHTML=list(filtered());$('#resultsCount').textContent=filtered().length+' tasks'}if(e.target.id==='globalSearch')searchResults(e.target.value)});
document.addEventListener('change',async e=>{let el=e.target;switch(el.id){case 'statusFilter':statusFilter=el.value;render();break;case 'priorityFilter':priorityFilter=el.value;render();break;case 'sortBy':sortBy=el.value;render();break;case 'autoPomodoro':state.autoPomodoro=el.checked;save();render();break;case 'focusTask':state.timer.taskId=el.value;save();break;case 'importFile':{let file=el.files[0];if(!file)return;try{if(file.size>5e6)throw new Error();let v=JSON.parse(await file.text());if(!validData(v))throw new Error();confirmModal('Import backup?','This will replace your current workspace.',()=>{state=v;save();navigate('overview');toast('Backup imported')})}catch{toast('Invalid TASKORA backup')};el.value='';break}}
 if(el.dataset.move)updateStatus(el.dataset.move,el.value);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!modal.hidden)closeModal();else closeMenu();return}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch();return}
 if(!modal.hidden&&e.key==='Tab'){let nodes=[...modal.querySelectorAll('button:not([disabled]),input:not([disabled]),select,textarea,[tabindex="0"]')].filter(x=>x.offsetParent!==null);if(nodes.length){let first=nodes[0],last=nodes.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}}
 if(!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&modal.hidden&&e.key.toLowerCase()==='n'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();editTask()}
 if(e.key==='Enter'&&e.target.matches('.task-main[data-edit]'))editTask(e.target.dataset.edit);
});
document.addEventListener('dragstart',e=>{const card=e.target.closest('[data-drag]');if(card){dragged=card.dataset.drag;e.dataTransfer.setData('text/plain',dragged);e.dataTransfer.effectAllowed='move'}});
document.addEventListener('dragover',e=>{let col=e.target.closest('[data-drop]');if(col&&dragged){e.preventDefault();$$('.board-col').forEach(c=>c.classList.toggle('dragover',c===col))}});
document.addEventListener('drop',e=>{let col=e.target.closest('[data-drop]');if(col&&dragged){e.preventDefault();updateStatus(dragged,col.dataset.drop)}dragged=null;$$('.board-col').forEach(c=>c.classList.remove('dragover'))});
document.addEventListener('dragend',()=>{dragged=null;$$('.board-col').forEach(c=>c.classList.remove('dragover'))});
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();navigate('overview')});
function validChallenge(c){
 return c===undefined || !!(c && typeof c.title==='string' && c.title.trim() && c.title.length<=60 &&
  typeof c.start==='string' && /^\d{4}-\d{2}-\d{2}$/.test(c.start) && dateKey(dateObj(c.start))===c.start &&
  Array.isArray(c.days) && c.days.length>=1 && c.days.length<=365 && c.days.every(x=>[0,1,-1].includes(x)) &&
  (c.notes===undefined || (Array.isArray(c.notes) && c.notes.length===c.days.length &&
    c.notes.every(note=>typeof note==='string' && note.length<=1000))));
}
// Use local calendar dates, independent of daylight saving and time of day.
function challengeIndex(c,date=today()){
 return (Date.parse(date)-Date.parse(c.start))/86400000;
}
let selectedTarget=0;
function validTargets(v){
 if(v.targets===undefined)return validChallenge(v.challenge);
 return v.challenge===undefined && Array.isArray(v.targets) && v.targets.every(t=>t && validChallenge(t));
}
function targets(){
 return state.targets ?? (state.challenge?[state.challenge]:[]);
}
function currentTarget(){
 return targets()[selectedTarget] || targets()[0];
}
function addTarget(target){
 state.targets=[...targets(),target];
 delete state.challenge;
 selectedTarget=state.targets.length-1;
 save();
}
function removeTarget(target){
 state.targets=targets().filter(t=>t!==target);
 delete state.challenge;
 selectedTarget=Math.max(0,Math.min(selectedTarget,state.targets.length-1));
 save();
}
function targetsPage(){
 return header('Targets','Track daily progress and keep notes for each goal.')+challengePanel();
}
function homeCountdown(){
 const upcoming=targets().map((target,i)=>{
  const day=challengeIndex(target);
  return {target,i,day,left:target.days.length-day-1};
 }).filter(item=>item.left>=0).sort((a,b)=>a.left-b.left);
 if(!upcoming.length)return '';
 const cards=upcoming.map(({target,i,day,left})=>{
  const end=fmtDate(offsetDate(target.days.length-1,dateObj(target.start)));
  const label=left===0?'Last day today':left===1?'1 day left':left+' days left';
  const detail=day<0?'Starts '+fmtDate(target.start):'Day '+(day+1)+' of '+target.days.length;
  const elapsed=Math.max(0,Math.min(100,(day+1)*100/target.days.length));
  return '<button style="--elapsed:'+elapsed+'%" class="deadline-card'+(left<=3?' urgent':'')+'" data-countdown="'+i+'"><span>'+esc(target.title)+'</span><strong>'+label+'</strong><small>'+detail+' · Ends '+end+' ↗</small></button>';
 }).join('');
 return '<section class="countdowns"><h2>Target countdown</h2><div>'+cards+'</div></section>';
}
function targetPicker(){
 const cards=targets().map((target,i)=>{
  const day=challengeIndex(target), total=target.days.length;
  const progress=day<0?'Upcoming':day>=total?'Ended':'Day '+(day+1)+' / '+total;
  const mark=target.days[day];
  const status=mark===1?' ? ? Done':mark===-1?' ? ? Missed':'';
  return '<button class="target-card" data-target-index="'+i+'" aria-pressed="'+(target===currentTarget())+'"><strong>'+esc(target.title)+'</strong><span>'+progress+status+'</span></button>';
 }).join('');
 return '<div class="challenge-head"><h2>My targets ('+targets().length+')</h2><button class="primary" id="createChallenge">+ New target</button></div><div class="target-picker">'+cards+'</div>';
}
function challengePanel(){
 const c=currentTarget();
 if(!c)return '<section class="panel challenge challenge-head"><div><h2>Day tracker</h2><span class="muted">Set a target and check in each day.</span></div><button class="primary" id="createChallenge">＋ Set target</button></section>';
 const n=c.days.length, index=challengeIndex(c), left=n-index-1;
 const done=c.days.filter(x=>x===1).length, missed=c.days.filter(x=>x===-1).length;
 const count=index<0?'Starts in '+(-index)+' days':index>=n?'Target ended':
  'Day '+(index+1)+' of '+n+' · '+(left===0?'Last day':left+' day'+(left===1?'':'s')+' left after today');
 const boxes=c.days.map((mark,i)=>{
  const date=fmtDate(offsetDate(i,dateObj(c.start)));
  const label='Day '+(i+1)+' · '+date+' · '+(mark===1?'Done':mark===-1?'Missed':i>index?'Upcoming':'Unmarked')+(c.notes?.[i]?' ? Has note':'');
  return '<button class="day-box '+(mark===1?'hit':mark===-1?'miss':'')+'" data-checkin="'+i+'" title="'+esc(label)+'" aria-label="'+esc(label)+'" '+(i===index?'aria-current="date"':'')+'><span>Day '+(i+1)+'</span><b>'+(mark===1?'✓':mark===-1?'✕':i===index?'Today':'·')+'</b>'+(c.notes?.[i]?'<small>Note</small>':'')+'</button>';
 }).join('');
 return '<section class="panel challenge">'+targetPicker()+'<div class="challenge-head"><div><h2>'+esc(c.title)+'</h2><span class="muted">'+fmtDate(c.start)+' – '+fmtDate(offsetDate(n-1,dateObj(c.start)))+'</span></div><button class="text-btn danger-btn" id="deleteTarget">Delete target</button></div>'+
 '<div class="challenge-head day-summary"><strong>'+count+'</strong><span>✓ '+done+' done &nbsp; ✕ '+missed+' missed</span></div>'+
 '<div class="day-grid">'+boxes+'</div><p class="muted">Select any day to add a note. Mark today or earlier days done or missed.</p></section>';
}
function createChallenge(){
 openModal(modalHead('Set a day target')+'<form class="form" id="dayForm"><label>Target name<input required maxlength="60" name="title" value="Placement prep"></label><div class="form-row"><label>Start date<input required type="date" name="start" value="'+today()+'"></label><label>Days (1–365)<input required type="number" name="days" min="1" max="365" value="70"></label></div><button class="primary">Set target</button></form>');
 $('#dayForm').onsubmit=e=>{
  e.preventDefault();
  const data=new FormData(e.target);
  const next={title:data.get('title').trim(),start:data.get('start'),days:Array(Number(data.get('days'))).fill(0)};
  if(!validChallenge(next))return toast('Enter a target name and valid start date.');
  addTarget(next);closeModal();render();
 };
}
function markDay(i,value){
 return saveDayNote(i,currentTarget()?.notes?.[i] || '',value);
}
function saveDayNote(i,text,mark){
 const c=currentTarget();
 if(!c || !Number.isInteger(i) || i<0 || i>=c.days.length || text.length>1000)return;
 if(mark!==undefined && (i>challengeIndex(c) || ![0,1,-1].includes(mark)))return;
 const note=text.trim();
 if(note || c.notes){
  c.notes ??= Array(c.days.length).fill('');
  c.notes[i]=note;
  if(!c.notes.some(Boolean))delete c.notes;
 }
 if(mark!==undefined)c.days[i]=mark;
 return save();
}
function checkIn(i){
 const c=currentTarget();
 const actions=i>challengeIndex(c)?'<p class="muted">Plan ahead. Check-in opens on this date.</p>':
  '<div class="check-actions"><button class="secondary" data-mark="1">Done</button><button class="secondary danger-btn" data-mark="-1">Missed</button><button class="text-btn" data-mark="0">Clear mark</button></div>';
 openModal(modalHead('Day '+(i+1)+' · '+fmtDate(offsetDate(i,dateObj(c.start))))+
  '<div class="form"><strong>'+esc(c.title)+'</strong><label>Day note<textarea id="dayNote" rows="5" maxlength="1000" placeholder="What did you learn or plan for this day?">'+esc(c.notes?.[i]||'')+'</textarea></label>'+
  '<button class="primary" id="saveDayNote">Save note</button>'+actions+
  (i<=challengeIndex(c)?'<small class="muted">Changing the mark also saves your note.</small>':'')+'</div>');
 function commit(mark){
  if(!saveDayNote(i,$('#dayNote').value,mark))return;
  closeModal();render();
  $('[data-checkin="'+i+'"]')?.focus();
 }
 $('#saveDayNote').onclick=()=>commit();
 $$('#modalBody [data-mark]').forEach(button=>{
  button.setAttribute('aria-pressed',String(c.days[i]===Number(button.dataset.mark)));
  button.onclick=()=>commit(Number(button.dataset.mark));
 });
}
let trackerDate=today();
setInterval(()=>{
 const date=today();
 if(date!==trackerDate && modal.hidden){
  trackerDate=date;
  if(view==='overview'||view==='targets'||view==='prep')render();
 }
},15000);
save();render();tick();setInterval(tick,250);

function landscape(){
 const trees=Array.from({length:78},(_,i)=>{
  const x=i*10+13, y=207-Math.pow(i/78,3)*63+5*Math.sin(i*.4);
  const scale=(.21+(i*17%31)/65)*(i>63?1.55:1);
  return '<use href="#pine" transform="translate('+x+' '+y+') scale('+scale+')"/>';
 }).join('');
 return '<svg class="landscape" viewBox="0 0 800 220" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">'+
 '<defs><radialGradient id="sky" cx="73%" cy="47%" r="70%"><stop stop-color="#e2ee94"/><stop offset=".35" stop-color="#7ca880"/><stop offset="1" stop-color="#1a4139"/></radialGradient><path id="pine" d="M0 0v-54l-7 19h4l-9 15h6l-10 15h14v8h4v-8h14L6-20h6L3-35h4L0-54Z"/></defs>'+
 '<path fill="url(#sky)" d="M0 0h800v220H0z"/><circle cx="580" cy="94" r="55" fill="#fbffc2"/>'+
 '<g fill="none" stroke="#fcffda" opacity=".32"><circle cx="580" cy="94" r="68"/><circle cx="580" cy="94" r="86"/></g>'+
 '<path fill="#688d65" d="M0 183L318 70l39 15 31-9 43 23 30-6 61 32 39-12 32 8 71-52 36 6 52-26 48 6v165H0Z"/>'+
 '<path fill="#416f58" d="M0 56L315 89l51 25 32-7 70 30 55 9 46-12 33-1 55-19 40-7 103-42v155H0Z"/>'+
 '<path fill="#255444" d="M0 100Q280 79 460 151T800 105V220H0Z"/>'+
 '<path fill="#143e34" d="M0 210L310 160Q475 199 620 156T800 119V220H0Z"/>'+
 '<g fill="#0d2b26">'+trees+'<path d="M0 190Q550 206 673 164L800 136V220H0Z"/></g>'+
 '<path d="M451 50q6-1 10 4 3-7 11-8M481 37q4 0 6 3 2-5 7-5M487 64q5-2 9 3 3-6 9-6" stroke="#204635" stroke-width="2" fill="none"/></svg>';
}
