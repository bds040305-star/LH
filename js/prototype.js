/* LH 청약플러스 · Figma prototype, local demonstration only.
 * Native HTML templates, shared CSS, keyboard navigation, browser-local demo state.
 * No actual housing application, personal information transmission, or message delivery. */
(() => {
  "use strict";
  const {states, canonical, overlays, regions, conditionIds, mapIds, graph} = window.LH_PROTOTYPE;
  const app = document.getElementById("app"), modal = document.getElementById("modal-root"), toastNode = document.getElementById("toast");
  const $ = (s, r = document) => r.querySelector(s), $$ = (s,r=document) => [...r.querySelectorAll(s)];
  const store = "lh-figma-demo-v20261225";
  const initialState = () => ({region:"",mapRegion:"",applied:null,appliedMask:7,activeNotice:"figma-suwon",noticeProgress:{},saved:[],listMode:"all",mapMode:"all",returnToMap:false,deadlines:[],consent:false,signatureExample:false,rent:"매입임대",household:"청년 1인",income:false,filters:0,docs:7,qual:0,sent:false,opened:false,signed:false,signature:"",channel:"카카오톡",day:22,added:[],deadline:false});
  let data = initialState();
  try { data = {...data,...JSON.parse(sessionStorage.getItem(store)||"{}")}; } catch {}
  if(!data.activeNotice)data.activeNotice="figma-suwon";
  if(data.applied&&typeof data.appliedMask!=="number")data.appliedMask=7;
  function save(){try{sessionStorage.setItem(store,JSON.stringify(data));}catch{}}
  const conditionSet = new Set(["1108:5852",...conditionIds]);
  const docIds = ["1140:3927","1140:4041","1140:4154","1140:4267","1140:4380","1140:4493","1140:4606","1108:5916","1140:4719","1140:4834","1140:4949","1140:5064","1140:5179","1140:5294","1140:5409","1140:5524"];
  const docNames = ["주민등록등본","가족관계증명서","소득 증빙 서류","통장 사본"];
  const qualNames = ["청년 연령 기준","무주택·소득·자산 기준"];
  const detailIds = ["1108:5902","1140:1422","1140:1539","1140:1654","1140:1771","1140:1785","1140:1900","1140:2015"];
  const filterNames = ["수원시","매입임대","청년 1인"];
  const rentOptions=["전세임대","매입임대","분양"], householdOptions=["청년 1인","신혼부부","한부모"];
  // Figma's three original notices are retained. Missing combinations are
  // explicitly labelled interface-demo fixtures, not actual LH announcements.
  const demoNotices=[
    {id:"figma-suwon",region:"경기도",locality:"경기도 수원시",rent:"매입임대",household:"청년 1인",title:"수원시 청년 매입임대",subtitle:"예비입주자 모집",date:"2026.09.22"},
    {id:"figma-seoul",region:"서울특별시",locality:"서울 강서구",rent:"행복주택",household:"청년 1인",title:"서울 강서구 행복주택",subtitle:"예비입주자 모집",date:"2026.09.18"},
    {id:"figma-seongnam",region:"경기도",locality:"경기도 성남시",rent:"매입임대",household:"청년 1인",title:"성남시 매입임대",subtitle:"추가 입주자 모집",date:"2026.09.20",closingSoon:true}
  ];
  const householdLabel=h=>h==="청년 1인"?"청년":h;
  regions.filter(r=>r!=="전국").forEach((region,ri)=>rentOptions.forEach((rent,ti)=>householdOptions.forEach((household,hi)=>{
    if(demoNotices.some(n=>n.region===region&&n.rent===rent&&n.household===household))return;
    demoNotices.push({id:"demo-"+ri+"-"+ti+"-"+hi,region,locality:region,rent,household,title:region+" "+householdLabel(household)+" "+rent,subtitle:"모집 안내 (시연 예시)",date:"2026.09.22",example:true});
  })));
  const findNotice=id=>demoNotices.find(n=>n.id===id);
  const selectedNotice=()=>findNotice(data.activeNotice);
  const noticeKeys=["docs","qual","sent","opened","signed","signature","deadline","consent","signatureExample"];
  function chooseNotice(id){
    if(!findNotice(id)||data.activeNotice===id)return;
    data.noticeProgress||={};
    if(data.activeNotice)data.noticeProgress[data.activeNotice]=Object.fromEntries(noticeKeys.map(k=>[k,data[k]]));
    const fresh=initialState(),last=data.noticeProgress[id]||{}; if(id!=="figma-suwon")fresh.docs=0;
    noticeKeys.forEach(k=>{data[k]=last[k]??fresh[k]});
    data.activeNotice=id;save();
  }
  function conditionResults(){
    const a=data.applied;if(!a)return demoNotices.slice(0,3).filter(n=>(!(data.filters&1)||n.locality.includes("수원시"))&&(!(data.filters&2)||n.rent==="매입임대")&&(!(data.filters&4)||n.household==="청년 1인"));
    const mask=data.appliedMask??7;
    return demoNotices.filter(n=>(!(mask&1)||a.region==="전국"||n.region===a.region)&&(!(mask&2)||n.rent===a.rent)&&(!(mask&4)||n.household===a.household));
  }
  let appliedCardTemplate=null;const appliedOriginalCards=new Map();
  function renderAppliedList(){
    const main=$("main",app);
    if(!main)return;
    const originals=$$(':scope > a[data-name^="공고/"]',main);
    if(!appliedCardTemplate&&originals.length)appliedCardTemplate=originals[0].cloneNode(true);
    originals.filter(card=>!card.dataset.appliedResult).forEach(card=>{const n=demoNotices.find(n=>card.dataset.name?.includes(n.title));if(n&&!appliedOriginalCards.has(n.id))appliedOriginalCards.set(n.id,card.cloneNode(true))});
    if(!appliedCardTemplate)return;
    originals.forEach(n=>n.remove());
    $$(':scope > [data-applied-result]',main).forEach(n=>n.remove());
    const result=data.listMode==="saved"?demoNotices.filter(n=>data.saved.includes(n.id)):conditionResults(),a=data.applied;
    const count=$$("p,h2",main).find(e=>/^지금 확인할 공고/.test(e.textContent.trim()));
    if(count){count.textContent="지금 확인할 공고 "+result.length+"건";count.setAttribute("aria-live","polite")}
    const tagLabels=a?[a.region,a.rent,a.household]:filterNames;
    $$('[data-action="filter"],[data-action="applied-filter"]',main).forEach((tag,i)=>{
      tag.dataset.action=a?"applied-filter":"filter";tag.dataset.value=a?String(i):filterNames[i];
      const label=tag.querySelector("span,p");if(label)label.textContent=tagLabels[i];
      tag.setAttribute("aria-label",tagLabels[i]+" 필터");selectStyle(tag,Boolean((a?data.appliedMask:data.filters)&(1<<i)));tag.hidden=data.listMode==="saved";
    });
    main.style.minHeight="0";app.firstElementChild.style.setProperty("--frame-height","844px");
    for(const n of result){
      const card=(appliedOriginalCards.get(n.id)||appliedCardTemplate).cloneNode(true);
      card.dataset.appliedResult="true";card.dataset.action="open-notice";card.dataset.value=n.id;
      if(!n.example)card.dataset.next={"figma-suwon":"1108:5902","figma-seoul":"1108:6152","figma-seongnam":"1108:6162"}[n.id];else card.removeAttribute("data-next");card.removeAttribute("data-node-id");card.dataset.name="공고/"+n.title;
      card.setAttribute("href","notice-detail.html?notice="+encodeURIComponent(n.id));
      // The Figma card has a badge, category, two title lines, and deadline.
      const ps=card.querySelectorAll("p");
      if(ps.length>=5){
        ps[0].textContent=n.closingSoon?"마감 임박":"접수 중";ps[1].textContent=householdLabel(n.household)+" "+n.rent;
        ps[2].textContent=n.title;ps[3].textContent=n.subtitle;
        ps[4].textContent="접수 마감  "+n.date;
      }
      if(n.example){const caption=document.createElement("p");caption.className="applied-notice-example";caption.textContent="모집 공고 예시";card.append(caption)}
      main.append(card);
    }
    const old=main.querySelector("[data-list-mode]");if(old)old.remove();
    const subtitle=$$("p",main).find(e=>["설정한 조건을 기준으로 모았어요.","조건을 선택해 공고를 좁혀요."].includes(e.textContent.trim())||e.dataset.listSubtitle);if(subtitle){subtitle.dataset.listSubtitle="true";subtitle.textContent=data.listMode==="saved"?"저장한 관심 공고를 모았어요.":a?"설정한 조건에 맞는 공고 후보예요.":"조건을 선택해 공고를 좁혀요.";}
    if(data.listMode==="saved"){const b=actionButton("전체 공고 보기","all-notices");b.dataset.listMode="true";main.insertBefore(b,main.querySelector("[data-applied-result]"));if(count)count.textContent="관심 공고 "+result.length+"건";}
    if(!result.length){
      const empty=document.createElement("section");empty.className="applied-no-results";empty.dataset.appliedResult="true";empty.setAttribute("aria-live","polite");
      const h=document.createElement("h2");h.textContent=data.listMode==="saved"?"아직 저장한 공고가 없어요":"조건에 맞는 공고가 없어요";
      const p=document.createElement("p");p.textContent=data.listMode==="saved"?"공고 상세에서 관심 공고를 저장해 보세요.":"지역이나 임대 유형, 세대 구성을 변경해 보세요.";
      const btn=document.createElement("button");btn.type="button";btn.dataset.action=data.listMode==="saved"?"all-notices":"edit-conditions";btn.textContent=data.listMode==="saved"?"공고 둘러보기":"조건 변경";
      empty.append(h,p,btn);main.append(empty);
    }
  }
  function updateIncome(){
    const toggle=$('[data-action="income-toggle"]',app);
    if(toggle){toggle.setAttribute("aria-checked",String(data.income));toggle.removeAttribute("aria-pressed")}
    const count=Number(Boolean(data.region))+Number(Boolean(data.rent))+Number(Boolean(data.household))+Number(data.income);
    const label=$$("p",app).find(e=>/^\d \/ 4 준비 완료$/.test(e.textContent.trim()));
    if(label){
      label.textContent=count+" / 4 준비 완료";
      label.setAttribute("aria-live","polite");
      const track=label.parentElement.querySelector('[data-name="Track"]');
      if(track?.firstElementChild)track.firstElementChild.style.width=(count/4*100)+"%";
      if(track){track.setAttribute("role","progressbar");track.setAttribute("aria-label","조건 설정 진행률");track.setAttribute("aria-valuemin","0");track.setAttribute("aria-valuemax","4");track.setAttribute("aria-valuenow",String(count))}
    }
  }
  function applyNoticeContext(id){
    const n=selectedNotice();
    if(!n)return;
    const route=routeFor(id);
    if(!["notice-detail.html","document-checklist.html","document-signed.html","signature-status.html","remaining-documents.html","schedule.html","schedule-add.html","schedule-saved.html"].includes(route))return;
    const main=$("main",app);if(!main)return;
    const walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);
    const edits=[];let text;
    while(text=walker.nextNode()){
      let v=text.nodeValue;
      v=v.replace(/청년 매입임대 · 경기도 수원시/g,householdLabel(n.household)+" "+n.rent+" · "+n.locality)
         .replace(/수원시 청년 매입임대/g,n.title);
      if(route==="notice-detail.html"){
        v=v.replace(/예비입주자 모집/g,n.subtitle)
           .replace(/2026\.09\.01 — 09\.22/g,"2026.09.01 — "+n.date.slice(5));
        if(n.household!=="청년 1인")v=v.replace(/청년 연령 기준/g,"세대 구성 기준").replace(/해당 공고의 연령 요건 확인/g,"해당 공고의 세대 구성 요건 확인");
      }
      if(v!==text.nodeValue)edits.push([text,v]);
    }
    edits.forEach(([node,v])=>{node.nodeValue=v});
  }
  const filterIds = ["1108:5888","1143:879","1143:977","1143:1075","1143:1173","1143:1271","1143:1369","1143:1467"];
  const dayIds = ["1146:1201","1146:3872","1108:6039","1146:4017","1146:4128","1146:4239","1146:4350"];
  const addIds = ["1146:2897","1146:3036","1146:3175","1146:3314","1146:3453","1146:3592","1146:3731"];
  const savedIds = ["1146:2911","1146:3050","1146:3189","1146:3328","1146:3467","1146:3606","1146:3745"];
  const valid = id => !!states[id];
  const urlFor = id => states[id]?.url || "index.html";
  const routeFor = id => states[id]?.route || "index.html";
  const titleFor = id => (states[id]?.name||"홈").split(" [")[0];
  const mainState = () => app.firstElementChild?.dataset.screen || "1108:5829";
  const screenState = () => modal.firstElementChild?.dataset.screen || mainState();
  const currentRoute = () => routeFor(mainState());
  const cache = new Map();
  let depth=0, pending = 0, opener = null, selectedRegion = "경기도", regionMode = "conditions", toastTimer, savedOverflow = "";
  function setScale(){document.documentElement.style.setProperty("--lh-mobile-scale",Math.min(1,innerWidth/390));}
  setScale();addEventListener("resize",setScale,{passive:true});
  function toast(msg){toastNode.textContent=msg;toastNode.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{toastNode.hidden=true},2300);}
  function getTemplate(id){
    if(!cache.has(id))cache.set(id,fetch("prototype/screens/"+id.replace(":","-")+".html?v=lh-audit-20261225b",{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error("화면을 불러오지 못했습니다.");return r.text()}).catch(e=>{cache.delete(id);throw e}));
    return cache.get(id);
  }
  function closeModal({restore=true}={}){
    if(!modal.firstElementChild)return;
    modal.replaceChildren();app.inert=false;document.body.style.overflow=savedOverflow;
    if(restore&&opener?.isConnected)opener.focus({preventScroll:true});
    opener=null;
  }
  function updateURL(id,replace=false){
    const target=new URL(urlFor(id),location.href);
    if(/notice-detail|document-|signature-|remaining-documents/.test(routeFor(id))&&selectedNotice())target.searchParams.set("notice",data.activeNotice);
    if(routeFor(id)==="custom-list.html"&&data.listMode==="saved")target.searchParams.set("view","saved");
    if(location.pathname===target.pathname&&location.search===target.search)return;
    if(!replace)depth++;history[replace?"replaceState":"pushState"]({lh:id,depth},"",target);
    document.title="LH 청약플러스 · "+titleFor(id);
  }
  function derive(id){
    const i=docIds.indexOf(id);if(i>=0)data.docs=i;
    const q=detailIds.indexOf(id);if(q>=0){data.qual=q%4;data.deadline=q>=4;}
    const f=filterIds.indexOf(id);if(f>=0)data.filters=f;
    const ci=conditionIds.indexOf(id);if(ci>=0)data.region=regions[ci];
    const mi=mapIds.indexOf(id);if(mi>=0)data.mapRegion=regions[mi];
    if(id==="1108:5928")data.sent=true;
    if(id==="1108:5998")data.opened=true;
    if(id==="1108:6008"||id==="1140:5703"||id==="1108:6021"){data.sent=true;data.opened=true;data.signed=true;}
    if(id==="1140:5703")data.docs=15;
    const d=dayIds.indexOf(id),a=addIds.indexOf(id),saved=savedIds.indexOf(id);
    if(d>=0)data.day=d+20;if(a>=0)data.day=a+20;
    if(saved>=0){data.day=saved+20;if(!data.added.includes(data.day))data.added.push(data.day);}
    const match=states[id]?.name.match(/9월 (\d+)일 저장 · (\d+)일 조회/);
    if(match){data.day=Number(match[2]);if(!data.added.includes(Number(match[1])))data.added.push(Number(match[1]));}
    if(id==="1108:6261"){data.day=21;if(!data.added.includes(21))data.added.push(21);}
    if(id==="1140:2132"){data.day=22;if(!data.added.includes(22))data.added.push(22);}
    save();
  }
  function currentDoc(){return data.signed?(data.docs===15?"1140:5703":"1108:6008"):docIds[data.docs]||"1108:5916";}
  function currentDetail(){return detailIds[data.qual+(data.deadline?4:0)]||"1108:5902";}
  function currentCondition(){return conditionIds[regions.indexOf(data.region)]||"1108:5852";}
  function currentMap(){return mapIds[regions.indexOf(data.mapRegion)]||"1108:6064";}
  function calendarState(day=data.day){
    data.day=day;save();
    if(data.added.length){
      const wanted=data.added.includes(day)?day:data.added[data.added.length-1];
      if(wanted===21&&day===21)return "1108:6261";
      const found=Object.entries(states).find(([,s])=>s.name.includes("저장 후 조회")&&s.name.includes("9월 "+wanted+"일 저장 · "+day+"일 조회"));
      if(found)return found[0];
    }
    if(data.deadline&&day===22)return "1108:6039";
    return dayIds[day-20]||"1108:6039";
  }
  function resolve(id,fromTab=false){
    if(id==="1108:5916")return currentDoc();
    if(id==="1108:5902")return currentDetail();
    if(id==="1108:5888"&&data.applied)return id;
    if(id==="1108:5888")return filterIds[data.filters]||id;
    if(id==="1108:5852")return currentCondition();
    if(id==="1108:6039"&&fromTab)return calendarState();
    if(id==="1108:6064"&&fromTab)return currentMap();
    return id;
  }
  async function render(id,{replace=false,historyMode=true,keepScroll=false,exact=false,focus=true,reloadTemplate=false}={}){
    if(!valid(id))id="1108:5829";
    if(overlays[id]){await showOverlay(id,{replace,historyMode});return}
    const op=++pending,y=scrollY,focused=document.activeElement,focusAction=focused?.dataset?.action,focusValue=focused?.dataset?.value;
    try{
      const markup=mainState()===id&&!reloadTemplate?null:await getTemplate(id);
      if(op!==pending)return;
      closeModal({restore:false});
      if(markup)app.innerHTML=markup;
      if(exact)derive(id);
      if(historyMode)updateURL(id,replace);
      document.title="LH 청약플러스 · "+titleFor(id);
      enhance(id);
      if(keepScroll){window.scrollTo(0,y);if(focusAction){const replacement=$$("[data-action]",app).find(x=>x.dataset.action===focusAction&&x.dataset.value===focusValue);replacement?.focus({preventScroll:true});}}else window.scrollTo(0,0);
      if(focus&&!keepScroll){const h=app.querySelector("h1");if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true});}}
    }catch(e){toast("화면을 불러오지 못했어요. 다시 시도해 주세요.");console.error(e)}
  }
  async function showOverlay(id,{replace=false,historyMode=true}={}){
    if(!valid(id))return;
    let base=overlays[id];
    if(id==="1108:6078")base=mainState().startsWith("1140:")||currentRoute()==="document-checklist.html"?mainState():docIds[data.docs]||base;
    if(["1140:3124","1140:3161","1108:6092","1108:6109"].includes(id))base=currentCondition();
    if(["1140:3198","1140:7534","1140:7571"].includes(id))base=currentMap();
    if(mainState()!==base)await render(base,{historyMode:false,focus:false});
    const op=++pending;
    try{
      const markup=await getTemplate(id);if(op!==pending)return;
      closeModal({restore:false});opener=document.activeElement;savedOverflow=document.body.style.overflow;
      modal.innerHTML=markup;app.inert=true;document.body.style.overflow="hidden";
      if(historyMode)updateURL(id,replace);
      regionMode=["1140:3198","1140:7534","1140:7571"].includes(id)?"map":"conditions";
      selectedRegion=(regionMode==="map"?data.mapRegion:data.region)||"경기도";
      if(modal.querySelector('[data-action="region-choice"]'))updateRegionSheet();
      if(id==="1108:6078")updateChannel();
      modal.querySelector("[role=dialog]")?.focus({preventScroll:true});
    }catch(e){toast("팝업을 불러오지 못했어요.");console.error(e)}
  }
  function dismiss(){const utility=modal.firstElementChild?.classList.contains("utility-overlay");closeModal();if(!utility)updateURL(mainState(),true);}
  function selectStyle(el,active,{light=false}={}){
    el.setAttribute("aria-pressed",String(active));
    el.classList.remove("bg-[#0056b3]","bg-[#e4e7ec]","bg-[#eef5fc]");
    if(light){if(active)el.classList.add("bg-[#eef5fc]");}
    else el.classList.add(active?"bg-[#0056b3]":"bg-[#e4e7ec]");
    for(const p of el.querySelectorAll("p,span")) {
      if(p.classList.contains("text-white")||p.classList.contains("text-[#525252]")){p.classList.remove("text-white","text-[#525252]");p.classList.add(active&&!light?"text-white":"text-[#525252]")}
    }
  }
  function updateRegionSheet(){
    $$("[data-action=region-choice]",modal).forEach(e=>selectStyle(e,e.dataset.value===selectedRegion,{light:true}));
    const b=$("[data-action=region-confirm]",modal);if(b){const p=b.querySelector("span,p");if(p)p.textContent=selectedRegion+" 선택하기";else b.textContent=selectedRegion+" 선택하기";}
  }
  function updateChannel(){
    $$("[data-action=channel]",modal).forEach(e=>selectStyle(e,e.dataset.value===data.channel));
    const b=$("[data-action=send-demo]",modal);if(b){const t=b.querySelector("span,p");if(t)t.textContent=data.channel+"으로 보내기";else b.textContent=data.channel+"으로 보내기";}
  }
  function actionButton(label,action,value=""){const b=document.createElement("button");b.type="button";b.className="lh-audit-action";b.textContent=label;b.dataset.action=action;b.dataset.value=value;return b;}
  function enhanceAudit(id){
    const route=routeFor(id),main=$("main",app),n=selectedNotice()||demoNotices[0];if(!main)return;
    if(route==="index.html"){
      const summary=$('[data-name="맞춤 공고 요약"]',main),res=conditionResults();
      if(summary){
        const textNodes=$$("p,span",summary);for(const e of textNodes){if(e.textContent.trim()==="신청 가능")e.textContent="공고 후보";}
        const nums=Array.from(summary.querySelectorAll("*")).filter(e=>e.children.length===0&&/^\d+건$/.test(e.textContent.trim()));if(nums[0])nums[0].textContent=res.length+"건";if(nums[1])nums[1].textContent=res.filter(n=>n.closingSoon).length+"건";
      }
      const task=$('[data-name="오늘 할 일"]',main);
      if(task){const rows=$$("a[data-next]",task);const p=rows[0]?.querySelectorAll("p");if(p?.[1])p[1].textContent=(data.docs&1)?"준비 완료":"준비 전";
        const fam=rows[1]?.querySelectorAll("p");if(fam?.[1])fam[1].textContent=data.signed?"가족 서명 완료":data.opened?"가족 확인 완료":data.sent?"서명 요청 중":"가족에게 링크를 보내 주세요";if(data.sent&&rows[1])rows[1].dataset.next=data.signed?"1108:5916":"1108:5928";
        const due=rows[2]?.querySelectorAll("p");if(due?.[0])due[0].textContent="접수 마감 "+n.date.slice(5).replace(".","/");}
      const interest=$('[data-name="관심 공고"]',main);if(interest){const p=interest.querySelector("p");if(p)p.textContent=data.saved.length?"저장한 관심 공고 "+data.saved.length+"건":"관심 공고를 추가해 보세요";const a=interest.querySelector("a");if(a){a.dataset.action="open-interests";a.href="custom-list.html?view=saved";}}
      if(!main.querySelector(".lh-demo-note")){const p=document.createElement("p");p.className="lh-demo-note";p.textContent="청약 준비 시연 · 2026년 9월 예시";main.prepend(p);}
    }
    if(route==="notice-detail.html"){
      const existing=$("[data-action=toggle-save]",main);const b=existing||actionButton("","toggle-save",n.id);b.textContent=data.saved.includes(n.id)?"관심 공고 저장됨":"관심 공고 저장";b.setAttribute("aria-pressed",String(data.saved.includes(n.id)));if(!existing){const anchor=$('[data-name="모집 일정"]',main);main.insertBefore(b,anchor?.parentElement===main?anchor:null);}
    }
    if(route==="estate-map.html"){
      const cards=$$('a[data-name^="지도 결과"]',main),template=cards[0]?.cloneNode(true);if(template){cards.forEach(c=>c.remove());const region=data.mapRegion||"경기도";let results=data.mapMode==="match"&&data.applied?conditionResults():demoNotices.slice(0,3);if(data.mapMode!=="match"&&region!=="경기도"&&region!=="전국"&&!results.some(n=>n.region===region))results=demoNotices.filter(n=>n.region===region).slice(0,3);results=results.filter(n=>region==="전국"||n.region===region);
      const count=$$("p,span",main).find(e=>/^주변 공고/.test(e.textContent.trim()));if(count)count.textContent="주변 공고 "+results.length+"건";
      for(const item of results){const c=template.cloneNode(true);c.dataset.action="open-notice";c.dataset.value=item.id;if(!item.example)c.dataset.next={"figma-suwon":"1108:5902","figma-seoul":"1108:6152","figma-seongnam":"1108:6162"}[item.id];else c.removeAttribute("data-next");c.href="notice-detail.html?notice="+item.id;const ps=c.querySelectorAll("p");if(ps[0])ps[0].textContent=item.title;if(ps[1])ps[1].textContent=item.locality+" · 위치 예시";main.append(c);}
      if(!results.length){const p=document.createElement("p");p.className="lh-demo-note";p.textContent="선택한 지역에 해당하는 공고 후보가 없어요.";main.append(p);}
      $$("[data-action=map-filter]",main).forEach(b=>selectStyle(b,b.dataset.value===(data.mapMode==="match"?"내 조건만":"전체 보기")));
      }
    }
    if(route==="document-checklist.html"&&data.sent&&!data.signed){const fam=$('[data-name="가족 서명"]',main);if(fam){const a=fam.querySelector("a");if(a){a.dataset.next="1108:5928";const t=a.querySelector("p,span");if(t)t.textContent="서명 상태 확인하기";}const ps=fam.querySelectorAll("p");if(ps[0])ps[0].textContent=data.opened?"가족 확인 완료":"서명 요청 중";}}
    if(route==="signature-status.html"){if(!main.querySelector("[data-action=return-docs]"))main.append(actionButton("서류 준비로 돌아가기","return-docs"));}
    if(route==="document-signed.html"){const completed=$("[data-name=\"LH / Card / Completed Documents\"]",main),remaining=$("[data-name=\"남은 서류\"]",main);if(completed&&remaining){for(const button of $$("[data-action=doc]",main)){const checked=!!(data.docs&(1<<docNames.indexOf(button.dataset.value)));const target=checked?completed:remaining;if(button.parentElement!==target)target.append(button);}if(!remaining.querySelector("[data-action=doc]"))remaining.hidden=true;}}
    if(route==="remaining-documents.html"){const remaining=docNames.filter((_,i)=>!(data.docs&(1<<i)));if(!data.signed)remaining.push("가족 서명");const ps=$$("p",main);const h=ps.find(e=>/^남은 서류는/.test(e.textContent.trim()));if(h)h.textContent=remaining.length?"남은 서류는 "+remaining.length+"건이에요":"준비할 서류를 모두 확인했어요";const caption=ps.find(e=>e.textContent.includes("가족 서명은 이미"));if(caption)caption.textContent=data.signed?"가족 서명은 이미 도착했어요.":"가족 서명 진행 상태를 확인해 주세요.";const item=ps.find(e=>e.textContent.trim()==="통장 사본");if(item)item.textContent=remaining.join(" · ")||"서류 준비 완료";const description=ps.find(e=>e.textContent.includes("계좌번호와 예금주"));if(description)description.textContent="최종 제출 항목은 해당 공고문에서 확인해 주세요.";const back=main.querySelector('[data-next="1108:6008"]');if(back)back.dataset.action="return-docs";}
    if(route==="schedule.html"){
      const sig=$('[data-name="서명 일정"]',main);if(sig&&!data.sent){const a=sig.matches("a")?sig:sig.querySelector("a");if(a)a.dataset.next="1108:6078";}
      const deadline=$('[data-name="마감 일정"]',main);if(deadline){const e=$$("p",deadline).find(p=>p.textContent.trim()==="오늘 접수 마감");if(e)e.textContent="접수 마감 "+n.date.slice(5).replace(".","/");}
      const row=$('[data-name="서류 일정"]',main),ps=row?.querySelectorAll("p");if(ps?.[0])ps[0].textContent="주민등록등본 준비";if(ps?.[1])ps[1].textContent="발급 항목을 확인해 주세요.";
      if(!main.querySelector(".lh-saved-deadlines")&&data.deadlines.length){const section=document.createElement("section");section.className="lh-saved-deadlines";const h=document.createElement("h2");h.textContent="저장한 공고 마감일";section.append(h);for(const key of data.deadlines){const m=findNotice(key);if(m)section.append(actionButton(m.date+" · "+m.title,"open-notice",key));}main.append(section);}
    }
    if(route==="mypage.html"){const title=$$("p,span,h2,h3",main).find(e=>e.children.length===0&&e.textContent.trim()==="수원시 청년 매입임대");if(title)title.textContent="수원시 청년 매입임대 (예시)";}
    if(route==="application-status.html"&&!main.querySelector(".lh-demo-note")){const p=document.createElement("p");p.className="lh-demo-note";p.textContent="신청 이력 예시 · 실제 접수되지 않아요.";main.prepend(p);}
    if(["mypage.html","application-status.html","submitted-documents.html"].includes(route)){for(const e of $$("p,span",main)){if(e.textContent.trim().includes("9/10 발표 예정"))e.textContent="결과 발표일은 공고문 확인";if(e.textContent.trim()==="심사 중"&&route==="application-status.html")e.textContent="심사 중 (예시)";}}
    if(route==="signature-consent.html"){const a=main.querySelector('[data-next="1108:5974"]');if(a){a.dataset.action="sign-start";a.setAttribute("aria-disabled",String(!data.consent));}}
  }
  function enhance(id){
    if(conditionSet.has(id)){
      $$("[data-action=condition-choice]",app).forEach(e=>selectStyle(e,[data.rent,data.household].includes(e.dataset.value)));
      updateIncome();
    }
    if(["1108:5928","1108:6008","1140:5703"].includes(id)){
      $$("[data-action=doc]",app).forEach(e=>{
        const checked=(data.docs&(1<<docNames.indexOf(e.dataset.value)))!==0;
        e.setAttribute("aria-pressed",String(checked));
        const box=e.querySelector('[data-name="Checkbox"]')||e.querySelector('[class*="size-[24px]"][class*="border-[#659e00]"]');
        if(box){box.classList.toggle("bg-[#659e00]",checked);box.classList.toggle("bg-white",!checked);box.innerHTML=checked?'<img src="./images/prototype/a39e713fee0727d7.svg" alt="" style="width:24px;height:24px">':"";}
        const label=e.querySelector('[data-name="Label"]');
        if(label&&label.children.length>1){const status=label.lastElementChild;status.textContent=checked?"준비 완료":"준비 전";status.classList.toggle("text-[#326b17]",checked);status.classList.toggle("text-[#525252]",!checked);}
      });
      const count=docNames.reduce((n,_,i)=>n+Number(!!(data.docs&(1<<i))),0)+Number(data.signed);
      const progressText=[...app.querySelectorAll("p,span")].find(x=>/^\d \/ 5 준비 완료$/.test(x.textContent.trim()));
      if(progressText){progressText.textContent=count+" / 5 준비 완료";const progress=progressText.parentElement.querySelector('[class*="bg-[#0056b3]"]');if(progress)progress.style.width=(count/5*100)+"%";}
    }
    if(data.signature){
      $$("[data-signature-preview]",app).forEach(i=>{i.src=data.signature;i.style.objectFit="contain";i.alt="시연에서 입력한 서명";});
    }
    if(filterIds.includes(id))renderAppliedList();
    applyNoticeContext(id);
    enhanceAudit(id);
    for(const img of $$("img[alt]",app)){if(img.alt.includes("Figma 원본 시안"))img.alt="";}
    for(const node of $$("p",app)){if(node.textContent.trim()==="모집 일정은 디자인용 예시입니다.")node.textContent="모집 일정은 시연용 예시입니다.";}
    setupSignature(id);
  }
  function setupSignature(id){
    const canvas=$("[data-signature=canvas]",app);if(!canvas)return;
    const ctx=canvas.getContext("2d");ctx.lineWidth=5;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#171717";
    let drawing=false,didDraw=false;
    function point(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height]}
    if(data.signature&&id==="1108:5986"){
      const img=new Image();img.onload=()=>ctx.drawImage(img,0,0,canvas.width,canvas.height);img.src=data.signature;
      canvas.parentElement.querySelectorAll(":scope > :not(canvas)").forEach(x=>x.style.visibility="hidden");
    }
    canvas.addEventListener("pointerdown",e=>{
      canvas.setPointerCapture(e.pointerId);drawing=true;didDraw=false;
      canvas.parentElement.querySelectorAll(":scope > :not(canvas)").forEach(x=>x.style.visibility="hidden");
      const [x,y]=point(e);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+.1,y+.1);ctx.stroke();
    });
    canvas.addEventListener("pointermove",e=>{if(!drawing)return;const [x,y]=point(e);ctx.lineTo(x,y);ctx.stroke();didDraw=true});
    function end(){if(!drawing)return;drawing=false;data.signatureExample=false;data.signature=canvas.toDataURL("image/png");save();if(id==="1108:5974")render("1108:5986",{keepScroll:true,focus:false});else enhancePreview();}
    canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);
    // Keyboard alternative uses the provided demo signature, not a real signature.
    canvas.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();data.signature="";data.signatureExample=true;save();render("1108:5986",{keepScroll:true,focus:false})}});
    canvas.setAttribute("aria-label","시연 서명 입력 영역. 마우스나 손가락으로 그리세요. 키보드는 Enter로 예시 서명을 넣을 수 있어요.");
  }
  function enhancePreview(){if(data.signature)$$("[data-signature-preview]",app).forEach(i=>{i.src=data.signature;i.style.objectFit="contain"})}
  const go = (id,opts={})=>render(resolve(id,opts.fromTab),opts);
  function back(){
    if(modal.firstElementChild){dismiss();return;}
    if(depth>0 && history.state?.lh && history.length>1){history.back();return;}
    const r=currentRoute(),fallback={"custom-list.html":"1108:5852","notice-detail.html":"1108:5888","document-checklist.html":"1108:5902","signature-request.html":"1108:5941","signature-consent.html":"1108:5950","signature-pad.html":"1108:5962","signature-preview.html":"1108:5974","signature-complete.html":"1108:6008","signature-status.html":"1108:5916","schedule-add.html":"1108:6039","schedule-saved.html":"1108:6039","submitted-documents.html":"1108:6111","application-status.html":"1108:6111"};
    go(fallback[r]||"1108:5829",{replace:true,fromTab:true});
  }

  // Local, accessible top-header utilities. All notices and advice in these
  // panels are portfolio demonstration content, not live LH services.
  function utilityDialog(kind, title, markup){
    ++pending;
    closeModal({restore:false});
    opener=document.activeElement;savedOverflow=document.body.style.overflow;
    const shell=document.createElement("div");shell.className="utility-overlay utility-"+kind;
    shell.innerHTML='<button type="button" class="utility-backdrop" data-action="close" aria-label="팝업 닫기" tabindex="-1"></button><section class="utility-panel" role="dialog" aria-modal="true" aria-labelledby="utility-title" tabindex="-1"><header class="utility-header"><h2 id="utility-title">'+title+'</h2><button type="button" class="utility-close" data-action="close" aria-label="닫기"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></header>'+markup+'</section>';
    modal.append(shell);app.inert=true;document.body.style.overflow="hidden";
    return $(".utility-panel",shell);
  }
  const normalize=s=>s.toLowerCase().replace(/\s+/g,"").normalize("NFC");
  const matchesNotice=(notice,query)=>{
    const key=normalize([notice.title,notice.subtitle,notice.region,notice.locality,notice.rent,notice.household].join(" "));
    return query.trim().split(/\s+/).filter(Boolean).every(term=>key.includes(normalize(term)));
  };
  function getRecent(){try{return JSON.parse(sessionStorage.getItem("lh-search-recent")||"[]").filter(v=>typeof v==="string").slice(0,5)}catch{return []}}
  function setRecent(list){try{sessionStorage.setItem("lh-search-recent",JSON.stringify(list.slice(0,5)))}catch{}}
  function openSearch(){
    const panel=utilityDialog("search","통합 검색",'<form class="utility-search-form" role="search"><label class="utility-sr" for="notice-search">지역 또는 공고명 검색</label><input id="notice-search" type="search" placeholder="지역, 공고명을 입력해 주세요" autocomplete="off" maxlength="80"><button type="submit" class="utility-search-submit" aria-label="검색 실행"><img src="./images/prototype/94160da5fce1548c.svg" alt="" width="24" height="24"></button></form><div class="utility-search-content"></div><p class="utility-disclaimer">포트폴리오 시연용 검색 · 실제 공고와 다를 수 있어요.</p>');
    const input=$("#notice-search",panel),content=$(".utility-search-content",panel);
    function showDefault(){
      content.replaceChildren();
      const recent=getRecent(),heading=document.createElement("div");heading.className="utility-row";
      const title=document.createElement("h3");title.textContent="최근 검색어";heading.append(title);
      if(recent.length){const clear=document.createElement("button");clear.type="button";clear.className="utility-text-btn";clear.textContent="전체 삭제";clear.addEventListener("click",()=>{setRecent([]);showDefault()});heading.append(clear);}
      content.append(heading);
      const list=document.createElement("div");list.className="utility-chips";
      if(!recent.length){const p=document.createElement("p");p.className="utility-muted";p.textContent="최근 검색한 내역이 없어요.";list.append(p)}
      recent.forEach(term=>list.append(chip(term)));content.append(list);
      const popular=document.createElement("h3");popular.textContent="추천 검색어";content.append(popular);
      const keywords=document.createElement("div");keywords.className="utility-chips";
      ["청년 매입임대","전세임대","행복주택","서울","부산"].forEach(term=>keywords.append(chip(term)));content.append(keywords);
    }
    function chip(term){const b=document.createElement("button");b.type="button";b.className="utility-chip";b.textContent=term;b.addEventListener("click",()=>{input.value=term;search(true)});return b}
    function search(remember=false){
      const q=input.value.trim();if(!q){showDefault();return;}
      if(remember)setRecent([q,...getRecent().filter(t=>t!==q)]);
      content.replaceChildren();
      const matches=demoNotices.filter(n=>matchesNotice(n,q));
      const h=document.createElement("h3");h.textContent="검색 결과 "+matches.length+"건";h.setAttribute("role","status");content.append(h);
      if(!matches.length){const empty=document.createElement("div");empty.className="utility-empty";empty.textContent="검색 결과가 없어요. 다른 지역이나 공고명으로 검색해 보세요.";content.append(empty);return;}
      const list=document.createElement("ul");list.className="utility-result-list";
      matches.forEach(n=>{
        const li=document.createElement("li"),b=document.createElement("button");b.type="button";b.className="utility-result";b.dataset.action="search-notice";b.dataset.value=n.id;
        const category=document.createElement("span");category.className="utility-result-category";category.textContent=n.locality+" · "+n.rent;
        const title=document.createElement("strong");title.textContent=n.title+" "+n.subtitle.replace(" (시연 예시)","");
        const deadline=document.createElement("span");deadline.className="utility-muted";deadline.textContent="접수 마감 "+n.date+(n.example?" · 시연용 예시":"");
        b.append(category,title,deadline);li.append(b);list.append(li);
        b.addEventListener("click",()=>setRecent([q,...getRecent().filter(t=>t!==q)]));
      });
      content.append(list);
    }
    input.addEventListener("input",()=>search());
    $(".utility-search-form",panel).addEventListener("submit",e=>{e.preventDefault();search(true)});
    showDefault();input.focus({preventScroll:true});
  }
  const consultTopics=[
    {label:"맞춤 공고 찾기",keywords:["맞춤","공고","지역","검색","임대","분양"],answer:"지역, 임대 유형, 세대 구성을 선택하면 조건에 맞는 공고를 확인할 수 있어요.",link:"맞춤 조건 설정",id:"1108:5852"},
    {label:"신청 자격 확인",keywords:["자격","순위","소득","자산","무주택"],answer:"공고 상세에서 자격 기준을 확인할 수 있어요. 실제 신청 자격은 해당 공고문을 기준으로 확인해 주세요.",link:"맞춤 공고 보기",id:"1108:5888"},
    {label:"제출 서류 준비",keywords:["서류","등본","증명","제출"],answer:"서류 체크리스트에서 준비된 서류와 남은 서류를 확인할 수 있어요.",link:"서류 체크리스트",id:"1108:5916"},
    {label:"가족 서명 요청",keywords:["가족","서명","카카오","문자"],answer:"가족 서명 요청 화면에서 공유 과정을 시연할 수 있어요. 실제 메시지는 발송되지 않아요.",link:"가족 서명 요청",id:"1108:6078"},
    {label:"신청 일정 확인",keywords:["일정","마감","언제","접수","캘린더"],answer:"내 일정에서 접수 마감과 저장한 일정을 확인할 수 있어요.",link:"내 일정",id:"1108:6039"}
  ];
  function openConsult(){
    const panel=utilityDialog("consult","청약 상담",'<p class="utility-consult-banner">시연용 상담 · 실제 상담원 연결 및 전송은 하지 않아요.</p><div class="utility-chat" role="log" aria-live="polite" aria-label="상담 대화"><div class="utility-chat-bubble bot"><strong>청약플러스 안내</strong><p>안녕하세요! 무엇을 도와드릴까요?</p><p>궁금한 주제를 선택하거나 질문을 입력해 주세요.</p></div><div class="utility-chips utility-topics"></div></div><form class="utility-chat-form"><label class="utility-sr" for="consult-message">상담 질문</label><input id="consult-message" placeholder="궁금한 내용을 입력해 주세요" maxlength="160" autocomplete="off"><button type="submit">보내기</button></form><p class="utility-disclaimer">개인정보는 입력하지 마세요. 대화는 외부로 전달되지 않아요.</p>');
    const chat=$(".utility-chat",panel),input=$("#consult-message",panel),chips=$(".utility-topics",panel);
    function answer(message,topic){
      if(!message.trim())return;
      const user=document.createElement("p");user.className="utility-chat-bubble user";user.textContent=message;chat.append(user);
      const bot=document.createElement("div");bot.className="utility-chat-bubble bot";
      const name=document.createElement("strong");name.textContent="청약플러스 안내";const p=document.createElement("p");p.textContent=topic?.answer||"이 시연에서는 맞춤 공고, 신청 자격, 제출 서류, 가족 서명, 일정 확인을 도와드려요. 위 주제 중 하나를 선택해 주세요.";bot.append(name,p);
      if(topic){const btn=document.createElement("button");btn.type="button";btn.className="utility-route";btn.dataset.action="consult-route";btn.dataset.value=topic.id;btn.textContent=topic.link+"  ›";bot.append(btn)}
      chat.append(bot);chat.scrollTop=chat.scrollHeight;
    }
    consultTopics.forEach(topic=>{const b=document.createElement("button");b.type="button";b.className="utility-chip";b.textContent=topic.label;b.addEventListener("click",()=>answer(topic.label,topic));chips.append(b)});
    $(".utility-chat-form",panel).addEventListener("submit",e=>{e.preventDefault();const msg=input.value.trim();if(!msg)return;const topic=consultTopics.find(t=>t.keywords.some(k=>normalize(msg).includes(normalize(k))));answer(msg,topic);input.value="";input.focus()});
    panel.focus({preventScroll:true});
  }

  app.addEventListener("click",handle);modal.addEventListener("click",handle);
  function handle(e){
    const t=e.target.closest("[data-action],[data-next]");
    if(!t||t.disabled||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    const a=t.dataset.action||"next",v=t.dataset.value, next=t.dataset.next;
    switch(a){
      case "next":
        if(next==="1108:5888")data.listMode="all";
        // Original Figma results/maps must not inherit the last search selection.
        if(["custom-list.html","estate-map.html"].includes(currentRoute())){
          const originalId={"1108:5902":"figma-suwon","1108:6152":"figma-seoul","1108:6162":"figma-seongnam"}[next];
          if(originalId)chooseNotice(originalId);
        }
        if(next){if(overlays[next])showOverlay(next);else {if(next==="1108:5928")data.sent=true;if(next==="1108:5950")data.opened=true;save();go(next,{exact:!["1108:5916","1108:5902"].includes(next),fromTab:false});}}
        break;
      case "tab":
        if(next==="1108:5888")data.listMode="all";save();go(next,{fromTab:true});break;
      case "back":back();break;
      case "close":dismiss();break;
      case "overlay":showOverlay(v);break;
      case "consult":openConsult();break;
      case "search":openSearch();break;
      case "search-notice":chooseNotice(v);render(currentDetail(),{reloadTemplate:true});break;
      case "consult-route":go(v,{fromTab:true});break;
      case "region-open":showOverlay(v==="map"?"1140:3198":"1140:3124");break;
      case "region-choice":selectedRegion=v;updateRegionSheet();break;
      case "region-confirm":
        if(regionMode==="map"){data.mapRegion=selectedRegion;save();render(currentMap(),{replace:true});}
        else{data.region=selectedRegion;save();render(currentCondition(),{replace:true});}
        break;
      case "condition-choice":
        if(["전세임대","매입임대","분양"].includes(v))data.rent=v;else data.household=v;
        save();enhance(mainState());break;
      case "income-toggle":data.income=!data.income;save();updateIncome();break;
      case "apply-conditions":
        data.applied={region:data.region||"전국",rent:data.rent,household:data.household,income:data.income};
        data.appliedMask=7;data.filters=0;data.listMode="all";if(data.returnToMap){data.returnToMap=false;data.mapMode="match";data.mapRegion=data.applied.region;save();render(currentMap(),{reloadTemplate:true});}else{save();render("1108:5888",{reloadTemplate:true});}break;
      case "edit-conditions":render(currentCondition());break;
      case "applied-filter":
        data.appliedMask^=1<<Number(v);save();renderAppliedList();break;
      case "open-notice":
        chooseNotice(v);render(currentRoute()==="estate-map.html"&&!data.qual&&!data.deadline&&next?next:currentDetail(),{reloadTemplate:true});break;
      case "reset":data.region="";data.rent="매입임대";data.household="청년 1인";data.income=false;save();render("1108:5852",{keepScroll:true});break;
      case "filter":data.filters^=1<<filterNames.indexOf(v);save();render(filterIds[data.filters],{keepScroll:true,focus:false});break;
      case "map-filter":
        if(v==="전체 보기"){data.mapMode="all";save();render(currentMap(),{keepScroll:true,focus:false,reloadTemplate:true});}
        else if(data.applied){data.mapMode="match";save();render(currentMap(),{keepScroll:true,focus:false,reloadTemplate:true});}
        else{data.returnToMap=true;save();go("1108:5852",{fromTab:true});}break;
      case "toggle-save":data.saved=data.saved.includes(v)?data.saved.filter(x=>x!==v):[...data.saved,v];save();enhanceAudit(mainState());toast(data.saved.includes(v)?"관심 공고에 저장했어요.":"관심 공고에서 삭제했어요.");break;
      case "open-interests":data.listMode="saved";save();render("1108:5888",{reloadTemplate:true});break;
      case "all-notices":data.listMode="all";save();render("1108:5888",{reloadTemplate:true});break;
      case "return-docs":render(currentDoc(),{reloadTemplate:true});break;
      case "doc":
        data.docs^=1<<docNames.indexOf(v);save();render(data.signed?(data.docs===15?"1140:5703":"1108:6008"):docIds[data.docs],{keepScroll:true,focus:false});break;
      case "qual":data.qual^=1<<qualNames.indexOf(v);save();render(currentDetail(),{keepScroll:true,focus:false});break;
      case "save-deadline":data.deadline=true;if(!data.deadlines.includes(data.activeNotice))data.deadlines.push(data.activeNotice);save();render(currentDetail(),{keepScroll:true,focus:false});toast("내 일정에 저장했어요.");break;
      case "day":render(calendarState(Number(v)),{keepScroll:true,focus:false});break;
      case "add-schedule":render(addIds[data.day-20]||"1108:6133");break;
      case "confirm-schedule":
        if(!data.added.includes(data.day))data.added.push(data.day);save();render(valid(v)?v:savedIds[data.day-20],{exact:true});break;
      case "return-schedule":render(calendarState());break;
      case "channel":data.channel=v;save();updateChannel();break;
      case "send-demo":data.sent=true;save();render("1108:5928");toast("서명 요청 시연을 시작했어요.");break;
      case "copy-link":{
        data.sent=true;save();const link=new URL("signature-request.html?notice="+encodeURIComponent(data.activeNotice),location.href).href;
        navigator.clipboard?.writeText(link).catch(()=>{});
        render("1108:5941");toast("시연용 링크를 확인할 수 있어요.");break;}
      case "consent":data.consent=!data.consent;save();render(data.consent?"1108:5962":"1108:5950",{keepScroll:true,focus:false});break;
      case "sign-start":if(!data.consent){toast("서류 내용을 확인한 뒤 진행해 주세요.");break;}render("1108:5974");break;
      case "signature-clear":data.signature="";data.signatureExample=false;save();render("1108:5974",{keepScroll:true,focus:false});break;
      case "signature-complete":if(!data.consent||(!data.signature&&!data.signatureExample)){toast("내용 확인과 서명 입력을 먼저 완료해 주세요.");break;}data.signed=true;data.sent=true;data.opened=true;save();render("1108:6021");break;
      default:if(next)go(next,{exact:true});break;
    }
  }
  document.addEventListener("keydown",e=>{
    if(!modal.firstElementChild)return;
    if(e.key==="Escape"){e.preventDefault();dismiss();return;}
    if(e.key==="Tab"){
      const dialog=modal.querySelector("[role=dialog]");const f=$$("a[href],button:not([disabled]),input,[tabindex='0']",dialog);
      if(!f.length)return;
      if(e.shiftKey&&(document.activeElement===f[0]||document.activeElement===dialog)){e.preventDefault();f.at(-1).focus();}
      else if(!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus();}
    }
  });
  function fromLocation(){
    const p=new URLSearchParams(location.search),id=p.get("state")?.replace("-",":");
    if(p.has("notice")&&findNotice(p.get("notice"))){chooseNotice(p.get("notice"));}
    if(valid(id))return id;
    const f=location.pathname.split("/").at(-1)||"index.html";
    if(f==="custom-list.html"){data.listMode=p.get("view")==="saved"?"saved":"all";return data.applied?"1108:5888":filterIds[data.filters]||"1108:5888";}
    if(f==="document-checklist.html"||f==="document-signed.html")return currentDoc();
    if(f==="custom-conditions.html"&&data.region)return currentCondition();
    if(f==="notice-detail.html"&&p.has("notice")&&selectedNotice())return currentDetail();
    if(f==="notice-detail.html"&&p.has("id"))return ["1108:5902","1108:6152","1108:6162"][Number(p.get("id"))]||"1108:5902";
    if(f==="region-select.html"&&p.get("from")==="map")return "1140:3198";
    return canonical[f]||document.body.dataset.initialScreen||"1108:5829";
  }
  addEventListener("popstate",()=>{depth=history.state?.depth||0;render(fromLocation(),{historyMode:false,exact:false,focus:false});});
  const directSnapshot=new URLSearchParams(location.search).has("state")&&!history.state?.lh;
  const initial=fromLocation();history.replaceState({lh:initial,depth:0},"",location.href);
  if(overlays[initial])showOverlay(initial,{historyMode:false});
  else if(mainState()!==initial)render(initial,{historyMode:false,exact:directSnapshot,focus:false});
  else{if(directSnapshot)derive(initial);enhance(initial);}
})();
