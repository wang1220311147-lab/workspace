const STORAGE_KEY = "fourier_org_hc_workbench_v1_7";
const SESSION_KEY = "fourier_org_hc_session_v1_7";

const REQUIRED_HEADERS = [
  "一级部门","二级部门","三级部门","四级部门","五级部门",
  "编制数","在职人数","正式员工人数","实习生人数","外包人数",
  "待离职人数","在招人数","待入职人数"
];
const OPTIONAL_HEADERS = ["占编在职人数","待离职人员备注","待入职人员备注"];
const ALL_IMPORT_HEADERS = [...REQUIRED_HEADERS.slice(0,10), "占编在职人数", ...REQUIRED_HEADERS.slice(10), "待离职人员备注","待入职人员备注"];

const METRIC_KEYS = ["hc","active","formal","intern","outsource","occupied","pendingLeave","recruiting","pendingOnboard"];
const HEADER_TO_KEY = {
  "编制数":"hc","在职人数":"active","正式员工人数":"formal","实习生人数":"intern","外包人数":"outsource",
  "占编在职人数":"occupied","待离职人数":"pendingLeave","在招人数":"recruiting","待入职人数":"pendingOnboard"
};
const NOTE_HEADER_TO_KEY = {
  "待离职人员备注":"pendingLeavePeople",
  "待入职人员备注":"pendingOnboardPeople"
};

const AUTH_USERS = [
  {account:"admin",name:"集团管理员",role:"admin",scopeName:"示例集团"},
  {account:"bp_rd",name:"研发 BP",role:"bp",scopeName:"研发中心"},
  {account:"bp_mfg",name:"制造 BP",role:"bp",scopeName:"制造中心"},
  {account:"bp_supply",name:"供应链 BP",role:"bp",scopeName:"供应链中心"},
  {account:"bp_func",name:"职能 BP",role:"bp",scopeName:"职能平台"}
];

function m(hc=0,active=0,formal=0,intern=0,outsource=0,occupied=0,pendingLeave=0,recruiting=0,pendingOnboard=0){
  return {hc,active,formal,intern,outsource,occupied,pendingLeave,recruiting,pendingOnboard};
}
function notes(pendingLeavePeople="",pendingOnboardPeople=""){
  return {pendingLeavePeople,pendingOnboardPeople};
}

const demoData = {"meta":{"company":"示例集团","version":"1.7","sourceType":"demo","updatedAt":"2026-01-01","sourceFile":"演示数据"},"permissionScopes":{"bp_rd":"R"},"orgs":[{"id":"G","name":"示例集团","parentId":null,"level":0,"leader":"","sourceExplicit":true,"metrics":{"hc":70,"active":60,"formal":50,"intern":10,"outsource":0,"occupied":60,"pendingLeave":0,"recruiting":10,"pendingOnboard":0},"notes":{}},{"id":"R","name":"研发中心","parentId":"G","level":1,"leader":"","sourceExplicit":true,"metrics":{"hc":70,"active":60,"formal":50,"intern":10,"outsource":0,"occupied":60,"pendingLeave":0,"recruiting":10,"pendingOnboard":0},"notes":{}},{"id":"R_PPM","name":"产品项目管理部","parentId":"R","level":2,"leader":"","sourceExplicit":true,"metrics":{"hc":20,"active":17,"formal":14,"intern":3,"outsource":0,"occupied":17,"pendingLeave":0,"recruiting":3,"pendingOnboard":0},"notes":{}},{"id":"R_RD","name":"研发管理部","parentId":"R","level":2,"leader":"","sourceExplicit":true,"metrics":{"hc":50,"active":43,"formal":36,"intern":7,"outsource":0,"occupied":43,"pendingLeave":0,"recruiting":7,"pendingOnboard":0},"notes":{}},{"id":"T001","name":"项目组01","parentId":"R_PPM","level":3,"leader":"","sourceExplicit":true,"metrics":{"hc":9,"active":8,"formal":7,"intern":1,"outsource":0,"occupied":8,"pendingLeave":0,"recruiting":1,"pendingOnboard":0},"notes":{}},{"id":"T002","name":"项目组02","parentId":"R_PPM","level":3,"leader":"","sourceExplicit":true,"metrics":{"hc":5,"active":4,"formal":3,"intern":1,"outsource":0,"occupied":4,"pendingLeave":0,"recruiting":1,"pendingOnboard":0},"notes":{}},{"id":"T003","name":"项目组03","parentId":"R_PPM","level":3,"leader":"","sourceExplicit":true,"metrics":{"hc":6,"active":5,"formal":4,"intern":1,"outsource":0,"occupied":5,"pendingLeave":0,"recruiting":1,"pendingOnboard":0},"notes":{}},{"id":"T004","name":"项目组04","parentId":"R_RD","level":3,"leader":"","sourceExplicit":true,"metrics":{"hc":7,"active":6,"formal":5,"intern":1,"outsource":0,"occupied":6,"pendingLeave":0,"recruiting":1,"pendingOnboard":0},"notes":{}},{"id":"T005","name":"项目组05","parentId":"R_RD","level":3,"leader":"","sourceExplicit":true,"metrics":{"hc":8,"active":7,"formal":6,"intern":1,"outsource":0,"occupied":7,"pendingLeave":0,"recruiting":1,"pendingOnboard":0},"notes":{}},{"id":"T006","name":"项目组06","parentId":"R_RD","level":3,"leader":"","sourceExplicit":true,"metrics":{"hc":9,"active":8,"formal":7,"intern":1,"outsource":0,"occupied":8,"pendingLeave":0,"recruiting":1,"pendingOnboard":0},"notes":{}},{"id":"T007","name":"项目组07","parentId":"R_RD","level":3,"leader":"","sourceExplicit":true,"metrics":{"hc":5,"active":4,"formal":3,"intern":1,"outsource":0,"occupied":4,"pendingLeave":0,"recruiting":1,"pendingOnboard":0},"notes":{}},{"id":"T008","name":"项目组08","parentId":"R_RD","level":3,"leader":"","sourceExplicit":true,"metrics":{"hc":6,"active":5,"formal":4,"intern":1,"outsource":0,"occupied":5,"pendingLeave":0,"recruiting":1,"pendingOnboard":0},"notes":{}},{"id":"T009","name":"项目组09","parentId":"R_RD","level":3,"leader":"","sourceExplicit":true,"metrics":{"hc":7,"active":6,"formal":5,"intern":1,"outsource":0,"occupied":6,"pendingLeave":0,"recruiting":1,"pendingOnboard":0},"notes":{}},{"id":"T010","name":"项目组10","parentId":"R_RD","level":3,"leader":"","sourceExplicit":true,"metrics":{"hc":8,"active":7,"formal":6,"intern":1,"outsource":0,"occupied":7,"pendingLeave":0,"recruiting":1,"pendingOnboard":0},"notes":{}}],"hcChanges":[]};

let db = loadData();
let currentUser = loadSession();
let currentView = "dashboard";
let currentOrgId = "G";
let currentOrgMetric = "hc";
let treeExpanded = new Set(["G","R","RA"]);
let pendingTableImport = null;
let departmentFilters = {l1:"", l2:"", l3:""};
let departmentExpanded = new Set();
let orgChartExpanded = new Set(["G"]);


function clone(v){return JSON.parse(JSON.stringify(v));}
function uid(prefix){return prefix+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function esc(v){return String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
function fmt(n){return Number(n||0).toLocaleString("zh-CN");}
function pct(n,d){return d?Math.round((Number(n||0)/Number(d))*1000)/10:0;}
function nowText(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")} ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;}
function today(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function emptyMetrics(){return {hc:0,active:0,formal:0,intern:0,outsource:0,occupied:0,pendingLeave:0,recruiting:0,pendingOnboard:0};}
function emptyNotes(){return {pendingLeavePeople:"",pendingOnboardPeople:""};}
function normalizeMetrics(obj={}){const out=emptyMetrics();METRIC_KEYS.forEach(k=>out[k]=Math.max(0,Number(obj[k]||0)));return out;}
function normalizeNotes(obj={}){return {pendingLeavePeople:String(obj.pendingLeavePeople||"").trim(),pendingOnboardPeople:String(obj.pendingOnboardPeople||"").trim()};}
function addMetrics(a,b){const out=emptyMetrics();METRIC_KEYS.forEach(k=>out[k]=Number(a[k]||0)+Number(b[k]||0));return out;}

function migrateData(parsed){
  parsed.orgs ||= [];
  parsed.hcChanges ||= [];
  parsed.permissionScopes ||= {};
  parsed.meta ||= {};
  parsed.orgs.forEach(o=>{
    o.metrics=normalizeMetrics(o.metrics||{});
    o.notes=normalizeNotes(o.notes||{});
  });
  /* If a V1.3 backup is imported, convert pending movements into department remarks once. */
  if(Array.isArray(parsed.movements)&&parsed.movements.length){
    parsed.movements.forEach(x=>{
      const org=parsed.orgs.find(o=>o.id===x.orgId);
      if(!org)return;
      org.notes ||= emptyNotes();
      const key=x.type==="pending_leave"?"pendingLeavePeople":x.type==="pending_onboard"?"pendingOnboardPeople":null;
      if(!key)return;
      const parts=[org.notes[key],x.name].filter(Boolean);
      org.notes[key]=[...new Set(parts.join("、").split(/[、,，;；\n]+/).map(v=>v.trim()).filter(Boolean))].join("、");
    });
  }
  delete parsed.employees;
  delete parsed.movements;
  delete parsed.employeeActionLog;
  parsed.meta.version="V1.7";
  return parsed;
}
function loadData(){
  try{
    const raw=localStorage.getItem(STORAGE_KEY);
    if(!raw)return clone(demoData);
    const parsed=migrateData(JSON.parse(raw));
    return parsed.orgs.length?parsed:clone(demoData);
  }catch(e){return clone(demoData);}
}
function saveData(){localStorage.setItem(STORAGE_KEY,JSON.stringify(db));}
function loadSession(){try{const raw=sessionStorage.getItem(SESSION_KEY);if(!raw)return null;const x=JSON.parse(raw);return AUTH_USERS.find(u=>u.account===x.account)||null;}catch(e){return null;}}
function saveSession(user){currentUser=user;if(user)sessionStorage.setItem(SESSION_KEY,JSON.stringify({account:user.account}));else sessionStorage.removeItem(SESSION_KEY);}

function orgById(id){return db.orgs.find(o=>o.id===id);}
function childrenOf(id){return db.orgs.filter(o=>o.parentId===id);}
function descendantOrgIds(id){if(!id)return[];const out=[id];const walk=pid=>childrenOf(pid).forEach(c=>{out.push(c.id);walk(c.id);});walk(id);return out;}
function breadcrumb(id){const out=[];let cur=orgById(id);while(cur){out.unshift(cur);cur=orgById(cur.parentId);}return out;}
function orgPath(id){return breadcrumb(id).map(o=>o.name).join(" / ");}
function firstLevelOrgs(){return db.orgs.filter(o=>o.parentId==="G");}

function resolveUserScopeId(user=currentUser){
  if(!user)return null;
  if(user.role==="admin")return "G";
  const mapped=db.permissionScopes?.[user.account];
  if(mapped&&orgById(mapped))return mapped;
  const byName=firstLevelOrgs().find(o=>o.name===user.scopeName);
  return byName?.id||null;
}
function scopeRootId(){return resolveUserScopeId(currentUser);}
function isAdmin(){return currentUser?.role==="admin";}
function canAccessOrg(id){const root=scopeRootId();if(!currentUser||!root)return false;return isAdmin()||descendantOrgIds(root).includes(id);}
function canEditOrg(id){return canAccessOrg(id);}
function scopedOrgIds(){const root=scopeRootId();return root?descendantOrgIds(root):[];}
function actorName(){return currentUser?.name||"未知用户";}

function effectiveMetrics(id){
  const org=orgById(id);if(!org)return emptyMetrics();
  const kids=childrenOf(id);
  let base;
  if(org.sourceExplicit&&org.metrics)base=normalizeMetrics(org.metrics);
  else if(kids.length)base=kids.reduce((acc,k)=>addMetrics(acc,effectiveMetrics(k.id)),emptyMetrics());
  else base=normalizeMetrics(org.metrics||{});
  if(org.deltas)METRIC_KEYS.forEach(k=>base[k]=Math.max(0,base[k]+Number(org.deltas[k]||0)));
  if(org.metricOverrides)METRIC_KEYS.forEach(k=>{if(org.metricOverrides[k]!==undefined&&org.metricOverrides[k]!==null)base[k]=Math.max(0,Number(org.metricOverrides[k]));});
  return base;
}
function effectiveNotes(id){
  const org=orgById(id);if(!org)return emptyNotes();
  const own=normalizeNotes(org.notes||{});
  const kids=childrenOf(id);
  const out={...own};
  for(const key of ["pendingLeavePeople","pendingOnboardPeople"]){
    if(out[key])continue;
    const parts=[];
    kids.forEach(k=>{
      const child=effectiveNotes(k.id)[key];
      if(child)parts.push(`${k.name}：${child}`);
    });
    out[key]=parts.join("；");
  }
  return out;
}
function isSnapshotSource(){return db.meta?.sourceProfile==="snapshot-20260922";}
function leaveMetricLabel(){return isSnapshotSource()?"年内离职/待离职":"待离职";}
function onboardMetricLabel(){return isSnapshotSource()?"招聘流程中":"待入职";}
function forecastMetricLabel(){return isSnapshotSource()?"流程后占编":"Forecast";}
function occupiedMetricLabel(){return "占编在职";}
function orgStats(id){
  const x=effectiveMetrics(id);
  const occupied=Number.isFinite(Number(x.occupied)) ? Number(x.occupied) : Number(x.active||0);
  const forecast=isSnapshotSource()
    ? Math.max(0,occupied+x.pendingOnboard)
    : Math.max(0,x.active-x.pendingLeave+x.pendingOnboard);
  const available=Math.max(0,x.hc-occupied);
  return {...x,occupied,forecast,available,ratio:pct(occupied,x.hc),forecastRatio:pct(forecast,x.hc)};
}
function adjustMetric(orgId,key,delta){
  const org=orgById(orgId);if(!org||!METRIC_KEYS.includes(key)||!delta)return;
  if(org.sourceExplicit){org.metrics ||= emptyMetrics();org.metrics[key]=Math.max(0,Number(org.metrics[key]||0)+delta);}
  else{org.deltas ||= {};org.deltas[key]=Number(org.deltas[key]||0)+delta;}
  let pid=org.parentId;
  while(pid){
    const p=orgById(pid);if(!p)break;
    if(p.sourceExplicit){p.metrics ||= emptyMetrics();p.metrics[key]=Math.max(0,Number(p.metrics[key]||0)+delta);}
    pid=p.parentId;
  }
}
function replaceOrgMetrics(orgId,newMetrics){
  const org=orgById(orgId);if(!org)return;
  const before=effectiveMetrics(orgId),after=normalizeMetrics(newMetrics);
  org.sourceExplicit=true;
  org.metrics=after;
  delete org.deltas;delete org.metricOverrides;
  let pid=org.parentId;
  while(pid){
    const p=orgById(pid);if(!p)break;
    if(p.sourceExplicit){
      p.metrics ||= emptyMetrics();
      METRIC_KEYS.forEach(k=>{
        const delta=after[k]-before[k];
        p.metrics[k]=Math.max(0,Number(p.metrics[k]||0)+delta);
      });
    }
    pid=p.parentId;
  }
  return {before,after};
}
function statusClass(r){if(r>100)return"bad";if(r>=95)return"warn";if(r<70)return"info";return"good";}
function statusText(r){if(r>100)return"超编";if(r>=95)return"接近满编";if(r<70)return"缺口明显";return"正常";}

function showLogin(){document.getElementById("loginBackdrop").classList.remove("hidden");document.getElementById("loginError").textContent="";}
function hideLogin(){document.getElementById("loginBackdrop").classList.add("hidden");}
function updateUserUI(){
  const name=document.getElementById("userName"),scope=document.getElementById("userScope"),avatar=document.querySelector(".user-avatar");
  if(currentUser){
    const sid=scopeRootId();name.textContent=currentUser.name;
    scope.textContent=isAdmin()?"集团全量权限":sid?`${orgById(sid)?.name||""} · 编辑权限`:"未配置负责部门";
    avatar.textContent=currentUser.name.slice(0,1);
  }else{name.textContent="未登录";scope.textContent="—";avatar.textContent="U";}
  document.querySelectorAll(".admin-only").forEach(el=>el.style.display=isAdmin()?"":"none");
}
function login(account){
  const user=AUTH_USERS.find(u=>u.account===account);
  if(!user){document.getElementById("loginError").textContent="角色不正确";return;}
  saveSession(user);const root=resolveUserScopeId(user);currentOrgId=root||"G";currentView="dashboard";
  treeExpanded=new Set(["G",root].filter(Boolean));hideLogin();updateUserUI();render();
}
function logout(){saveSession(null);showLogin();updateUserUI();}
function setTitle(v){document.getElementById("pageTitle").textContent=v;}

function kpi(label,value,foot="",metric=""){
  return `<div class="card kpi-card${metric?" kpi-clickable":""}" ${metric?`data-orgmetric="${metric}"`:""}><div class="kpi-label">${esc(label)}</div><div class="kpi-value">${esc(value)}</div><div class="kpi-foot">${esc(foot)}</div></div>`;
}
function fullRateCell(ratio){return `<div class="rate-cell"><div class="rate-top"><b>${ratio}%</b><span class="badge ${statusClass(ratio)}">${statusText(ratio)}</span></div><div class="rate-track"><i style="width:${Math.min(100,ratio)}%"></i></div></div>`;}
function metricHeaderClass(key){return ({hc:"th-hc",active:"th-active",formal:"th-formal",intern:"th-intern",outsource:"th-outsource",pendingLeave:"th-leave",recruiting:"th-recruit",pendingOnboard:"th-onboard",forecast:"th-forecast",available:"th-available",ratio:"th-rate"})[key]||"";}
function noteCell(id){
  const o=orgById(id), own=normalizeNotes(o?.notes||{}), s=orgStats(id), kids=childrenOf(id).filter(x=>canAccessOrg(x.id));
  const leaveText=own.pendingLeavePeople
    ? esc(own.pendingLeavePeople)
    : (s.pendingLeave>0 && kids.length ? `<span class="note-empty">见下级部门备注</span>` : `<span class="note-empty">—</span>`);
  const onboardText=own.pendingOnboardPeople
    ? esc(own.pendingOnboardPeople)
    : (s.pendingOnboard>0 && kids.length ? `<span class="note-empty">见下级部门备注</span>` : `<span class="note-empty">—</span>`);
  return `<div class="note-line note-leave"><span class="note-label leave">${esc(leaveMetricLabel())}</span><span class="note-text">${leaveText}</span></div>
          <div class="note-line note-onboard"><span class="note-label onboard">${esc(onboardMetricLabel())}</span><span class="note-text">${onboardText}</span></div>`;
}
function departmentTable(ids,{editable=false}={}){
  const unique=[...new Set(ids)].filter(id=>orgById(id)&&canAccessOrg(id));
  const rows=unique.map(id=>{
    const o=orgById(id),s=orgStats(id);
    return `<tr class="clickable" data-deptrow="${id}">
      <td><b>${esc(o.name)}</b><div class="cell-sub">${esc(orgPath(id))}</div></td>
      <td class="num hc-num">${s.hc}</td><td class="num active-num">${s.active}</td><td class="num formal-num">${s.formal}</td>
      <td class="num intern-num">${s.intern}</td><td class="num outsource-num">${s.outsource}</td>
      <td class="num occupied-num">${s.occupied}</td>
      <td class="num leave-num">${s.pendingLeave}</td><td class="num recruit-num">${s.recruiting}</td><td class="num onboard-num">${s.pendingOnboard}</td>
      <td class="dept-note-cell">${noteCell(id)}</td>
      <td class="num forecast-num">${s.forecast}</td><td class="num available-num">${s.available}</td><td>${fullRateCell(s.ratio)}</td>
      ${editable?`<td><button class="btn small" data-editdept="${id}">编辑数据</button></td>`:""}
    </tr>`;
  }).join("");
  return `<div class="table-wrap visual-table"><table>
    <thead><tr>
      <th>部门 / 组织</th><th class="${metricHeaderClass("hc")}">编制</th><th class="${metricHeaderClass("active")}">在职</th>
      <th class="${metricHeaderClass("formal")}">正式</th><th class="${metricHeaderClass("intern")}">实习生</th><th class="${metricHeaderClass("outsource")}">外包</th><th>占编在职</th>
      <th class="${metricHeaderClass("pendingLeave")}">${esc(leaveMetricLabel())}</th><th class="${metricHeaderClass("recruiting")}">目前在招HC</th><th class="${metricHeaderClass("pendingOnboard")}">${esc(onboardMetricLabel())}</th>
      <th>人员备注</th><th class="${metricHeaderClass("forecast")}">${esc(forecastMetricLabel())}</th><th class="${metricHeaderClass("available")}">可用HC</th><th class="${metricHeaderClass("ratio")}">满编率</th>
      ${editable?"<th>操作</th>":""}
    </tr></thead><tbody>${rows||`<tr><td colspan="${editable?15:14}" class="empty">暂无数据</td></tr>`}</tbody>
  </table></div>`;
}

function render(){
  if(!currentUser){showLogin();updateUserUI();return;}
  const root=scopeRootId();
  if(!root&&!isAdmin()){
    updateUserUI();setTitle("权限未配置");
    document.getElementById("content").innerHTML=`<div class="card section"><div class="empty">当前 BP 账号尚未配置一级部门权限，请使用集团管理员在「数据管理 → BP权限映射」中完成配置。</div></div>`;
    return;
  }
  if(!canAccessOrg(currentOrgId))currentOrgId=root;
  updateUserUI();
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active",b.dataset.view===currentView));
  const map={
    dashboard:["编制驾驶舱",renderDashboard],
    org:["组织架构",renderOrg],
    departments:["部门编制",renderDepartments],
    hcchanges:["HC变更",renderHCChanges],
    data:["数据管理",renderData]
  };
  if(!map[currentView])currentView="dashboard";
  const [title,fn]=map[currentView];setTitle(title);document.getElementById("content").innerHTML=fn();bindDynamicEvents();
}

function renderDashboard(){
  const root=scopeRootId(),rootOrg=orgById(root),s=orgStats(root);
  let first=childrenOf(root).filter(o=>canAccessOrg(o.id));if(!first.length)first=[rootOrg];
  const cards=first.map(o=>{const x=orgStats(o.id);return `<div class="org-mini" data-orgjump="${o.id}"><div class="org-name">${esc(o.name)}</div><div class="org-number"><strong>${x.active}</strong><span>/ ${x.hc} · ${x.ratio}%</span></div><div class="mini-structure"><span>占编 ${x.occupied}</span><span>正式 ${x.formal}</span><span>实习 ${x.intern}</span><span>外包 ${x.outsource}</span></div><div class="progress"><i style="width:${Math.min(100,x.ratio)}%"></i></div></div>`;}).join("");
  const max=Math.max(...first.map(o=>orgStats(o.id).hc),1);
  const bars=first.map(o=>{const x=orgStats(o.id),h=Math.max(10,Math.round(x.hc/max*100));return `<div class="bar" style="height:${h}%"><b>${x.hc}</b><span>${esc(o.name.slice(0,6))}</span></div>`;}).join("");
  const sourceNote=isSnapshotSource()?`<div class="source-mapping-note"><b>截图数据口径：</b>“年内离职/待离职”来自源表的年度合并口径；“招聘流程中”包含待入职、待offer审批和终试；满编率按“占编在职 ÷ 编制”计算。</div>`:"";
  return `<div class="notice" style="margin-bottom:16px">当前数据源：<b>${esc(db.meta?.sourceFile||"本地数据")}</b>${db.meta?.importedAt?` · 导入时间 ${esc(db.meta.importedAt)}`:""}。当前版本仅维护部门级编制和人数状态。</div>${sourceNote}
  <div class="grid dashboard-metrics">
    ${kpi("编制数",s.hc,"当前权限范围")}
    ${kpi("在职总人数",s.active,"正式+实习+外包")}
    ${kpi("占编在职",s.occupied,`满编率 ${s.ratio}%`)}
    ${kpi("正式员工",s.formal,"部门汇总")}
    ${kpi("实习生",s.intern,"部门汇总")}
    ${kpi("外包",s.outsource,"部门汇总")}
    ${kpi(leaveMetricLabel(),s.pendingLeave,isSnapshotSource()?"源表年度合并口径":"具体人员见备注")}
    ${kpi("目前在招HC",s.recruiting,"正在招聘")}
    ${kpi(onboardMetricLabel(),s.pendingOnboard,isSnapshotSource()?"待入职+待offer审批+终试":"具体人员见备注")}
    ${kpi(forecastMetricLabel(),s.forecast,isSnapshotSource()?"占编在职+招聘流程中":"未来在岗预测")}
  </div>
  <div class="grid two-col"><div class="card section"><div class="section-header"><div><div class="section-title">组织编制概览</div><div class="section-sub">点击组织进入对应架构详情</div></div></div><div class="org-overview">${cards}</div></div><div class="card section"><div class="section-header"><div><div class="section-title">编制结构</div><div class="section-sub">按当前权限范围的下一级组织</div></div></div><div class="mini-chart">${bars}</div></div></div>
  <div class="card section" style="margin-top:16px"><div class="section-header"><div><div class="section-title">部门编制状态</div><div class="section-sub">按截图口径保留占编在职、在招和招聘流程数据</div></div><span class="department-only-badge">部门级管理</span></div>${departmentTable(first.map(o=>o.id))}</div>`;
}

function renderTreeNode(org){
  const kids=childrenOf(org.id).filter(o=>canAccessOrg(o.id)),s=orgStats(org.id),open=treeExpanded.has(org.id);
  return `<div class="tree-node"><div class="tree-row ${currentOrgId===org.id?"active":""}" data-orgselect="${org.id}"><span class="tree-toggle" data-orgtoggle="${org.id}">${kids.length?(open?"▾":"▸"):"·"}</span><span class="tree-label">${esc(org.name)}</span><span class="tree-count">${s.active}/${s.hc}</span></div>${kids.length&&open?`<div class="tree-children">${kids.map(renderTreeNode).join("")}</div>`:""}</div>`;
}
const ORG_BRANCH_HUES = [258, 215, 164, 28, 335, 188, 112, 48];
function orgTopBranch(id){
  let cur=orgById(id);if(!cur)return null;
  while(cur.parentId && cur.parentId!=="G")cur=orgById(cur.parentId);
  return cur;
}
function orgColorIndex(id){
  const top=orgTopBranch(id);if(!top||top.id==="G")return 0;
  const first=firstLevelOrgs();const idx=first.findIndex(o=>o.id===top.id);
  return idx<0?0:idx;
}
function orgBranchStyle(o,{isGroupRoot=false}={}){
  const hue=isGroupRoot?258:ORG_BRANCH_HUES[orgColorIndex(o.id)%ORG_BRANCH_HUES.length];
  const level=Math.max(1,Number(o.level||1));
  const alpha=isGroupRoot ? .105 : Math.max(.045,.16-(level-1)*.024);
  const border=isGroupRoot ? .34 : Math.max(.20,.44-(level-1)*.04);
  const line=isGroupRoot ? .42 : Math.max(.30,.62-(level-1)*.05);
  return `--branch-h:${hue};--node-alpha:${alpha};--border-alpha:${border};--line-alpha:${line};`;
}
function orgBox(o,{isGroupRoot=false}={}){
  const s=orgStats(o.id),kids=childrenOf(o.id).filter(x=>canAccessOrg(x.id)),open=orgChartExpanded.has(o.id);
  return `<div class="org-node-card ${isGroupRoot?"root-node":""}" style="${orgBranchStyle(o,{isGroupRoot})}">
    <button type="button" class="org-node-main" data-orgchart="${o.id}" title="点击查看该部门编制详情">
      <div class="top"><div class="name">${esc(o.name)}</div><div class="ratio">${s.ratio}%</div></div>
      <div class="stats"><div><small>编制</small><strong>${s.hc}</strong></div><div><small>占编</small><strong>${s.occupied}</strong></div><div><small>${esc(forecastMetricLabel())}</small><strong>${s.forecast}</strong></div></div>
      <div class="org-composition"><span>正式 ${s.formal}</span><span>实习 ${s.intern}</span><span>外包 ${s.outsource}</span></div>
      <div class="progress"><i style="width:${Math.min(100,s.ratio)}%"></i></div>
    </button>
    <div class="org-node-footer">
      <span>${kids.length?`${kids.length} 个直属下级`:"末级部门"}</span>
      ${kids.length?`<button type="button" class="org-node-toggle ${open?"open":""}" data-orgcharttoggle="${o.id}" aria-label="${open?"折叠":"展开"}${esc(o.name)}">${open?"− 收起":"＋ 展开"}</button>`:`<span class="leaf-mark">末级</span>`}
    </div>
  </div>`;
}
function renderOrgTreeNode(o,depth=0){
  const kids=childrenOf(o.id).filter(x=>canAccessOrg(x.id)),open=orgChartExpanded.has(o.id),isGroupRoot=o.level===0;
  const style=orgBranchStyle(o,{isGroupRoot});
  let childHtml="";
  if(kids.length&&open){
    childHtml=`<ul class="org-tree-children ${isGroupRoot?"root-split":""}">${kids.map(k=>renderOrgTreeNode(k,depth+1)).join("")}</ul>`;
  }
  return `<li class="org-tree-item depth-${depth} ${isGroupRoot?"tree-root-item":""}" style="${style}">${orgBox(o,{isGroupRoot})}${childHtml}</li>`;
}

function ensureOrgChartDefaultExpansion(rootId){
  const root=orgById(rootId);
  if(!root)return;
  if(childrenOf(rootId).some(c=>canAccessOrg(c.id))) orgChartExpanded.add(rootId);
  /* At group root, also open each first-level department so the second-level
     structure is visible immediately rather than showing only one chain node. */
  if(root.level===0){
    childrenOf(rootId).filter(c=>canAccessOrg(c.id)).forEach(c=>{
      if(childrenOf(c.id).some(x=>canAccessOrg(x.id))) orgChartExpanded.add(c.id);
    });
  }
}
function renderOrgChart(rootId){
  const root=orgById(rootId);
  if(!root)return `<div class="empty">暂无组织架构</div>`;
  ensureOrgChartDefaultExpansion(rootId);
  return `<div class="org-tree-scroll"><div class="org-tree-canvas"><ul class="org-tree-v2">${renderOrgTreeNode(root,0)}</ul></div></div>`;
}
function metricTitle(metric){
  const map={hc:"部门编制明细",active:"在职总人数明细",occupied:"占编在职明细",formal:"正式员工人数明细",intern:"实习生人数明细",outsource:"外包人数明细",pendingLeave:`${leaveMetricLabel()}明细`,recruiting:"目前在招HC明细",pendingOnboard:`${onboardMetricLabel()}明细`,forecast:`${forecastMetricLabel()}明细`,ratio:"满编率明细"};
  return map[metric]||"明细";
}

function metricDeptRows(orgId,metric){
  const kids=childrenOf(orgId).filter(o=>canAccessOrg(o.id));
  const ids=kids.length?kids.map(o=>o.id):[orgId];
  const rows=ids.map(id=>{
    const o=orgById(id),s=orgStats(id),n=effectiveNotes(id);
    const val=metric==="forecast"?s.forecast:metric==="ratio"?`${s.ratio}%`:s[metric];
    const remark=metric==="pendingLeave"?n.pendingLeavePeople:metric==="pendingOnboard"?n.pendingOnboardPeople:"";
    const metricLabel=metricTitle(metric).replace("明细","");
    return `<tr class="clickable" data-deptrow="${id}">
      <td><b>${esc(o.name)}</b><div class="cell-sub">${esc(orgPath(id))}</div></td>
      <td>${esc(val)}</td>
      ${(metric==="pendingLeave"||metric==="pendingOnboard")?`<td class="dept-note-cell">${remark?esc(remark):'<span class="note-empty">未填写</span>'}</td>`:""}
      <td>${s.hc}</td>
      <td>${s.active}</td>
      <td>${s.occupied}</td>
      <td>${fullRateCell(s.ratio)}</td>
    </tr>`;
  }).join("");
  return `<div class="table-wrap"><table>
    <thead><tr>
      <th>部门</th>
      <th>${esc(metricTitle(metric).replace("明细",""))}</th>
      ${(metric==="pendingLeave"||metric==="pendingOnboard")?"<th>人员备注</th>":""}
      <th>编制</th><th>在职总人数</th><th>占编在职</th><th>满编率</th>
    </tr></thead>
    <tbody>${rows||`<tr><td colspan="${(metric==="pendingLeave"||metric==="pendingOnboard")?7:6}" class="empty">暂无数据</td></tr>`}</tbody>
  </table></div>`;
}
function renderMetricDetail(orgId,metric){
  const n=effectiveNotes(orgId);
  let note="";
  if(metric==="pendingLeave")note=`<div class="remark-box metric-detail-note"><div class="remark-title">${esc(isSnapshotSource()?"人员备注（源表为已离职/待离职混合信息）":"待离职人员备注")}</div><div class="remark-body">${n.pendingLeavePeople?esc(n.pendingLeavePeople):'<span class="note-empty">暂无备注</span>'}</div></div>`;
  if(metric==="pendingOnboard")note=`<div class="remark-box metric-detail-note"><div class="remark-title">${esc(isSnapshotSource()?"人员备注（源表为招聘流程混合信息）":"待入职人员备注")}</div><div class="remark-body">${n.pendingOnboardPeople?esc(n.pendingOnboardPeople):'<span class="note-empty">暂无备注</span>'}</div></div>`;
  return `${metricDeptRows(orgId,metric)}${note}`;
}
function renderOrg(){
  const org=orgById(currentOrgId),s=orgStats(org.id),crumb=breadcrumb(org.id).filter(o=>canAccessOrg(o.id)||o.id===scopeRootId()).map((o,i,a)=>`<button data-orgselect="${o.id}">${esc(o.name)}</button>${i<a.length-1?" / ":""}`).join("");
  const root=orgById(scopeRootId());
  return `<div class="org-layout"><div class="card tree"><div class="section-header"><div><div class="section-title">组织树</div><div class="section-sub">最多支持一级至五级部门</div></div></div>${renderTreeNode(root)}</div><div>
  <div class="card dept-head"><div><div class="breadcrumb">${crumb}</div><div class="dept-title">${esc(org.name)}</div><div class="dept-meta"><span>组织层级：L${org.level}</span><span>下级组织：${childrenOf(org.id).length}</span><span>数据口径：${org.sourceExplicit?"上传/维护值":"下级汇总"}</span></div></div><button class="btn small" id="showOrgChartBtn">查看架构图</button></div>
  <div class="grid org-metrics">${kpi("编制",s.hc,"点击查看","hc")}${kpi("在职总人数",s.active,"点击查看","active")}${kpi("占编在职",s.occupied,"点击查看","occupied")}${kpi("正式",s.formal,"点击查看","formal")}${kpi("实习生",s.intern,"点击查看","intern")}${kpi("外包",s.outsource,"点击查看","outsource")}${kpi(leaveMetricLabel(),s.pendingLeave,isSnapshotSource()?"年度合并口径":"查看人员备注","pendingLeave")}${kpi("目前在招HC",s.recruiting,"点击查看","recruiting")}${kpi(onboardMetricLabel(),s.pendingOnboard,isSnapshotSource()?"含待入职/审批/终试":"查看人员备注","pendingOnboard")}${kpi(forecastMetricLabel(),s.forecast,isSnapshotSource()?"占编+招聘流程":"未来在岗预测","forecast")}${kpi("满编率",s.ratio+"%","点击查看","ratio")}</div>
  <div class="card section metric-detail" id="metricDetail"><div class="section-header"><div><div class="section-title">${metricTitle(currentOrgMetric)}</div><div class="section-sub">${isSnapshotSource()?"截图中的离职与招聘流程字段为合并口径；具体人员备注未能从截图可靠结构化":"仅展示部门级数据；待离职与待入职可补充具体人员姓名备注"}</div></div><span class="badge purple">${esc(org.name)}</span></div>${renderMetricDetail(org.id,currentOrgMetric)}</div>
  <div class="card section org-chart" id="orgChartPanel" style="margin-top:16px"><div class="section-header"><div><div class="section-title">组织架构编制地图</div><div class="section-sub">父子部门按真实层级连线；同一一级部门及其下属组织保持同一色系，层级越深透明度越低。点击节点查看部门详情。</div></div><div class="org-chart-actions"><button type="button" class="btn small" id="expandOrgChartBtn">展开全部</button><button type="button" class="btn small" id="collapseOrgChartBtn">收起全部</button></div></div>${renderOrgChart(org.id)}</div>
  </div></div>`;
}


function departmentLevelLabel(level){
  return ({1:"一级",2:"二级",3:"三级",4:"四级",5:"五级"})[level] || `L${level}`;
}
function departmentHeader(label,icon,key=""){
  const cls=key?metricHeaderClass(key):"";
  return `<th class="${cls}"><span class="dept-th"><span class="dept-th-icon">${icon}</span><span>${label}</span></span></th>`;
}
function orgsAtLevel(level){
  return scopedOrgIds().map(orgById).filter(o=>o && o.level===level);
}
function filterDepartmentOptions(){
  let l1s=orgsAtLevel(1);
  if(!isAdmin()){
    const root=orgById(scopeRootId());
    l1s=root?.level===1?[root]:l1s;
  }
  let l2s=orgsAtLevel(2);
  let l3s=orgsAtLevel(3);
  if(departmentFilters.l1){
    const allowed=new Set(descendantOrgIds(departmentFilters.l1));
    l2s=l2s.filter(o=>allowed.has(o.id));
    l3s=l3s.filter(o=>allowed.has(o.id));
  }
  if(departmentFilters.l2){
    const allowed=new Set(descendantOrgIds(departmentFilters.l2));
    l3s=l3s.filter(o=>allowed.has(o.id));
  }
  return {l1s,l2s,l3s};
}
function currentDepartmentRoots(){
  const target=departmentFilters.l3||departmentFilters.l2||departmentFilters.l1;
  if(target && canAccessOrg(target)) return [target];
  const root=orgById(scopeRootId());
  if(!root) return [];
  if(root.id==="G") return childrenOf("G").filter(o=>canAccessOrg(o.id)).map(o=>o.id);
  return [root.id];
}
function allDescendantBranchIds(rootIds){
  const out=[];
  rootIds.forEach(id=>descendantOrgIds(id).forEach(x=>{
    const o=orgById(x);
    if(o && childrenOf(x).some(c=>canAccessOrg(c.id))) out.push(x);
  }));
  return [...new Set(out)];
}
function departmentHierarchyRows(rootIds,editable=true){
  const roots=[...new Set(rootIds)].map(orgById).filter(Boolean);
  let html="";
  const walk=(o,depth)=>{
    if(!canAccessOrg(o.id))return;
    const s=orgStats(o.id), kids=childrenOf(o.id).filter(x=>canAccessOrg(x.id));
    const open=departmentExpanded.has(o.id);
    const indent=Math.min(depth,5)*20;
    html += `<tr class="dept-hierarchy-row level-${o.level}" data-deptrow="${o.id}">
      <td class="dept-name-cell">
        <div class="dept-name-wrap" style="padding-left:${indent}px">
          ${kids.length?`<button type="button" class="dept-fold-btn ${open?"open":""}" data-depttoggle="${o.id}" aria-label="${open?"折叠":"展开"}${esc(o.name)}">${open?"−":"+"}</button>`:`<span class="dept-fold-spacer"></span>`}
          <span class="level-tag level-tag-${Math.min(o.level,5)}">${departmentLevelLabel(o.level)}</span>
          <div class="dept-name-text"><b>${esc(o.name)}</b><span>${kids.length?`${kids.length} 个直属下级`:"末级部门"}</span></div>
        </div>
      </td>
      <td class="num hc-num">${s.hc}</td>
      <td class="num active-num">${s.active}</td>
      <td class="num formal-num">${s.formal}</td>
      <td class="num intern-num">${s.intern}</td>
      <td class="num outsource-num">${s.outsource}</td>
      <td class="num occupied-num">${s.occupied}</td>
      <td class="num leave-num">${s.pendingLeave}</td>
      <td class="num recruit-num">${s.recruiting}</td>
      <td class="num onboard-num">${s.pendingOnboard}</td>
      <td class="dept-note-cell">${noteCell(o.id)}</td>
      <td class="num forecast-num">${s.forecast}</td>
      <td class="num available-num">${s.available}</td>
      <td>${fullRateCell(s.ratio)}</td>
      ${editable?`<td><button class="btn small" data-editdept="${o.id}">编辑数据</button></td>`:""}
    </tr>`;
    if(open) kids.forEach(k=>walk(k,depth+1));
  };
  roots.forEach(r=>walk(r,0));
  return html;
}
function departmentHierarchyTable(rootIds,{editable=true}={}){
  const rows=departmentHierarchyRows(rootIds,editable);
  return `<div class="table-wrap visual-table dept-hierarchy-table"><table>
    <thead><tr>
      ${departmentHeader("部门 / 组织","▦")}
      ${departmentHeader("编制","＃","hc")}
      ${departmentHeader("在职","●","active")}
      ${departmentHeader("正式","✓","formal")}
      ${departmentHeader("实习生","◇","intern")}
      ${departmentHeader("外包","↗","outsource")}
      ${departmentHeader("占编在职","◎","occupied")}
      ${departmentHeader(leaveMetricLabel(),"↓","pendingLeave")}
      ${departmentHeader("目前在招HC","＋","recruiting")}
      ${departmentHeader(onboardMetricLabel(),"→","pendingOnboard")}
      ${departmentHeader("人员备注","✎")}
      ${departmentHeader(forecastMetricLabel(),"F","forecast")}
      ${departmentHeader("可用HC","△","available")}
      ${departmentHeader("满编率","％","ratio")}
      ${editable?departmentHeader("操作","⋯"):""}
    </tr></thead>
    <tbody>${rows||`<tr><td colspan="${editable?15:14}" class="empty">暂无数据</td></tr>`}</tbody>
  </table></div>`;
}
function departmentFilterBar(){
  const {l1s,l2s,l3s}=filterDepartmentOptions();
  const option=(o,selected)=>`<option value="${o.id}" ${o.id===selected?"selected":""}>${esc(o.name)}</option>`;
  return `<div class="dept-filter-panel">
    <div class="dept-filter-main">
      <label class="dept-filter-field"><span>一级部门</span><select class="select" id="deptFilterL1"><option value="">全部一级部门</option>${l1s.map(o=>option(o,departmentFilters.l1)).join("")}</select></label>
      <label class="dept-filter-field"><span>二级部门</span><select class="select" id="deptFilterL2"><option value="">全部二级部门</option>${l2s.map(o=>option(o,departmentFilters.l2)).join("")}</select></label>
      <label class="dept-filter-field"><span>三级部门</span><select class="select" id="deptFilterL3"><option value="">全部三级部门</option>${l3s.map(o=>option(o,departmentFilters.l3)).join("")}</select></label>
      <button type="button" class="btn ghost" id="resetDeptFiltersBtn">重置筛选</button>
    </div>
    <div class="dept-tree-actions">
      <button type="button" class="btn small" id="expandAllDeptBtn">全部展开</button>
      <button type="button" class="btn small" id="collapseAllDeptBtn">全部折叠</button>
    </div>
  </div>`;
}
function renderDepartments(){
  const roots=currentDepartmentRoots();
  const visibleCount=roots.reduce((sum,id)=>sum+descendantOrgIds(id).filter(x=>canAccessOrg(x)).length,0);
  return `<div class="card section">
    <div class="section-header">
      <div>
        <div class="section-title">部门编制台账</div>
        <div class="section-sub">按组织层级查看与维护编制，支持一级 / 二级 / 三级部门筛选和逐层折叠</div>
      </div>
      <button class="btn primary" id="addHCChangeBtn">新增HC变更</button>
    </div>
    ${departmentFilterBar()}
    <div class="dept-table-summary">
      <span>当前范围共 <b>${visibleCount}</b> 个组织节点</span>
      <span>点击「＋ / −」逐层展开或折叠下属部门</span>
      <span>待离职与待入职备注使用不同颜色区分</span>
    </div>
    ${departmentHierarchyTable(roots,{editable:true})}
  </div>`;
}

function renderHCChanges(){
  const rows=db.hcChanges.filter(x=>canAccessOrg(x.orgId)).sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(x=>`<tr><td>${esc(x.date)}</td><td><b>${esc(orgById(x.orgId)?.name||"")}</b></td><td>${esc(x.type)}</td><td>${x.change>0?"+":""}${x.change}</td><td>${esc(x.reason)}</td><td>${esc(x.operator)}</td></tr>`).join("");
  return `<div class="card section"><div class="section-header"><div><div class="section-title">HC变更流水</div><div class="section-sub">HC以部门为单位调整，与基础数据表的“编制数”保持一致</div></div><button class="btn primary" id="addHCChangeBtn">新增HC变更</button></div><div class="table-wrap"><table><thead><tr><th>日期</th><th>部门</th><th>变更类型</th><th>HC变化</th><th>原因</th><th>操作人</th></tr></thead><tbody>${rows||`<tr><td colspan="6" class="empty">暂无HC变更</td></tr>`}</tbody></table></div></div>`;
}

function renderImportPreview(){
  if(!pendingTableImport)return `<div class="upload-empty">选择 Excel / CSV 后会先进行表头校验和数据预览，确认后才覆盖当前基础数据。</div>`;
  const p=pendingTableImport;
  if(p.errors.length)return `<div class="validation-box bad-box"><b>无法导入</b><div>${p.errors.map(x=>`• ${esc(x)}`).join("<br>")}</div></div>`;
  const preview=p.rows.slice(0,8).map(r=>`<tr>${r.levels.map(v=>`<td>${esc(v)}</td>`).join("")}<td>${r.metrics.hc}</td><td>${r.metrics.active}</td><td>${r.metrics.formal}</td><td>${r.metrics.intern}</td><td>${r.metrics.outsource}</td><td>${r.metrics.pendingLeave}</td><td>${r.metrics.recruiting}</td><td>${r.metrics.pendingOnboard}</td><td>${esc(r.notes.pendingLeavePeople)}</td><td>${esc(r.notes.pendingOnboardPeople)}</td></tr>`).join("");
  return `<div class="import-summary"><span>文件：<b>${esc(p.fileName)}</b></span><span>有效行：<b>${p.rows.length}</b></span><span>一级部门：<b>${p.topLevelCount}</b></span><span>校验：<b>${p.warnings.length?`${p.warnings.length} 条提醒`:"通过"}</b></span></div>${p.warnings.length?`<div class="validation-box warn-box">${p.warnings.slice(0,8).map(x=>`• ${esc(x)}`).join("<br>")}${p.warnings.length>8?`<br>• 另有 ${p.warnings.length-8} 条提醒`:""}</div>`:""}<div class="table-wrap upload-preview"><table><thead><tr>${ALL_IMPORT_HEADERS.map(h=>`<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${preview}</tbody></table></div><div class="import-actions"><button class="btn" id="cancelTableImportBtn">取消预览</button><button class="btn primary" id="confirmTableImportBtn">确认覆盖并导入</button></div>`;
}
function permissionMappingHtml(){
  if(!isAdmin())return"";
  const rows=AUTH_USERS.filter(u=>u.role==="bp").map(u=>{const selected=db.permissionScopes?.[u.account]||"";return `<tr><td><b>${esc(u.name)}</b><div class="cell-sub">${esc(u.account)}</div></td><td><select class="select bp-scope-select" data-bpaccount="${u.account}"><option value="">未配置</option>${firstLevelOrgs().map(o=>`<option value="${o.id}" ${o.id===selected?"selected":""}>${esc(o.name)}</option>`).join("")}</select></td></tr>`;}).join("");
  return `<div class="card section" style="margin-top:16px"><div class="section-header"><div><div class="section-title">BP权限映射</div><div class="section-sub">上传新的组织架构后，可重新指定各虚拟BP负责的一级部门</div></div><button class="btn primary" id="savePermissionBtn">保存权限映射</button></div><div class="table-wrap"><table><thead><tr><th>BP账号</th><th>负责一级部门</th></tr></thead><tbody>${rows}</tbody></table></div></div>`;
}
function renderData(){
  const sourceType=db.meta?.sourceType==="table"?"表格导入":db.meta?.sourceType==="screenshot"?"截图转录数据":"系统示例 / 本地维护";
  const mapping=isSnapshotSource()?`<div class="source-mapping-note"><b>本版已内置 模拟编制数据。</b><br>① 在职人数=源表“在职总人数”；② 占编在职=源表“在职人数（含正式+外包）”；③ 年内离职/待离职=源表年度合并字段，不能直接等同当前待离职；④ 招聘流程中=待入职+待offer审批+终试。具体人员姓名备注因截图分辨率与字段混合，未强行结构化，避免误录。</div>`:"";
  return `<div class="card section"><div class="section-header"><div><div class="section-title">基础数据上传与下载</div><div class="section-sub">可上传新表，也可下载当前工作台已填充的部门编制基础数据</div></div>${isAdmin()?`<span class="badge purple">管理员可上传</span>`:`<span class="badge warn">仅管理员可上传</span>`}</div>
  <div class="source-strip"><div><small>当前数据源</small><b>${esc(sourceType)}</b></div><div><small>文件</small><b>${esc(db.meta?.sourceFile||"—")}</b></div><div><small>数据日期</small><b>${esc(db.meta?.updatedAt||"—")}</b></div><div><small>组织节点</small><b>${fmt(db.orgs.length-1)}</b></div></div>
  ${mapping}
  <div class="filled-data-actions">
    <div><b>已填充数据</b><span>下载本次从截图转录并用于工作台展示的数据</span></div>
    <div class="template-actions">
      <button type="button" class="btn primary" id="downloadCurrentCsvBtn">下载当前数据 CSV</button>
      ${isSnapshotSource()?``:""}
    </div>
  </div>
  ${isAdmin()?`<div class="upload-panel"><label class="upload-zone" id="uploadZone"><input type="file" id="baseDataInput" accept=".xlsx,.csv" hidden><div class="upload-icon">↑</div><div><b>上传新的组织编制基础表</b><span>支持 .xlsx / .csv；上传后先预览，再确认覆盖</span></div><button type="button" class="btn primary" id="chooseBaseDataBtn">选择文件</button></label><div class="template-actions"><a class="btn" href="示例组织编制基础数据导入模板.xlsx" download>下载 Excel 模板</a><a class="btn ghost" href="示例组织编制基础数据导入模板.csv" download>下载 CSV 模板</a></div></div>
  <div class="header-schema"><div class="schema-title">必填表头</div><div class="schema-chips">${REQUIRED_HEADERS.map((h,i)=>`<span class="schema-chip ${i<5?"org-chip":"metric-chip"}">${esc(h)}</span>`).join("")}</div><div class="schema-title" style="margin-top:12px">可选字段</div><div class="schema-chips">${OPTIONAL_HEADERS.map(h=>`<span class="schema-chip metric-chip">${esc(h)}</span>`).join("")}</div><div class="schema-note">“占编在职人数”为可选字段；不提供时默认使用在职人数。人员备注字段用于记录具体待离职 / 待入职人员。</div></div>
  <div class="import-preview-box">${renderImportPreview()}</div>`:`<div class="notice">BP账号可下载当前负责组织数据；上传基础表仅由集团管理员操作。</div>`}
  </div>
  <div class="card section" style="margin-top:16px"><div class="section-header"><div><div class="section-title">数据备份</div><div class="section-sub">JSON用于完整备份与恢复；CSV/Excel用于部门编制基础数据</div></div></div><div class="data-actions"><div class="data-action"><h3>导出JSON</h3><p>导出当前权限范围的部门数据与HC流水。</p><button class="btn primary" id="exportDataBtn">导出</button></div><div class="data-action"><h3>导入JSON</h3><p>仅集团管理员可恢复完整系统备份。</p>${isAdmin()?`<button class="btn" id="importDataBtn">导入JSON</button>`:`<span class="badge warn">管理员权限</span>`}</div><div class="data-action"><h3>恢复示例数据</h3><p>恢复本版预置的 2026-09-22 研发中心编制数据。</p>${isAdmin()?`<button class="btn danger" id="resetDataBtn">恢复</button>`:`<span class="badge warn">管理员权限</span>`}</div></div></div>${permissionMappingHtml()}`;
}

function openModal(html){document.getElementById("modal").innerHTML=html;document.getElementById("modalBackdrop").classList.remove("hidden");document.querySelectorAll("[data-closemodal]").forEach(el=>el.onclick=closeModal);}
function closeModal(){document.getElementById("modalBackdrop").classList.add("hidden");}
function orgOptions(selected=""){return scopedOrgIds().filter(id=>id!=="G").map(id=>`<option value="${id}" ${id===selected?"selected":""}>${esc(orgPath(id))}</option>`).join("");}

function showEditDepartmentModal(orgId){
  const o=orgById(orgId);if(!o||!canEditOrg(orgId))return alert("无权限编辑该部门");
  const s=orgStats(orgId),n=effectiveNotes(orgId);
  openModal(`<div class="modal-header"><h2>编辑部门数据 · ${esc(o.name)}</h2><button class="modal-close" data-closemodal>×</button></div>
  <div class="dept-edit-grid">
    <div class="form-field"><label>编制数</label><input id="dHC" type="number" min="0" value="${s.hc}"></div>
    <div class="form-field"><label>在职人数</label><input id="dActive" type="number" min="0" value="${s.active}"></div>
    <div class="form-field"><label>正式员工人数</label><input id="dFormal" type="number" min="0" value="${s.formal}"></div>
    <div class="form-field"><label>实习生人数</label><input id="dIntern" type="number" min="0" value="${s.intern}"></div>
    <div class="form-field"><label>外包人数</label><input id="dOutsource" type="number" min="0" value="${s.outsource}"></div>
    <div class="form-field"><label>占编在职人数</label><input id="dOccupied" type="number" min="0" value="${s.occupied}"></div>
    <div class="form-field"><label>${esc(leaveMetricLabel())}</label><input id="dLeave" type="number" min="0" value="${s.pendingLeave}"></div>
    <div class="form-field"><label>在招人数</label><input id="dRecruiting" type="number" min="0" value="${s.recruiting}"></div>
    <div class="form-field"><label>${esc(onboardMetricLabel())}</label><input id="dOnboard" type="number" min="0" value="${s.pendingOnboard}"></div>
    <div class="form-field half"><label>待离职人员备注</label><textarea id="dLeavePeople" rows="3" placeholder="例如：王晨、李然">${esc(n.pendingLeavePeople)}</textarea></div>
    <div class="form-field half"><label>待入职人员备注</label><textarea id="dOnboardPeople" rows="3" placeholder="例如：张晨、周琪">${esc(n.pendingOnboardPeople)}</textarea></div>
  </div>
  <div class="notice" style="margin-top:14px">在职人数建议与“正式 + 实习生 + 外包”保持一致。保存后上级显式汇总数据会同步调整。</div>
  <div class="form-actions"><button class="btn" data-closemodal>取消</button><button class="btn primary" id="saveDeptBtn">保存部门数据</button></div>`);
  document.getElementById("saveDeptBtn").onclick=()=>{
    const newMetrics={
      hc:Number(document.getElementById("dHC").value||0),
      active:Number(document.getElementById("dActive").value||0),
      formal:Number(document.getElementById("dFormal").value||0),
      intern:Number(document.getElementById("dIntern").value||0),
      outsource:Number(document.getElementById("dOutsource").value||0),
      occupied:Number(document.getElementById("dOccupied").value||0),
      pendingLeave:Number(document.getElementById("dLeave").value||0),
      recruiting:Number(document.getElementById("dRecruiting").value||0),
      pendingOnboard:Number(document.getElementById("dOnboard").value||0)
    };
    if(Object.values(newMetrics).some(v=>!Number.isFinite(v)||v<0))return alert("人数必须是大于等于0的数字");
    if(newMetrics.active!==newMetrics.formal+newMetrics.intern+newMetrics.outsource){
      if(!confirm("在职人数与正式+实习生+外包不一致，仍然保存吗？"))return;
    }
    const {before,after}=replaceOrgMetrics(orgId,newMetrics);
    o.notes={
      pendingLeavePeople:document.getElementById("dLeavePeople").value.trim(),
      pendingOnboardPeople:document.getElementById("dOnboardPeople").value.trim()
    };
    if(after.hc!==before.hc){
      db.hcChanges.push({id:uid("HC"),date:today(),orgId,change:after.hc-before.hc,type:"部门数据编辑",reason:"编辑部门基础数据",operator:actorName()});
    }
    saveData();closeModal();render();
  };
}
function showHCChangeModal(){
  openModal(`<div class="modal-header"><h2>新增HC变更</h2><button class="modal-close" data-closemodal>×</button></div><div class="form-grid"><div class="form-field"><label>日期</label><input id="hDate" type="date" value="${today()}"></div><div class="form-field"><label>部门</label><select id="hOrg">${orgOptions(scopeRootId())}</select></div><div class="form-field"><label>变更类型</label><select id="hType"><option>新增HC</option><option>取消HC</option><option>编制调整</option><option>冻结HC</option><option>转移HC</option></select></div><div class="form-field"><label>HC变化</label><input id="hChange" type="number" value="1"></div><div class="form-field full"><label>原因</label><textarea id="hReason" rows="3"></textarea></div></div><div class="form-actions"><button class="btn" data-closemodal>取消</button><button class="btn primary" id="saveHCBtn">保存</button></div>`);
  document.getElementById("saveHCBtn").onclick=()=>{const orgId=document.getElementById("hOrg").value,change=Number(document.getElementById("hChange").value||0);if(!change)return alert("请输入HC变化");adjustMetric(orgId,"hc",change);db.hcChanges.push({id:uid("HC"),date:document.getElementById("hDate").value,orgId,change,type:document.getElementById("hType").value,reason:document.getElementById("hReason").value.trim()||"部门HC调整",operator:actorName()});saveData();closeModal();render();};
}

function csvEscape(v){
  const s=String(v??"");return /[",\n\r]/.test(s)?`"${s.replace(/"/g,'""')}"`:s;
}
function currentBaseRows(){
  const ids=scopedOrgIds().filter(id=>id!=="G");
  return ids.map(id=>{
    const o=orgById(id),path=breadcrumb(id).filter(x=>x.id!=="G").map(x=>x.name),s=orgStats(id),n=normalizeNotes(o.notes||{});
    const levels=[...path.slice(0,5)];while(levels.length<5)levels.push("");
    return [...levels,s.hc,s.active,s.formal,s.intern,s.outsource,s.occupied,s.pendingLeave,s.recruiting,s.pendingOnboard,n.pendingLeavePeople,n.pendingOnboardPeople];
  });
}
function downloadCurrentBaseCsv(){
  const headers=["一级部门","二级部门","三级部门","四级部门","五级部门","编制数","在职人数","正式员工人数","实习生人数","外包人数","占编在职人数","待离职人数","在招人数","待入职人数","待离职人员备注","待入职人员备注"];
  const rows=currentBaseRows();const csv="\uFEFF"+[headers,...rows].map(r=>r.map(csvEscape).join(",")).join("\r\n");
  const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`示例组织编制_当前已填充数据_${today()}.csv`;a.click();URL.revokeObjectURL(a.href);
}

function exportData(){
  let payload=db;
  if(!isAdmin()){
    const ids=scopedOrgIds();
    payload={meta:{...db.meta,exportedBy:actorName(),scope:orgById(scopeRootId())?.name||""},permissionScopes:{},orgs:db.orgs.filter(o=>ids.includes(o.id)),hcChanges:db.hcChanges.filter(e=>ids.includes(e.orgId))};
  }
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),a=document.createElement("a");
  a.href=URL.createObjectURL(blob);a.download=`示例组织编制数据_${today()}.json`;a.click();URL.revokeObjectURL(a.href);
}
function resetDemo(){if(!isAdmin())return alert("仅管理员可恢复");if(!confirm("确认恢复示例数据？当前数据将被覆盖。"))return;db=clone(demoData);saveData();pendingTableImport=null;currentOrgId="G";currentOrgMetric="hc";treeExpanded=new Set(["G","R","RA"]);departmentFilters={l1:"",l2:"",l3:""};departmentExpanded=new Set();orgChartExpanded=new Set(["G"]);render();}

/* XLSX/CSV offline parser */
function decodeXml(s){return String(s||"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,"&").replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(Number(n))).replace(/&#x([0-9a-f]+);/gi,(_,n)=>String.fromCharCode(parseInt(n,16)));}
function parseAttrs(s){const out={};String(s||"").replace(/([\w:.-]+)="([^"]*)"/g,(_,k,v)=>{out[k]=decodeXml(v);return"";});return out;}
function colIndex(ref){const m=String(ref).match(/^([A-Z]+)/i);if(!m)return 0;let n=0;for(const ch of m[1].toUpperCase())n=n*26+(ch.charCodeAt(0)-64);return n-1;}
async function inflateRaw(bytes){if(typeof DecompressionStream==="undefined")throw new Error("当前浏览器不支持离线读取XLSX，请使用最新版Chrome/Edge或上传CSV");const ds=new DecompressionStream("deflate-raw");const stream=new Blob([bytes]).stream().pipeThrough(ds);return new Uint8Array(await new Response(stream).arrayBuffer());}
async function unzipXlsx(buffer){
  const u8=new Uint8Array(buffer),dv=new DataView(buffer);let eocd=-1;
  for(let i=u8.length-22;i>=Math.max(0,u8.length-65557);i--){if(dv.getUint32(i,true)===0x06054b50){eocd=i;break;}}
  if(eocd<0)throw new Error("不是有效的XLSX文件");
  const entries=dv.getUint16(eocd+10,true),centralOffset=dv.getUint32(eocd+16,true);let p=centralOffset;const out=new Map();const dec=new TextDecoder("utf-8");
  for(let i=0;i<entries;i++){
    if(dv.getUint32(p,true)!==0x02014b50)break;
    const method=dv.getUint16(p+10,true),compSize=dv.getUint32(p+20,true),nameLen=dv.getUint16(p+28,true),extraLen=dv.getUint16(p+30,true),commentLen=dv.getUint16(p+32,true),localOffset=dv.getUint32(p+42,true);
    const name=dec.decode(u8.slice(p+46,p+46+nameLen));
    const localNameLen=dv.getUint16(localOffset+26,true),localExtraLen=dv.getUint16(localOffset+28,true),dataStart=localOffset+30+localNameLen+localExtraLen,compressed=u8.slice(dataStart,dataStart+compSize);
    let data;if(method===0)data=compressed;else if(method===8)data=await inflateRaw(compressed);else{p+=46+nameLen+extraLen+commentLen;continue;}
    out.set(name,dec.decode(data));p+=46+nameLen+extraLen+commentLen;
  }
  return out;
}
function parseSharedStrings(xml){
  if(!xml)return[];const out=[];
  for(const m of xml.matchAll(/<(?:[\w.-]+:)?si\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?si>/g)){
    const parts=[...m[1].matchAll(/<(?:[\w.-]+:)?t\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?t>/g)].map(x=>decodeXml(x[1]));out.push(parts.join(""));
  }
  return out;
}
function parseSheetXml(xml,shared){
  const rows=[];
  for(const rm of xml.matchAll(/<(?:[\w.-]+:)?row\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?row>/g)){
    const row=[];let max=-1;
    for(const cm of rm[1].matchAll(/<(?:[\w.-]+:)?c\b([^>]*)>([\s\S]*?)<\/(?:[\w.-]+:)?c>/g)){
      const attrs=parseAttrs(cm[1]),idx=colIndex(attrs.r||"A1"),body=cm[2];let val="";
      const vm=body.match(/<(?:[\w.-]+:)?v\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?v>/);
      const im=body.match(/<(?:[\w.-]+:)?is\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?is>/);
      if(attrs.t==="s"&&vm)val=shared[Number(vm[1])]??"";
      else if(attrs.t==="inlineStr"&&im)val=[...im[1].matchAll(/<(?:[\w.-]+:)?t\b[^>]*>([\s\S]*?)<\/(?:[\w.-]+:)?t>/g)].map(x=>decodeXml(x[1])).join("");
      else if(vm)val=decodeXml(vm[1]);row[idx]=val;max=Math.max(max,idx);
    }
    if(max>=0){for(let i=0;i<=max;i++)if(row[i]===undefined)row[i]="";rows.push(row);}
  }
  return rows;
}
async function parseXlsxFile(file){
  const zip=await unzipXlsx(await file.arrayBuffer()),shared=parseSharedStrings(zip.get("xl/sharedStrings.xml")||"");
  const workbookXml=zip.get("xl/workbook.xml")||"",relsXml=zip.get("xl/_rels/workbook.xml.rels")||"";
  const firstSheet=workbookXml.match(/<(?:[\w.-]+:)?sheet\b[^>]*r:id="([^"]+)"/);
  let sheetPath="xl/worksheets/sheet1.xml";
  if(firstSheet&&relsXml){
    const rid=firstSheet[1];const rel=[...relsXml.matchAll(/<(?:[\w.-]+:)?Relationship\b([^>]*)\/?>/g)].map(x=>parseAttrs(x[1])).find(a=>a.Id===rid);
    if(rel?.Target)sheetPath="xl/"+rel.Target.replace(/^\/?/,"").replace(/^xl\//,"");
  }
  const xml=zip.get(sheetPath)||zip.get("xl/worksheets/sheet1.xml");if(!xml)throw new Error("无法读取XLSX第一张工作表");
  return parseSheetXml(xml,shared);
}
function parseCsvText(text){
  const rows=[];let row=[],cell="",quote=false;
  text=String(text||"").replace(/^\uFEFF/,"");
  for(let i=0;i<text.length;i++){const ch=text[i],next=text[i+1];if(ch==='"'){if(quote&&next==='"'){cell+='"';i++;}else quote=!quote;}else if(ch===","&&!quote){row.push(cell);cell="";}else if((ch==="\n"||ch==="\r")&&!quote){if(ch==="\r"&&next==="\n")i++;row.push(cell);rows.push(row);row=[];cell="";}else cell+=ch;}
  if(cell||row.length){row.push(cell);rows.push(row);}return rows;
}
async function readTableFile(file){const ext=file.name.toLowerCase().split(".").pop();if(ext==="csv")return parseCsvText(await file.text());if(ext==="xlsx")return parseXlsxFile(file);throw new Error("仅支持 .xlsx 或 .csv");}

function validateTableMatrix(matrix,fileName){
  const errors=[],warnings=[];if(!matrix.length)return{errors:["文件为空"],warnings:[],rows:[],fileName,topLevelCount:0};
  const headers=(matrix[0]||[]).map(v=>String(v??"").trim());const index={};headers.forEach((h,i)=>{if(h)index[h]=i;});
  const missing=REQUIRED_HEADERS.filter(h=>index[h]===undefined);if(missing.length)errors.push(`缺少表头：${missing.join("、")}`);
  if(errors.length)return{errors,warnings,rows:[],fileName,topLevelCount:0};
  const rows=[],seen=new Set();
  for(let r=1;r<matrix.length;r++){
    const raw=matrix[r]||[];if(raw.every(v=>String(v??"").trim()===""))continue;
    const levels=REQUIRED_HEADERS.slice(0,5).map(h=>String(raw[index[h]]??"").trim());
    if(!levels[0]){errors.push(`第 ${r+1} 行：一级部门不能为空`);continue;}
    let last=-1;levels.forEach((v,i)=>{if(v)last=i;});let gap=false;for(let i=0;i<=last;i++){if(!levels[i]){gap=true;break;}}
    if(gap){errors.push(`第 ${r+1} 行：组织层级存在跳级，请连续填写一级至最深层级`);continue;}
    const path=levels.slice(0,last+1).join(" > ");if(seen.has(path)){errors.push(`第 ${r+1} 行：组织路径重复：${path}`);continue;}seen.add(path);
    const metrics=emptyMetrics();let bad=false;
    for(const [header,key] of Object.entries(HEADER_TO_KEY)){
      if(index[header]===undefined)continue;
      const txt=String(raw[index[header]]??"").replace(/,/g,"").trim(),n=txt===""?0:Number(txt);
      if(!Number.isFinite(n)||n<0){errors.push(`第 ${r+1} 行：${header} 必须是大于等于0的数字`);bad=true;break;}metrics[key]=Math.round(n);
    }
    if(bad)continue;
    if(index["占编在职人数"]===undefined)metrics.occupied=metrics.active;
    const noteObj=emptyNotes();
    for(const [header,key] of Object.entries(NOTE_HEADER_TO_KEY)){if(index[header]!==undefined)noteObj[key]=String(raw[index[header]]??"").trim();}
    if(metrics.active!==metrics.formal+metrics.intern+metrics.outsource)warnings.push(`第 ${r+1} 行 ${path}：在职人数 ${metrics.active} ≠ 正式+实习+外包 ${metrics.formal+metrics.intern+metrics.outsource}`);
    if(!isSnapshotSource()&&metrics.pendingLeave>metrics.active)warnings.push(`第 ${r+1} 行 ${path}：待离职人数高于在职人数`);
    if(metrics.active>metrics.hc)warnings.push(`第 ${r+1} 行 ${path}：当前在职人数高于编制数`);
    if(metrics.pendingLeave>0&&!noteObj.pendingLeavePeople)warnings.push(`第 ${r+1} 行 ${path}：有 ${metrics.pendingLeave} 名待离职，但未填写待离职人员备注`);
    if(metrics.pendingOnboard>0&&!noteObj.pendingOnboardPeople)warnings.push(`第 ${r+1} 行 ${path}：有 ${metrics.pendingOnboard} 名待入职，但未填写待入职人员备注`);
    rows.push({levels,metrics,notes:noteObj,rowNumber:r+1});
  }
  return{errors,warnings,rows,fileName,topLevelCount:new Set(rows.map(r=>r.levels[0])).size};
}
function stableOrgId(level,path,name){
  if(level===1){const fixed={"研发中心":"R","制造中心":"M","供应链中心":"S","职能平台":"C"};if(fixed[name])return fixed[name];}
  let h=2166136261;for(const ch of path){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return `O${level}_${(h>>>0).toString(36)}`;
}
function buildDbFromRows(rows,fileName){
  const orgs=[{id:"G",name:"示例集团",parentId:null,level:0,leader:"",sourceExplicit:false,metrics:emptyMetrics(),notes:emptyNotes()}],pathMap=new Map([["",orgs[0]]]);
  for(const row of rows){
    let parent=orgs[0],pathParts=[];
    for(let i=0;i<5;i++){
      const name=row.levels[i];if(!name)break;pathParts.push(name);const path=pathParts.join(" > ");let node=pathMap.get(path);
      if(!node){node={id:stableOrgId(i+1,path,name),name,parentId:parent.id,level:i+1,leader:"",sourceExplicit:false,metrics:emptyMetrics(),notes:emptyNotes()};orgs.push(node);pathMap.set(path,node);}
      parent=node;
    }
    parent.sourceExplicit=true;parent.metrics=normalizeMetrics(row.metrics);parent.notes=normalizeNotes(row.notes);
  }
  const permissionScopes={};for(const u of AUTH_USERS.filter(x=>x.role==="bp")){const found=orgs.find(o=>o.level===1&&o.name===u.scopeName);if(found)permissionScopes[u.account]=found.id;}
  return {meta:{company:"示例集团",version:"V1.7",updatedAt:today(),sourceType:"table",sourceFile:fileName,importedAt:nowText(),rowCount:rows.length},permissionScopes,orgs,hcChanges:[]};
}
async function handleBaseDataFile(file){
  try{pendingTableImport={errors:[],warnings:[],rows:[],fileName:file.name,topLevelCount:0,loading:true};render();const matrix=await readTableFile(file);pendingTableImport=validateTableMatrix(matrix,file.name);render();}
  catch(err){pendingTableImport={errors:[err.message||"读取失败"],warnings:[],rows:[],fileName:file.name,topLevelCount:0};render();}
}
function confirmTableImport(){
  if(!pendingTableImport||pendingTableImport.errors.length)return;
  if(!confirm("确认使用该表格覆盖当前组织架构与部门编制基础数据？现有HC变更流水将清空。"))return;
  db=buildDbFromRows(pendingTableImport.rows,pendingTableImport.fileName);saveData();pendingTableImport=null;currentOrgId="G";currentOrgMetric="hc";treeExpanded=new Set(["G"]);departmentFilters={l1:"",l2:"",l3:""};departmentExpanded=new Set();orgChartExpanded=new Set(["G"]);
  alert("基础数据导入成功。工作台已按部门级数据重建，待离职/待入职备注已同步导入。");render();
}
function savePermissionMapping(){const map={};document.querySelectorAll(".bp-scope-select").forEach(sel=>{if(sel.value)map[sel.dataset.bpaccount]=sel.value;});db.permissionScopes=map;saveData();alert("BP权限映射已保存");render();}

function bindDynamicEvents(){
  document.querySelectorAll("[data-depttoggle]").forEach(el=>el.onclick=e=>{
    e.stopPropagation();
    const id=el.dataset.depttoggle;
    departmentExpanded.has(id)?departmentExpanded.delete(id):departmentExpanded.add(id);
    render();
  });

  document.querySelectorAll("[data-orgjump]").forEach(el=>el.onclick=()=>{currentOrgId=el.dataset.orgjump;currentView="org";currentOrgMetric="hc";ensureOrgChartDefaultExpansion(currentOrgId);render();});
  document.querySelectorAll("[data-orgselect]").forEach(el=>el.onclick=()=>{const id=el.dataset.orgselect;if(!canAccessOrg(id))return;currentOrgId=id;currentOrgMetric="hc";orgChartExpanded.add(id);let cur=orgById(id);while(cur){treeExpanded.add(cur.id);cur=orgById(cur.parentId);}render();});
  document.querySelectorAll("[data-orgtoggle]").forEach(el=>el.onclick=e=>{e.stopPropagation();const id=el.dataset.orgtoggle;treeExpanded.has(id)?treeExpanded.delete(id):treeExpanded.add(id);render();});
  document.querySelectorAll("[data-orgmetric]").forEach(el=>el.onclick=()=>{currentOrgMetric=el.dataset.orgmetric;render();setTimeout(()=>document.getElementById("metricDetail")?.scrollIntoView({behavior:"smooth",block:"start"}),0);});
  document.querySelectorAll("[data-orgchart]").forEach(el=>el.onclick=()=>{currentOrgId=el.dataset.orgchart;currentOrgMetric="hc";orgChartExpanded.add(currentOrgId);render();});
  document.querySelectorAll("[data-orgcharttoggle]").forEach(el=>el.onclick=e=>{
    e.stopPropagation();
    const id=el.dataset.orgcharttoggle;
    orgChartExpanded.has(id)?orgChartExpanded.delete(id):orgChartExpanded.add(id);
    render();
    setTimeout(()=>document.getElementById("orgChartPanel")?.scrollIntoView({behavior:"smooth",block:"start"}),0);
  });
  document.querySelectorAll("[data-deptrow]").forEach(el=>el.onclick=e=>{if(e.target.closest("button"))return;currentOrgId=el.dataset.deptrow;currentView="org";currentOrgMetric="hc";render();});
  document.querySelectorAll("[data-editdept]").forEach(el=>el.onclick=e=>{e.stopPropagation();showEditDepartmentModal(el.dataset.editdept);});
  const f1=document.getElementById("deptFilterL1");
  const f2=document.getElementById("deptFilterL2");
  const f3=document.getElementById("deptFilterL3");
  if(f1)f1.onchange=()=>{
    departmentFilters.l1=f1.value;departmentFilters.l2="";departmentFilters.l3="";departmentExpanded=new Set();
    render();
  };
  if(f2)f2.onchange=()=>{
    departmentFilters.l2=f2.value;departmentFilters.l3="";departmentExpanded=new Set();
    render();
  };
  if(f3)f3.onchange=()=>{
    departmentFilters.l3=f3.value;departmentExpanded=new Set();
    render();
  };
  const resetDept=document.getElementById("resetDeptFiltersBtn");
  if(resetDept)resetDept.onclick=()=>{departmentFilters={l1:"",l2:"",l3:""};departmentExpanded=new Set();render();};
  const expandAll=document.getElementById("expandAllDeptBtn");
  if(expandAll)expandAll.onclick=()=>{departmentExpanded=new Set(allDescendantBranchIds(currentDepartmentRoots()));render();};
  const collapseAll=document.getElementById("collapseAllDeptBtn");
  if(collapseAll)collapseAll.onclick=()=>{departmentExpanded=new Set();render();};

  const addHC=document.getElementById("addHCChangeBtn");if(addHC)addHC.onclick=showHCChangeModal;
  const currentCsv=document.getElementById("downloadCurrentCsvBtn");if(currentCsv)currentCsv.onclick=downloadCurrentBaseCsv;
  const exp=document.getElementById("exportDataBtn");if(exp)exp.onclick=exportData;
  const imp=document.getElementById("importDataBtn");if(imp)imp.onclick=()=>document.getElementById("importInput").click();
  const reset=document.getElementById("resetDataBtn");if(reset)reset.onclick=resetDemo;
  const chart=document.getElementById("showOrgChartBtn");if(chart)chart.onclick=()=>document.getElementById("orgChartPanel")?.scrollIntoView({behavior:"smooth"});
  const expandOrg=document.getElementById("expandOrgChartBtn");
  if(expandOrg)expandOrg.onclick=()=>{
    orgChartExpanded=new Set(descendantOrgIds(currentOrgId).filter(id=>childrenOf(id).some(c=>canAccessOrg(c.id))));
    orgChartExpanded.add(currentOrgId);render();
    setTimeout(()=>document.getElementById("orgChartPanel")?.scrollIntoView({behavior:"smooth",block:"start"}),0);
  };
  const collapseOrg=document.getElementById("collapseOrgChartBtn");
  if(collapseOrg)collapseOrg.onclick=()=>{
    orgChartExpanded=new Set([currentOrgId]);render();
    setTimeout(()=>document.getElementById("orgChartPanel")?.scrollIntoView({behavior:"smooth",block:"start"}),0);
  };
  const input=document.getElementById("baseDataInput"),choose=document.getElementById("chooseBaseDataBtn"),zone=document.getElementById("uploadZone");
  if(choose&&input)choose.onclick=e=>{e.preventDefault();input.click();};
  if(input)input.onchange=e=>{const f=e.target.files?.[0];if(f)handleBaseDataFile(f);};
  if(zone){zone.ondragover=e=>{e.preventDefault();zone.classList.add("dragover");};zone.ondragleave=()=>zone.classList.remove("dragover");zone.ondrop=e=>{e.preventDefault();zone.classList.remove("dragover");const f=e.dataTransfer.files?.[0];if(f)handleBaseDataFile(f);};}
  const cancel=document.getElementById("cancelTableImportBtn");if(cancel)cancel.onclick=()=>{pendingTableImport=null;render();};
  const confirmBtn=document.getElementById("confirmTableImportBtn");if(confirmBtn)confirmBtn.onclick=confirmTableImport;
  const savePerm=document.getElementById("savePermissionBtn");if(savePerm)savePerm.onclick=savePermissionMapping;
}

document.getElementById("nav").onclick=e=>{
  const b=e.target.closest(".nav-item");if(!b)return;
  currentView=b.dataset.view;
  if(currentView==="org"){
    ensureOrgChartDefaultExpansion(currentOrgId);
  }
  render();
};
document.getElementById("modalBackdrop").onclick=e=>{if(e.target.id==="modalBackdrop")closeModal();};
document.getElementById("logoutBtn").onclick=logout;
document.getElementById("resetDemoBtn").onclick=resetDemo;
document.getElementById("exportBtn").onclick=exportData;
document.getElementById("loginBtn").onclick=()=>login(document.getElementById("loginAccount").value.trim());

document.querySelectorAll("[data-demo-user]").forEach(b=>b.onclick=()=>login(b.dataset.demoUser));
document.getElementById("importInput").onchange=e=>{
  if(!isAdmin()){alert("仅管理员可导入JSON");return;}
  const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();
  reader.onload=()=>{try{const parsed=JSON.parse(reader.result);if(!parsed.orgs)throw new Error();db=migrateData(parsed);saveData();alert("JSON导入成功");currentOrgId=scopeRootId()||"G";render();}catch(err){alert("JSON格式不正确");}e.target.value="";};
  reader.readAsText(file,"utf-8");
};

updateUserUI();
if(currentUser){hideLogin();const root=scopeRootId();currentOrgId=root||"G";render();}else showLogin();
