(() => {
  const STORAGE_KEY = 'fourier-space-os-v1';
  const VERSION_KEY = 'fourier-space-os-versions-v1';
  const PUBLISHED_KEY = 'fourier-space-os-published-v1';
  const palette = ['#dce8ff','#e7e0ff','#dff3ea','#ffe9d8','#e0f0f4','#f4e1ea','#ece6da'];
  const deptText = ['#294d8f','#5d46a8','#267152','#9a5b1d','#2b6e79','#8b4560','#6a5a3b'];

  const navItems = [
    ['dashboard','▦','工位总览'],['map','⌖','工位地图'],['people','◎','人员落位'],['layout','✦','布局编辑'],['data','⇄','数据管理'],['versions','◷','版本记录']
  ];

  let currentView = 'dashboard';
  let currentSite = '上海总部';
  let currentFloor = '5F';
  let currentRole = 'admin';
  let zoom = 0.8;
  let selectedSeatId = null;
  let selectedAreaId = null;
  let selectedPersonId = null;
  let editorMode = 'seat';
  let dirty = false;
  let state = loadState();
  let versions = loadVersions();

  const perms = {
    admin:{assign:true,layout:true,data:true,publish:true},
    adminOffice:{assign:true,layout:true,data:true,publish:true},
    hrbp:{assign:true,layout:false,data:false,publish:false},
    leader:{assign:false,layout:false,data:false,publish:false},
    employee:{assign:false,layout:false,data:false,publish:false}
  };

  function seedState(){
    const depts = [
      {id:'D1',name:'软件平台部',org1:'研发中心',org2:'软件平台部',color:0},
      {id:'D2',name:'硬件研发部',org1:'研发中心',org2:'硬件研发部',color:1},
      {id:'D3',name:'机械结构部',org1:'研发中心',org2:'机械结构部',color:2},
      {id:'D4',name:'产品与项目部',org1:'研发中心',org2:'产品与项目部',color:3},
      {id:'D5',name:'测试与质量部',org1:'研发中心',org2:'测试与质量部',color:4}
    ];
    const surnames=['张','李','王','陈','赵','周','吴','徐','孙','胡','朱','高','林','何','郭','马','罗','梁','宋','郑'];
    const names=['晨','宇','峰','琪','凯','宁','航','博','睿','妍','辰','杰','昊','璇','川','霖','凡','一','然','铭'];
    const teams={D1:['算法组','平台组','应用组'],D2:['电气组','嵌入式组'],D3:['本体组','传动组'],D4:['产品组','项目组'],D5:['测试组','质量组']};
    const roles={D1:['算法工程师','软件工程师','平台工程师'],D2:['硬件工程师','嵌入式工程师'],D3:['机械工程师','结构工程师'],D4:['产品经理','项目经理'],D5:['测试工程师','质量工程师']};
    const people=[]; let idx=1;
    depts.forEach((d,di)=>{
      const count=[22,16,14,8,8][di];
      for(let i=0;i<count;i++){
        const nm=surnames[(idx*3)%surnames.length]+names[(idx*7)%names.length];
        people.push({id:'P'+String(idx).padStart(3,'0'),name:nm,deptId:d.id,team:teams[d.id][i%teams[d.id].length],role:roles[d.id][i%roles[d.id].length],employmentStatus:i===count-1&&di<3?'待入职':'在职'}); idx++;
      }
    });
    const areas5=[
      {id:'A1',name:'软件平台部',type:'team',x:50,y:70,w:430,h:280,deptId:'D1'},
      {id:'A2',name:'硬件研发部',type:'team',x:520,y:70,w:300,h:280,deptId:'D2'},
      {id:'A3',name:'机械结构部',type:'team',x:850,y:70,w:300,h:280,deptId:'D3'},
      {id:'A4',name:'产品与项目部',type:'team',x:50,y:430,w:250,h:240,deptId:'D4'},
      {id:'A5',name:'测试与质量部',type:'team',x:330,y:430,w:250,h:240,deptId:'D5'},
      {id:'A6',name:'会议室 M1',type:'meeting',x:640,y:430,w:180,h:110,deptId:null},
      {id:'A7',name:'茶水 / 休闲',type:'public',x:850,y:430,w:300,h:110,deptId:null},
      {id:'A8',name:'公共协作区',type:'public',x:640,y:570,w:510,h:100,deptId:null}
    ];
    const areas6=[
      {id:'B1',name:'扩展办公区',type:'team',x:70,y:70,w:650,h:520,deptId:null},
      {id:'B2',name:'项目室',type:'meeting',x:780,y:70,w:330,h:200,deptId:null},
      {id:'B3',name:'公共区',type:'public',x:780,y:330,w:330,h:260,deptId:null}
    ];
    function makeSeats(prefix, specs){
      let seats=[], n=1;
      specs.forEach(s=>{
        for(let r=0;r<s.rows;r++) for(let c=0;c<s.cols;c++){
          seats.push({id:`${prefix}-${String(n++).padStart(3,'0')}`,x:s.x+c*s.dx,y:s.y+r*s.dy,w:58,h:42,rotation:0,deptId:s.deptId,status:'free',personId:null,areaId:s.areaId});
        }
      });
      return seats;
    }
    const seats5=makeSeats('5F',[
      {x:80,y:120,rows:4,cols:7,dx:54,dy:55,deptId:'D1',areaId:'A1'},
      {x:550,y:120,rows:4,cols:5,dx:50,dy:55,deptId:'D2',areaId:'A2'},
      {x:880,y:120,rows:4,cols:4,dx:58,dy:55,deptId:'D3',areaId:'A3'},
      {x:80,y:490,rows:3,cols:4,dx:55,dy:55,deptId:'D4',areaId:'A4'},
      {x:360,y:490,rows:3,cols:4,dx:55,dy:55,deptId:'D5',areaId:'A5'}
    ]);
    const seats6=makeSeats('6F', [{x:110,y:130,rows:7,cols:10,dx:56,dy:58,deptId:null,areaId:'B1'}]);
    // assign active people sequentially to matching department seats; pending hires remain unassigned/reserved
    depts.forEach(d=>{
      const pp=people.filter(p=>p.deptId===d.id && p.employmentStatus==='在职');
      const ss=seats5.filter(s=>s.deptId===d.id);
      pp.forEach((p,i)=>{ if(ss[i]){ss[i].personId=p.id;ss[i].status='occupied';} });
      const pending=people.filter(p=>p.deptId===d.id && p.employmentStatus==='待入职');
      pending.forEach((p,i)=>{const target=ss[pp.length+i]; if(target){target.status='pending';target.personId=p.id;}});
    });
    // add some reserved and disabled seats
    seats5.filter(s=>s.status==='free').slice(0,4).forEach(s=>s.status='reserved');
    seats6.slice(0,5).forEach(s=>s.status='reserved');
    seats6.slice(-3).forEach(s=>s.status='disabled');
    return {sites:[{name:'上海总部',floors:[{name:'5F',width:1200,height:760,areas:areas5,seats:seats5},{name:'6F',width:1200,height:760,areas:areas6,seats:seats6}]}],depts,people,updatedAt:new Date().toISOString()};
  }
  function loadState(){try{return JSON.parse(localStorage.getItem(STORAGE_KEY))||seedState()}catch(e){return seedState()}}
  function loadVersions(){try{return JSON.parse(localStorage.getItem(VERSION_KEY))||[]}catch(e){return[]}}
  function persist(){state.updatedAt=new Date().toISOString();localStorage.setItem(STORAGE_KEY,JSON.stringify(state));dirty=true;updateDirtyUI();}
  function saveVersions(){localStorage.setItem(VERSION_KEY,JSON.stringify(versions));}
  function updateDirtyUI(){const btn=document.getElementById('saveDraftBtn');if(btn)btn.textContent=dirty?'保存草稿 ·':'保存草稿';}
  function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._tm);t._tm=setTimeout(()=>t.classList.remove('show'),1800)}
  function getFloor(){return state.sites.find(s=>s.name===currentSite).floors.find(f=>f.name===currentFloor)}
  function dept(id){return state.depts.find(d=>d.id===id)}
  function person(id){return state.people.find(p=>p.id===id)}
  function seatById(id){return getFloor().seats.find(s=>s.id===id)}
  function areaById(id){return getFloor().areas.find(a=>a.id===id)}
  function personSeat(pid){for(const site of state.sites)for(const fl of site.floors){const s=fl.seats.find(x=>x.personId===pid);if(s)return{site:site.name,floor:fl.name,seat:s}}return null}
  function can(key){return !!perms[currentRole][key]}
  function escapeHtml(s){return String(s??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
  function dateText(iso){return new Date(iso).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})}
  function deptColor(id){const d=dept(id);return d?palette[d.color%palette.length]:'#f3f4f6'}
  function deptTextColor(id){const d=dept(id);return d?deptText[d.color%deptText.length]:'#666'}

  function init(){
    renderNav(); fillSiteFloor(); bindHeader(); render();
  }
  function renderNav(){
    document.getElementById('nav').innerHTML=navItems.map(([id,ic,label])=>`<button class="nav-btn ${currentView===id?'active':''}" data-view="${id}"><span class="nav-icon">${ic}</span><span>${label}</span></button>`).join('');
    document.querySelectorAll('.nav-btn').forEach(b=>b.addEventListener('click',()=>{currentView=b.dataset.view;selectedSeatId=null;selectedAreaId=null;renderNav();render();}));
  }
  function fillSiteFloor(){
    const s=document.getElementById('siteSelect');s.innerHTML=state.sites.map(x=>`<option>${escapeHtml(x.name)}</option>`).join('');s.value=currentSite;
    const f=document.getElementById('floorSelect');const site=state.sites.find(x=>x.name===currentSite);f.innerHTML=site.floors.map(x=>`<option>${escapeHtml(x.name)}</option>`).join('');if(!site.floors.some(x=>x.name===currentFloor))currentFloor=site.floors[0].name;f.value=currentFloor;
  }
  function bindHeader(){
    document.getElementById('roleSelect').value=currentRole;
    document.getElementById('roleSelect').addEventListener('change',e=>{currentRole=e.target.value;render();updateHeaderPerms();toast('已切换权限预览')});
    document.getElementById('siteSelect').addEventListener('change',e=>{currentSite=e.target.value;fillSiteFloor();render()});
    document.getElementById('floorSelect').addEventListener('change',e=>{currentFloor=e.target.value;selectedSeatId=null;selectedAreaId=null;render()});
    document.getElementById('saveDraftBtn').addEventListener('click',()=>{localStorage.setItem(STORAGE_KEY,JSON.stringify(state));dirty=false;updateDirtyUI();toast('草稿已保存到本地浏览器')});
    document.getElementById('publishBtn').addEventListener('click',publishCurrent);
    updateHeaderPerms();
  }
  function updateHeaderPerms(){document.getElementById('publishBtn').disabled=!can('publish');document.getElementById('saveDraftBtn').disabled=!(can('assign')||can('layout'));}
  function titleForView(){return Object.fromEntries(navItems.map(x=>[x[0],x[2]]))[currentView]}
  function render(){
    document.getElementById('pageTitle').textContent=titleForView();updateHeaderPerms();
    const root=document.getElementById('viewRoot');
    if(currentView==='dashboard')renderDashboard(root);
    if(currentView==='map')renderMap(root,false);
    if(currentView==='people')renderPeople(root);
    if(currentView==='layout')renderLayout(root);
    if(currentView==='data')renderData(root);
    if(currentView==='versions')renderVersions(root);
  }

  function stats(){
    const floor=getFloor();const total=floor.seats.length;const occupied=floor.seats.filter(s=>s.status==='occupied').length;const pending=floor.seats.filter(s=>s.status==='pending').length;const reserved=floor.seats.filter(s=>s.status==='reserved').length;const disabled=floor.seats.filter(s=>s.status==='disabled').length;const free=total-occupied-pending-reserved-disabled;return{total,occupied,pending,reserved,disabled,free,usage:total?Math.round((occupied+pending)/Math.max(1,total-disabled)*100):0}
  }
  function renderDashboard(root){
    const st=stats();const floor=getFloor();
    const deptRows=state.depts.map(d=>{
      const seats=floor.seats.filter(s=>s.deptId===d.id);const used=seats.filter(s=>s.status==='occupied'||s.status==='pending').length;const cap=seats.filter(s=>s.status!=='disabled').length;const ppl=state.people.filter(p=>p.deptId===d.id&&p.employmentStatus==='在职').length;const pending=state.people.filter(p=>p.deptId===d.id&&p.employmentStatus==='待入职').length;
      return {d,used,cap,ppl,pending,free:Math.max(0,cap-used)};
    });
    const alerts=deptRows.filter(x=>x.pending>x.free);
    root.innerHTML=`
      <div class="grid kpi-grid">
        ${kpi('总工位',st.total,'当前楼层全部工位')}${kpi('已使用',st.occupied,`使用率 ${st.usage}%`)}${kpi('空闲',st.free,'可立即安排')}${kpi('待入职',st.pending,'已预留工位')}${kpi('部门预留',st.reserved,'暂不分配')}
      </div>
      <div class="grid split-2" style="margin-top:16px">
        <div class="card pad"><div class="section-head"><div><h2>部门工位容量</h2><p>人员落位与空间容量的实时关系</p></div><button class="btn small" id="goMap">查看地图</button></div>
          ${deptRows.map(x=>`<div class="dept-row"><div><b>${escapeHtml(x.d.name)}</b><div class="note">在职 ${x.ppl} · 待入职 ${x.pending}</div></div><div><div class="dept-bar"><span style="width:${x.cap?Math.min(100,Math.round(x.used/x.cap*100)):0}%;background:${deptTextColor(x.d.id)}"></span></div><div class="note" style="margin-top:4px">占用 ${x.used} / ${x.cap}</div></div><div style="text-align:right"><b>${x.free}</b><div class="note">可用</div></div></div>`).join('')}
        </div>
        <div class="grid" style="align-content:start">
          <div class="card pad"><div class="section-head"><div><h2>空间诊断</h2><p>根据现有人员与工位自动提示</p></div></div>
            ${alerts.length?alerts.map(x=>`<div class="warning-box" style="margin-bottom:8px"><b>${escapeHtml(x.d.name)}</b> 待入职 ${x.pending} 人，可用工位 ${x.free} 个，预计缺口 ${x.pending-x.free} 个。</div>`).join(''):`<div class="success-box">当前楼层没有发现明显的部门工位容量缺口。</div>`}
            <div class="note" style="margin-top:12px">提示：部门跨区域散落、连续空位、容量紧张等规则可在后续版本继续扩展。</div>
          </div>
          <div class="card pad"><div class="section-head"><div><h2>当前版本</h2><p>布局变更采用草稿 → 发布机制</p></div></div>${publishedInfo()}</div>
        </div>
      </div>`;
    document.getElementById('goMap').onclick=()=>{currentView='map';renderNav();render()};
  }
  function kpi(label,value,sub){return `<div class="card kpi"><div class="label">${label}</div><div class="value">${value}</div><div class="sub">${sub}</div></div>`}
  function publishedInfo(){const p=localStorage.getItem(PUBLISHED_KEY);if(!p)return `<div class="note">尚未发布正式版本。当前浏览器数据为工作草稿。</div>`;const v=JSON.parse(p);return `<div><b>${escapeHtml(v.name)}</b><div class="note" style="margin-top:5px">发布时间 ${dateText(v.createdAt)}</div></div>`}

  function mapFiltersHtml(){return `<div class="card filters">
    <div class="filter-group"><div class="filter-title">查找人员</div><input id="mapSearch" class="search" style="width:100%;min-width:0" placeholder="姓名 / 工位编号" /></div>
    <div class="filter-group"><div class="filter-title">部门</div><label class="check-row"><input type="checkbox" data-dept="all" checked> 全部部门</label>${state.depts.map(d=>`<label class="check-row"><input type="checkbox" data-dept="${d.id}" checked><span class="legend-dot" style="background:${deptTextColor(d.id)}"></span>${escapeHtml(d.name)}</label>`).join('')}</div>
    <div class="filter-group"><div class="filter-title">工位状态</div>${[['occupied','已使用'],['free','空闲'],['pending','待入职'],['reserved','预留'],['disabled','禁用']].map(x=>`<label class="check-row"><input type="checkbox" data-status="${x[0]}" checked> ${x[1]}</label>`).join('')}</div>
    <div class="note">点击工位查看详情。管理员 / 行政 / HRBP 可调整人员；布局位置仅在“布局编辑”中修改。</div>
  </div>`}
  function renderMap(root,isEditor){
    root.innerHTML=`<div class="grid split-3">${isEditor?editorLeftHtml():mapFiltersHtml()}<div class="card canvas-card">${canvasTopHtml(isEditor)}<div class="canvas-wrap"><div class="canvas-viewport" id="canvasViewport"><div class="floor-canvas" id="floorCanvas"></div></div></div></div><div class="card detail-panel" id="detailPanel"></div></div>`;
    drawCanvas(isEditor);bindCanvasTop(isEditor); if(isEditor)bindEditorControls(); else bindMapFilters(); renderDetail(isEditor);
  }
  function canvasTopHtml(isEditor){return `<div class="canvas-top"><div><b>${escapeHtml(currentSite)} · ${escapeHtml(currentFloor)}</b><div class="note">${isEditor?'布局编辑模式：拖动工位 / 区域改变位置':'可视化查看部门与人员落位'}</div></div><div class="toolbar"><button class="btn small" id="zoomOut">－</button><span class="note" id="zoomText">${Math.round(zoom*100)}%</span><button class="btn small" id="zoomIn">＋</button><button class="btn small" id="fitBtn">适配</button></div></div>`}
  function bindCanvasTop(isEditor){document.getElementById('zoomOut').onclick=()=>setZoom(zoom-.1);document.getElementById('zoomIn').onclick=()=>setZoom(zoom+.1);document.getElementById('fitBtn').onclick=()=>{zoom=.72;applyZoom()};applyZoom()}
  function setZoom(v){zoom=Math.max(.45,Math.min(1.4,v));applyZoom()}
  function applyZoom(){const vp=document.getElementById('canvasViewport');if(vp){vp.style.width=`${1200*zoom}px`;vp.style.height=`${760*zoom}px`;const c=document.getElementById('floorCanvas');c.style.transform=`scale(${zoom})`;c.style.transformOrigin='top left'}const z=document.getElementById('zoomText');if(z)z.textContent=Math.round(zoom*100)+'%'}
  function seatLabel(s){const p=person(s.personId);if(s.status==='free')return `<span class="seat-id">${s.id}</span><span class="seat-name">空闲</span>`;if(s.status==='reserved')return `<span class="seat-id">${s.id}</span><span class="seat-name">部门预留</span>`;if(s.status==='disabled')return `<span class="seat-id">${s.id}</span><span class="seat-name">禁用</span>`;return `<span class="seat-id">${s.id}</span><span class="seat-name">${escapeHtml(p?p.name:'未命名')}</span><span class="seat-team">${escapeHtml(p?p.team:'')}</span>`}
  function drawCanvas(isEditor){
    const c=document.getElementById('floorCanvas'),floor=getFloor();c.style.width=floor.width+'px';c.style.height=floor.height+'px';
    c.innerHTML=floor.areas.map(a=>`<div class="area-block ${selectedAreaId===a.id?'selected':''}" data-area="${a.id}" style="left:${a.x}px;top:${a.y}px;width:${a.w}px;height:${a.h}px;${a.deptId?`background:${deptColor(a.deptId)}55;border-color:${deptTextColor(a.deptId)}66`:''}"><span class="area-name">${escapeHtml(a.name)}</span></div>`).join('')+
      floor.seats.map(s=>{const p=person(s.personId);const depId=s.deptId||(p&&p.deptId);const bg=s.status==='free'?'#f7f8fa':s.status==='disabled'?'#eeeeee':deptColor(depId);const tc=s.status==='free'||s.status==='disabled'?'#6f7680':deptTextColor(depId);return `<div tabindex="0" role="button" class="seat ${s.status==='free'?'free':''} ${s.status==='disabled'?'disabled-seat':''} ${selectedSeatId===s.id?'selected':''}" data-seat="${s.id}" data-dept="${depId||''}" data-status="${s.status}" style="left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px;background:${bg};color:${tc};transform:rotate(${s.rotation||0}deg)">${seatLabel(s)}</div>`}).join('');
    c.querySelectorAll('.seat').forEach(el=>{
      el.addEventListener('click',e=>{e.stopPropagation();selectedSeatId=el.dataset.seat;selectedAreaId=null;selectedPersonId=null;drawCanvas(isEditor);renderDetail(isEditor)});
      el.addEventListener('keydown',e=>{if(e.key==='Enter'){el.click()}});
      if(isEditor&&can('layout'))makeDraggable(el,'seat');
    });
    c.querySelectorAll('.area-block').forEach(el=>{el.addEventListener('click',e=>{if(!isEditor)return;e.stopPropagation();selectedAreaId=el.dataset.area;selectedSeatId=null;drawCanvas(true);renderDetail(true)});if(isEditor&&can('layout'))makeDraggable(el,'area')});
    c.onclick=()=>{selectedSeatId=null;selectedAreaId=null;drawCanvas(isEditor);renderDetail(isEditor)};
  }
  function makeDraggable(el,type){
    el.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;e.preventDefault();el.setPointerCapture(e.pointerId);const obj=type==='seat'?seatById(el.dataset.seat):areaById(el.dataset.area);const sx=e.clientX,sy=e.clientY,ox=obj.x,oy=obj.y;el.classList.add('dragging');
      const move=ev=>{const dx=(ev.clientX-sx)/zoom,dy=(ev.clientY-sy)/zoom;obj.x=Math.round((ox+dx)/10)*10;obj.y=Math.round((oy+dy)/10)*10;obj.x=Math.max(0,Math.min(1200-(obj.w||58),obj.x));obj.y=Math.max(0,Math.min(760-(obj.h||42),obj.y));el.style.left=obj.x+'px';el.style.top=obj.y+'px'};
      const up=ev=>{el.releasePointerCapture(e.pointerId);el.classList.remove('dragging');el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);persist();renderDetail(true)};
      el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);
    });
  }
  function bindMapFilters(){
    const all=document.querySelector('[data-dept="all"]');
    all.addEventListener('change',()=>{document.querySelectorAll('[data-dept]:not([data-dept="all"])').forEach(x=>x.checked=all.checked);applyMapFilters()});
    document.querySelectorAll('[data-dept]:not([data-dept="all"]),[data-status]').forEach(x=>x.addEventListener('change',applyMapFilters));
    document.getElementById('mapSearch').addEventListener('input',applyMapFilters);
  }
  function applyMapFilters(){
    const ds=[...document.querySelectorAll('[data-dept]:not([data-dept="all"]):checked')].map(x=>x.dataset.dept);const ss=[...document.querySelectorAll('[data-status]:checked')].map(x=>x.dataset.status);const q=document.getElementById('mapSearch').value.trim().toLowerCase();
    document.querySelectorAll('.seat').forEach(el=>{const s=seatById(el.dataset.seat),p=person(s.personId);const matchesDept=!s.deptId||ds.includes(s.deptId);const matchesStatus=ss.includes(s.status);const matchesQ=!q||s.id.toLowerCase().includes(q)||(p&&p.name.toLowerCase().includes(q));el.style.display=matchesDept&&matchesStatus&&matchesQ?'flex':'none'});
  }
  function renderDetail(isEditor){
    const panel=document.getElementById('detailPanel');if(!panel)return;
    if(selectedSeatId){const s=seatById(selectedSeatId),p=person(s.personId),d=dept(s.deptId||(p&&p.deptId));panel.innerHTML=`<div class="detail-title">${escapeHtml(s.id)}</div><div class="detail-sub">${d?escapeHtml(d.name):'未绑定部门'} · ${statusName(s.status)}</div><div class="meta-list"><div class="meta-row"><span>人员</span><b>${p?escapeHtml(p.name):'—'}</b></div><div class="meta-row"><span>岗位</span><b>${p?escapeHtml(p.role):'—'}</b></div><div class="meta-row"><span>小组</span><b>${p?escapeHtml(p.team):'—'}</b></div><div class="meta-row"><span>状态</span><b>${statusName(s.status)}</b></div><div class="meta-row"><span>坐标</span><b>${s.x}, ${s.y}</b></div></div>${isEditor?seatEditorHtml(s):seatActionsHtml(s,p)}`;bindDetailActions(isEditor,s,p);return}
    if(isEditor&&selectedAreaId){const a=areaById(selectedAreaId);panel.innerHTML=`<div class="detail-title">${escapeHtml(a.name)}</div><div class="detail-sub">区域组件</div>${areaEditorHtml(a)}`;bindAreaDetail(a);return}
    panel.innerHTML=`<div class="empty-state">${isEditor?'选择一个工位或区域后，可在这里精确编辑尺寸、部门和属性。':'点击任意工位查看人员、部门与状态信息。'}</div>`;
  }
  function seatActionsHtml(s,p){if(!can('assign'))return `<div class="note" style="margin-top:14px">当前权限为只读。</div>`;return `<div class="panel-actions"><button class="btn small" id="assignBtn">${p?'更换人员':'安排人员'}</button>${p?'<button class="btn small" id="clearBtn">清空工位</button>':''}<button class="btn small" id="toggleReserveBtn">${s.status==='reserved'?'取消预留':'设为预留'}</button></div>`}
  function seatEditorHtml(s){if(!can('layout'))return `<div class="note" style="margin-top:14px">当前权限不可编辑布局。</div>`;return `<div style="margin-top:16px" class="property-grid"><div class="field"><label>X</label><input id="seatX" type="number" value="${s.x}"></div><div class="field"><label>Y</label><input id="seatY" type="number" value="${s.y}"></div><div class="field"><label>宽</label><input id="seatW" type="number" value="${s.w}"></div><div class="field"><label>高</label><input id="seatH" type="number" value="${s.h}"></div><div class="field full"><label>部门</label><select id="seatDept"><option value="">未绑定</option>${state.depts.map(d=>`<option value="${d.id}" ${d.id===s.deptId?'selected':''}>${escapeHtml(d.name)}</option>`).join('')}</select></div></div><div class="panel-actions"><button class="btn small" id="applySeatProp">应用属性</button><button class="btn small" id="rotateSeat">旋转90°</button><button class="btn small" id="cloneSeat">复制</button><button class="btn small danger" id="deleteSeat">删除</button></div>`}
  function areaEditorHtml(a){if(!can('layout'))return `<div class="note">当前权限不可编辑布局。</div>`;return `<div class="property-grid"><div class="field full"><label>区域名称</label><input id="areaName" value="${escapeHtml(a.name)}"></div><div class="field"><label>X</label><input id="areaX" type="number" value="${a.x}"></div><div class="field"><label>Y</label><input id="areaY" type="number" value="${a.y}"></div><div class="field"><label>宽</label><input id="areaW" type="number" value="${a.w}"></div><div class="field"><label>高</label><input id="areaH" type="number" value="${a.h}"></div><div class="field full"><label>归属部门</label><select id="areaDept"><option value="">公共区域</option>${state.depts.map(d=>`<option value="${d.id}" ${d.id===a.deptId?'selected':''}>${escapeHtml(d.name)}</option>`).join('')}</select></div></div><div class="panel-actions"><button class="btn small" id="applyAreaProp">应用属性</button><button class="btn small danger" id="deleteArea">删除区域</button></div>`}
  function bindDetailActions(isEditor,s,p){
    if(isEditor){if(!can('layout'))return;document.getElementById('applySeatProp').onclick=()=>{s.x=+document.getElementById('seatX').value||0;s.y=+document.getElementById('seatY').value||0;s.w=Math.max(30,+document.getElementById('seatW').value||58);s.h=Math.max(24,+document.getElementById('seatH').value||42);s.deptId=document.getElementById('seatDept').value||null;persist();drawCanvas(true);renderDetail(true)};document.getElementById('rotateSeat').onclick=()=>{s.rotation=((s.rotation||0)+90)%360;persist();drawCanvas(true);renderDetail(true)};document.getElementById('cloneSeat').onclick=()=>{const n={...s,id:nextSeatId(),x:s.x+20,y:s.y+20,personId:null,status:'free'};getFloor().seats.push(n);selectedSeatId=n.id;persist();drawCanvas(true);renderDetail(true)};document.getElementById('deleteSeat').onclick=()=>{if(s.personId&& !confirm('该工位当前有人，仍要删除工位吗？'))return;getFloor().seats=getFloor().seats.filter(x=>x.id!==s.id);selectedSeatId=null;persist();drawCanvas(true);renderDetail(true)};return}
    if(!can('assign'))return;
    const ab=document.getElementById('assignBtn');if(ab)ab.onclick=()=>openAssignPicker(s.id);
    const cb=document.getElementById('clearBtn');if(cb)cb.onclick=()=>{s.personId=null;s.status='free';persist();drawCanvas(false);renderDetail(false);toast('已清空工位')};
    const rb=document.getElementById('toggleReserveBtn');if(rb)rb.onclick=()=>{if(s.personId){toast('请先清空当前人员');return}s.status=s.status==='reserved'?'free':'reserved';persist();drawCanvas(false);renderDetail(false)};
  }
  function bindAreaDetail(a){if(!can('layout'))return;document.getElementById('applyAreaProp').onclick=()=>{a.name=document.getElementById('areaName').value.trim()||'未命名区域';a.x=+document.getElementById('areaX').value||0;a.y=+document.getElementById('areaY').value||0;a.w=Math.max(80,+document.getElementById('areaW').value||160);a.h=Math.max(60,+document.getElementById('areaH').value||100);a.deptId=document.getElementById('areaDept').value||null;persist();drawCanvas(true);renderDetail(true)};document.getElementById('deleteArea').onclick=()=>{getFloor().areas=getFloor().areas.filter(x=>x.id!==a.id);selectedAreaId=null;persist();drawCanvas(true);renderDetail(true)}}
  function statusName(s){return({occupied:'已使用',free:'空闲',pending:'待入职',reserved:'预留',disabled:'禁用'})[s]||s}

  function openAssignPicker(seatId){
    const s=seatById(seatId);const available=state.people.filter(p=>{const ps=personSeat(p.id);return !ps||ps.seat.id===seatId});
    const options=available.map(p=>`${p.id}｜${p.name}｜${dept(p.deptId).name}`).join('\n');
    const input=prompt(`输入人员ID进行安排：\n\n${options.slice(0,3500)}`);if(!input)return;const p=state.people.find(x=>x.id===input.trim());if(!p){toast('未找到该人员ID');return}assignPersonToSeat(p.id,seatId);
  }
  function assignPersonToSeat(pid,sid){
    if(!can('assign'))return;const target=seatById(sid),old=personSeat(pid);if(old&&old.seat.id!==sid){old.seat.personId=null;old.seat.status='free'}if(target.personId&&target.personId!==pid){const displaced=person(target.personId);if(!confirm(`该工位已有 ${displaced?displaced.name:'人员'}，确定替换吗？`))return}target.personId=pid;const p=person(pid);target.status=p&&p.employmentStatus==='待入职'?'pending':'occupied';target.deptId=p?p.deptId:target.deptId;persist();toast('人员工位已更新');render();
  }

  function renderPeople(root){
    const rows=state.people.map(p=>{const ps=personSeat(p.id);return{p,ps}});
    root.innerHTML=`<div class="card table-card"><div class="table-toolbar"><div><b>人员落位台账</b><div class="note">支持搜索、选中人员后分配工位；待入职人员可提前预留。</div></div><div class="toolbar"><input id="peopleSearch" class="search" placeholder="搜索姓名 / 部门 / 工位"><select id="peopleDept" class="search" style="min-width:160px"><option value="">全部部门</option>${state.depts.map(d=>`<option value="${d.id}">${escapeHtml(d.name)}</option>`).join('')}</select></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>姓名</th><th>部门</th><th>小组</th><th>岗位</th><th>状态</th><th>楼层</th><th>工位</th><th>操作</th></tr></thead><tbody id="peopleBody">${peopleRowsHtml(rows)}</tbody></table></div></div>`;
    const rerow=()=>{const q=document.getElementById('peopleSearch').value.toLowerCase(),did=document.getElementById('peopleDept').value;const filtered=rows.filter(({p,ps})=>(!did||p.deptId===did)&&(!q||[p.name,dept(p.deptId).name,p.team,p.role,ps?ps.seat.id:''].join(' ').toLowerCase().includes(q)));document.getElementById('peopleBody').innerHTML=peopleRowsHtml(filtered);bindPeopleRows()};
    document.getElementById('peopleSearch').oninput=rerow;document.getElementById('peopleDept').onchange=rerow;bindPeopleRows();
  }
  function peopleRowsHtml(rows){return rows.map(({p,ps})=>`<tr data-person="${p.id}"><td><b>${escapeHtml(p.name)}</b><div class="note">${p.id}</div></td><td>${escapeHtml(dept(p.deptId).name)}</td><td>${escapeHtml(p.team)}</td><td>${escapeHtml(p.role)}</td><td><span class="status-chip ${p.employmentStatus==='待入职'?'pending':''}">${escapeHtml(p.employmentStatus)}</span></td><td>${ps?escapeHtml(ps.floor):'—'}</td><td>${ps?escapeHtml(ps.seat.id):'未安排'}</td><td>${can('assign')?`<button class="btn small assign-person" data-id="${p.id}">${ps?'调整':'安排'}</button>`:'只读'}</td></tr>`).join('')}
  function bindPeopleRows(){document.querySelectorAll('.assign-person').forEach(b=>b.onclick=()=>{const p=person(b.dataset.id);const floor=getFloor();const options=floor.seats.filter(s=>['free','reserved'].includes(s.status)||s.personId===p.id).map(s=>s.id).join('\n');const sid=prompt(`为 ${p.name} 选择 ${currentFloor} 工位，输入工位编号：\n\n${options.slice(0,3500)}`);if(sid&&floor.seats.some(s=>s.id===sid.trim()))assignPersonToSeat(p.id,sid.trim());else if(sid)toast('工位编号无效')})}

  function editorLeftHtml(){return `<div class="card filters"><div class="filter-group"><div class="filter-title">编辑对象</div><div class="segmented"><button class="${editorMode==='seat'?'active':''}" data-editmode="seat">工位</button><button class="${editorMode==='area'?'active':''}" data-editmode="area">区域</button></div></div><div class="filter-group"><div class="filter-title">快速添加</div><div class="editor-tools"><button class="btn small" id="addSeat">+ 单工位</button><button class="btn small" id="add4">4人岛</button><button class="btn small" id="add6">6人岛</button><button class="btn small" id="add8">8人岛</button><button class="btn small" id="addArea" style="grid-column:1/-1">+ 新区域</button></div></div><div class="filter-group"><div class="filter-title">编辑规则</div><div class="note">拖动自动按 10px 网格吸附。右侧可精确修改位置、尺寸和部门。区域可作为部门块、会议室或公共区。</div></div>${!can('layout')?'<div class="warning-box">当前权限为只读，无法调整布局。</div>':''}</div>`}
  function renderLayout(root){renderMap(root,true)}
  function bindEditorControls(){
    document.querySelectorAll('[data-editmode]').forEach(b=>b.onclick=()=>{editorMode=b.dataset.editmode;render()});
    ['addSeat','add4','add6','add8','addArea'].forEach(id=>{const el=document.getElementById(id);if(el)el.disabled=!can('layout')});
    if(!can('layout'))return;
    document.getElementById('addSeat').onclick=()=>addSeat(600,360);
    document.getElementById('add4').onclick=()=>addIsland(2,2);
    document.getElementById('add6').onclick=()=>addIsland(3,2);
    document.getElementById('add8').onclick=()=>addIsland(4,2);
    document.getElementById('addArea').onclick=()=>{const id='AR'+Date.now().toString().slice(-6);getFloor().areas.push({id,name:'新区域',type:'team',x:580,y:320,w:260,h:180,deptId:null});selectedAreaId=id;selectedSeatId=null;persist();drawCanvas(true);renderDetail(true)};
  }
  function nextSeatId(){const prefix=currentFloor;let max=0;getFloor().seats.forEach(s=>{const m=s.id.match(/-(\d+)$/);if(m)max=Math.max(max,+m[1])});return `${prefix}-${String(max+1).padStart(3,'0')}`}
  function addSeat(x,y){const s={id:nextSeatId(),x,y,w:58,h:42,rotation:0,deptId:null,status:'free',personId:null,areaId:null};getFloor().seats.push(s);selectedSeatId=s.id;selectedAreaId=null;persist();drawCanvas(true);renderDetail(true)}
  function addIsland(rows,cols){const startX=600,startY=320;for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){getFloor().seats.push({id:nextSeatId(),x:startX+c*68,y:startY+r*54,w:58,h:42,rotation:0,deptId:null,status:'free',personId:null,areaId:null})}persist();drawCanvas(true);renderDetail(true);toast(`已添加 ${rows*cols} 个工位`)}

  function renderData(root){
    root.innerHTML=`<div class="grid split-2"><div class="card pad"><div class="section-head"><div><h2>数据导出</h2><p>本地备份、人员台账与工位关系</p></div></div><div class="data-actions"><div class="action-card"><h3>完整 JSON 备份</h3><p>包含地点、楼层、区域、工位、人员、部门与状态。</p><button class="btn small" id="exportJson">导出 JSON</button></div><div class="action-card"><h3>人员 CSV</h3><p>导出人员基础信息，可直接用 Excel 打开。</p><button class="btn small" id="exportPeople">导出人员 CSV</button></div><div class="action-card"><h3>工位 CSV</h3><p>导出当前楼层工位编号、坐标、状态和人员。</p><button class="btn small" id="exportSeats">导出工位 CSV</button></div><div class="action-card"><h3>下载导入模板</h3><p>下载人员与工位关系的 CSV 模板。</p><button class="btn small" id="downloadTemplate">下载模板</button></div></div></div><div class="card pad"><div class="section-head"><div><h2>数据导入</h2><p>适合初始化、批量更新与跨设备迁移</p></div></div><div class="file-zone"><h3>导入完整 JSON</h3><p>将此前导出的 JSON 重新载入。导入会覆盖当前本地草稿，建议先备份。</p><button class="btn" id="importJson">选择 JSON 文件</button></div><div class="file-zone" style="margin-top:12px"><h3>导入人员 CSV</h3><p>字段：id,name,deptId,team,role,employmentStatus。相同 id 会更新，不存在则新增。</p><button class="btn" id="importPeople">选择 CSV 文件</button></div>${!can('data')?'<div class="warning-box" style="margin-top:12px">当前权限无法导入或覆盖数据。</div>':''}</div></div>`;
    document.getElementById('exportJson').onclick=()=>download('fourier-space-backup.json',JSON.stringify(state,null,2),'application/json');
    document.getElementById('exportPeople').onclick=exportPeopleCsv;document.getElementById('exportSeats').onclick=exportSeatCsv;document.getElementById('downloadTemplate').onclick=downloadTemplate;
    document.getElementById('importJson').disabled=!can('data');document.getElementById('importPeople').disabled=!can('data');
    document.getElementById('importJson').onclick=()=>pickFile('.json',importJson);document.getElementById('importPeople').onclick=()=>pickFile('.csv',importPeopleCsv);
  }
  function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
  function csvVal(v){const s=String(v??'');return /[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s}
  function exportPeopleCsv(){const head=['id','name','deptId','deptName','team','role','employmentStatus','seat'];const lines=[head.join(',')];state.people.forEach(p=>{const ps=personSeat(p.id);lines.push([p.id,p.name,p.deptId,dept(p.deptId)?.name,p.team,p.role,p.employmentStatus,ps?ps.seat.id:''].map(csvVal).join(','))});download('人员台账.csv',lines.join('\n'),'text/csv')}
  function exportSeatCsv(){const head=['seatId','site','floor','x','y','width','height','deptId','deptName','status','personId','personName'];const lines=[head.join(',')];getFloor().seats.forEach(s=>{const p=person(s.personId);lines.push([s.id,currentSite,currentFloor,s.x,s.y,s.w,s.h,s.deptId,dept(s.deptId)?.name,s.status,s.personId,p?.name].map(csvVal).join(','))});download(`${currentFloor}_工位台账.csv`,lines.join('\n'),'text/csv')}
  function downloadTemplate(){download('人员导入模板.csv','id,name,deptId,team,role,employmentStatus\nP900,示例员工,D1,算法组,算法工程师,在职','text/csv')}
  function pickFile(accept,handler){const input=document.getElementById('fileInput');input.accept=accept;input.value='';input.onchange=()=>{const f=input.files[0];if(!f)return;const r=new FileReader();r.onload=()=>handler(r.result);r.readAsText(f,'utf-8')};input.click()}
  function importJson(txt){try{const obj=JSON.parse(txt);if(!obj.sites||!obj.people||!obj.depts)throw new Error();if(!confirm('确认覆盖当前本地草稿吗？'))return;state=obj;localStorage.setItem(STORAGE_KEY,JSON.stringify(state));fillSiteFloor();dirty=false;render();toast('JSON 数据已导入')}catch(e){toast('JSON 格式不正确')}}
  function parseCsv(text){const rows=[];let row=[],cur='',quote=false;for(let i=0;i<text.length;i++){const ch=text[i],n=text[i+1];if(ch==='"'&&quote&&n==='"'){cur+='"';i++}else if(ch==='"'){quote=!quote}else if(ch===','&&!quote){row.push(cur);cur=''}else if((ch==='\n'||ch==='\r')&&!quote){if(ch==='\r'&&n==='\n')i++;row.push(cur);if(row.some(x=>x!==''))rows.push(row);row=[];cur=''}else cur+=ch}row.push(cur);if(row.some(x=>x!==''))rows.push(row);return rows}
  function importPeopleCsv(txt){try{const rows=parseCsv(txt.replace(/^\ufeff/,''));const head=rows.shift();const idx=Object.fromEntries(head.map((h,i)=>[h.trim(),i]));let n=0;rows.forEach(r=>{const id=r[idx.id]?.trim();if(!id)return;const item={id,name:r[idx.name]?.trim()||id,deptId:r[idx.deptId]?.trim()||'D1',team:r[idx.team]?.trim()||'',role:r[idx.role]?.trim()||'',employmentStatus:r[idx.employmentStatus]?.trim()||'在职'};const old=state.people.find(p=>p.id===id);if(old)Object.assign(old,item);else state.people.push(item);n++});persist();render();toast(`已导入 / 更新 ${n} 人`)}catch(e){toast('CSV 导入失败，请检查模板字段')}}

  function publishCurrent(){if(!can('publish'))return;const name=prompt('输入发布版本名称',`布局 ${currentFloor} · ${new Date().toLocaleDateString('zh-CN')}`);if(!name)return;const v={id:'V'+Date.now(),name,createdAt:new Date().toISOString(),site:currentSite,floor:currentFloor,type:'published',snapshot:JSON.parse(JSON.stringify(state))};versions.unshift(v);versions=versions.slice(0,30);saveVersions();localStorage.setItem(PUBLISHED_KEY,JSON.stringify({id:v.id,name:v.name,createdAt:v.createdAt}));dirty=false;localStorage.setItem(STORAGE_KEY,JSON.stringify(state));updateDirtyUI();toast('当前布局已发布');if(currentView==='versions')render()}
  function renderVersions(root){
    root.innerHTML=`<div class="grid split-2"><div class="card pad"><div class="section-head"><div><h2>布局版本</h2><p>发布前可持续编辑草稿；发布后保留完整快照</p></div><button class="btn small" id="newSnapshot">保存快照</button></div>${versions.length?versions.map(v=>`<div class="version-item"><div><div class="version-name">${escapeHtml(v.name)} ${v.type==='published'?'<span class="badge published">已发布</span>':'<span class="badge">快照</span>'}</div><div class="version-meta">${dateText(v.createdAt)} · ${escapeHtml(v.site)} ${escapeHtml(v.floor)}</div></div><div class="toolbar"><button class="btn small preview-v" data-id="${v.id}">查看摘要</button><button class="btn small restore-v" data-id="${v.id}" ${!can('data')?'disabled':''}>恢复</button></div></div>`).join(''):'<div class="empty-state">暂时没有版本记录。发布当前布局或保存快照后会出现在这里。</div>'}</div><div class="card pad"><div class="section-head"><div><h2>版本机制</h2><p>避免工位调整误操作直接影响正式地图</p></div></div><div class="meta-list"><div class="meta-row"><span>工作草稿</span><b>持续自动保存</b></div><div class="meta-row"><span>保存快照</span><b>手动留档</b></div><div class="meta-row"><span>发布版本</span><b>标记为正式布局</b></div><div class="meta-row"><span>历史恢复</span><b>恢复任意快照</b></div></div><div class="note" style="margin-top:14px">正式接入公司后台后，可把版本记录改为数据库审计日志，并记录操作人、发布时间与审批人。</div></div></div>`;
    document.getElementById('newSnapshot').onclick=()=>{const name=prompt('快照名称',`${currentFloor} 草稿快照`);if(!name)return;versions.unshift({id:'S'+Date.now(),name,createdAt:new Date().toISOString(),site:currentSite,floor:currentFloor,type:'snapshot',snapshot:JSON.parse(JSON.stringify(state))});saveVersions();render();toast('已保存快照')};
    document.querySelectorAll('.preview-v').forEach(b=>b.onclick=()=>{const v=versions.find(x=>x.id===b.dataset.id);const floor=v.snapshot.sites.find(s=>s.name===v.site)?.floors.find(f=>f.name===v.floor);alert(`${v.name}\n\n楼层：${v.site} ${v.floor}\n工位：${floor?.seats.length||0}\n区域：${floor?.areas.length||0}\n人员：${v.snapshot.people.length}\n时间：${new Date(v.createdAt).toLocaleString('zh-CN')}`)});
    document.querySelectorAll('.restore-v').forEach(b=>b.onclick=()=>{if(!can('data'))return;const v=versions.find(x=>x.id===b.dataset.id);if(!confirm(`确认恢复到「${v.name}」？当前草稿将被覆盖。`))return;state=JSON.parse(JSON.stringify(v.snapshot));localStorage.setItem(STORAGE_KEY,JSON.stringify(state));currentSite=v.site;currentFloor=v.floor;fillSiteFloor();dirty=false;render();toast('版本已恢复')});
  }

  init();
})();
