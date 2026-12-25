/* LH 청약플러스 · Figma prototype, local demonstration only.
 * Native HTML templates, shared CSS, keyboard navigation, browser-local demo state.
 * No actual housing application, personal information transmission, or message delivery. */
(() => {
  "use strict";
  const {states, canonical, overlays, regions, conditionIds, mapIds, graph} = window.LH_PROTOTYPE;
  const app = document.getElementById("app"), modal = document.getElementById("modal-root"), toastNode = document.getElementById("toast");
  const $ = (s, r = document) => r.querySelector(s), $$ = (s,r=document) => [...r.querySelectorAll(s)];
  const store = "lh-figma-demo-v20261225";
  const initialState = () => ({region:"",mapRegion:"",rent:"매입임대",household:"청년 1인",income:false,filters:0,docs:7,qual:0,sent:false,opened:false,signed:false,signature:"",channel:"카카오톡",day:22,added:[],deadline:false});
  let data = initialState();
  try { data = {...data,...JSON.parse(sessionStorage.getItem(store)||"{}")}; } catch {}
  function save(){try{sessionStorage.setItem(store,JSON.stringify(data));}catch{}}
  const conditionSet = new Set(["1108:5852",...conditionIds]);
  const docIds = ["1140:3927","1140:4041","1140:4154","1140:4267","1140:4380","1140:4493","1140:4606","1108:5916","1140:4719","1140:4834","1140:4949","1140:5064","1140:5179","1140:5294","1140:5409","1140:5524"];
  const docNames = ["주민등록등본","가족관계증명서","소득 증빙 서류","통장 사본"];
  const qualNames = ["청년 연령 기준","무주택·소득·자산 기준"];
  const detailIds = ["1108:5902","1140:1422","1140:1539","1140:1654","1140:1771","1140:1785","1140:1900","1140:2015"];
  const filterNames = ["수원시","매입임대","청년 1인"];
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
    if(!cache.has(id))cache.set(id,fetch("prototype/screens/"+id.replace(":","-")+".html?v=20261225",{credentials:"same-origin"}).then(r=>{if(!r.ok)throw Error("화면을 불러오지 못했습니다.");return r.text()}).catch(e=>{cache.delete(id);throw e}));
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
  function currentDoc(){return data.signed?(data.docs===15?"1140:5703":"1108:6008"):data.sent?"1108:5928":docIds[data.docs]||"1108:5916";}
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
    if(id==="1108:5888"&&fromTab)return filterIds[data.filters]||id;
    if(id==="1108:5852"&&fromTab)return currentCondition();
    if(id==="1108:6039"&&fromTab)return calendarState();
    if(id==="1108:6064"&&fromTab)return currentMap();
    return id;
  }
  async function render(id,{replace=false,historyMode=true,keepScroll=false,exact=false,focus=true}={}){
    if(!valid(id))id="1108:5829";
    if(overlays[id]){await showOverlay(id,{replace,historyMode});return}
    const op=++pending,y=scrollY,focused=document.activeElement,focusAction=focused?.dataset?.action,focusValue=focused?.dataset?.value;
    try{
      const markup=mainState()===id?null:await getTemplate(id);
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
  function dismiss(){closeModal();updateURL(mainState(),true);}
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
  function enhance(id){
    if(conditionSet.has(id)){
      $$("[data-action=condition-choice]",app).forEach(e=>selectStyle(e,[data.rent,data.household].includes(e.dataset.value)));
      const toggle=$("[data-action=income-toggle]",app);if(toggle)toggle.setAttribute("aria-pressed",String(data.income));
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
    function end(){if(!drawing)return;drawing=false;data.signature=canvas.toDataURL("image/png");save();if(id==="1108:5974")render("1108:5986",{keepScroll:true,focus:false});else enhancePreview();}
    canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);
    // Keyboard alternative uses the provided demo signature, not a real signature.
    canvas.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();data.signature="";save();render("1108:5986",{keepScroll:true,focus:false})}});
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
  app.addEventListener("click",handle);modal.addEventListener("click",handle);
  function handle(e){
    const t=e.target.closest("[data-action],[data-next]");
    if(!t||t.disabled||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    const a=t.dataset.action||"next",v=t.dataset.value, next=t.dataset.next;
    switch(a){
      case "next":
        if(next){if(overlays[next])showOverlay(next);else {if(next==="1108:5928")data.sent=true;if(next==="1108:5950")data.opened=true;save();go(next,{exact:!["1108:5916","1108:5902"].includes(next),fromTab:false});}}
        break;
      case "tab":
        go(next,{fromTab:true});break;
      case "back":back();break;
      case "close":dismiss();break;
      case "overlay":showOverlay(v);break;
      case "consult":toast("상담 안내 · 포트폴리오 시연 화면입니다.");break;
      case "region-open":showOverlay(v==="map"?"1140:3198":"1140:3124");break;
      case "region-choice":selectedRegion=v;updateRegionSheet();break;
      case "region-confirm":
        if(regionMode==="map"){data.mapRegion=selectedRegion;save();render(currentMap(),{replace:true});}
        else{data.region=selectedRegion;save();render(currentCondition(),{replace:true});}
        break;
      case "condition-choice":
        if(["전세임대","매입임대","분양"].includes(v))data.rent=v;else data.household=v;
        save();enhance(mainState());break;
      case "income-toggle":data.income=!data.income;save();t.setAttribute("aria-pressed",String(data.income));toast(data.income?"자동 확인을 선택했어요.":"자동 확인을 해제했어요.");break;
      case "reset":data.region="";data.rent="매입임대";data.household="청년 1인";data.income=false;save();render("1108:5852",{keepScroll:true});break;
      case "filter":data.filters^=1<<filterNames.indexOf(v);save();render(filterIds[data.filters],{keepScroll:true,focus:false});break;
      case "map-filter":
        if(v==="전체 보기"){data.mapRegion="전국";save();render("1140:7051",{keepScroll:true,focus:false});}
        else{go("1108:5852",{fromTab:true});}break;
      case "doc":
        data.docs^=1<<docNames.indexOf(v);save();render(data.signed?(data.docs===15?"1140:5703":"1108:6008"):docIds[data.docs],{keepScroll:true,focus:false});break;
      case "qual":data.qual^=1<<qualNames.indexOf(v);save();render(currentDetail(),{keepScroll:true,focus:false});break;
      case "save-deadline":data.deadline=true;save();render(currentDetail(),{keepScroll:true,focus:false});toast("내 일정에 저장했어요.");break;
      case "day":render(calendarState(Number(v)),{keepScroll:true,focus:false});break;
      case "add-schedule":render(addIds[data.day-20]||"1108:6133");break;
      case "confirm-schedule":
        if(!data.added.includes(data.day))data.added.push(data.day);save();render(valid(v)?v:savedIds[data.day-20],{exact:true});break;
      case "return-schedule":render(calendarState());break;
      case "channel":data.channel=v;save();updateChannel();break;
      case "send-demo":data.sent=true;save();render("1108:5928");toast("시연용 서명 요청을 보냈어요.");break;
      case "copy-link":{
        data.sent=true;save();const link=new URL("signature-request.html",location.href).href;
        navigator.clipboard?.writeText(link).catch(()=>{});
        render("1108:5941");toast("시연용 링크를 확인할 수 있어요.");break;}
      case "consent":render(mainState()==="1108:5950"?"1108:5962":"1108:5950",{keepScroll:true,focus:false});break;
      case "signature-clear":data.signature="";save();render("1108:5974",{keepScroll:true,focus:false});break;
      case "signature-complete":data.signed=true;data.sent=true;data.opened=true;save();render("1108:6021");break;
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
    if(valid(id))return id;
    const f=location.pathname.split("/").at(-1)||"index.html";
    if(f==="notice-detail.html"&&p.has("id"))return ["1108:5902","1108:6152","1108:6162"][Number(p.get("id"))]||"1108:5902";
    if(f==="region-select.html"&&p.get("from")==="map")return "1140:3198";
    return canonical[f]||document.body.dataset.initialScreen||"1108:5829";
  }
  addEventListener("popstate",()=>{depth=history.state?.depth||0;render(fromLocation(),{historyMode:false,exact:true,focus:false});});
  const initial=fromLocation();history.replaceState({lh:initial,depth:0},"",location.href);
  if(overlays[initial])showOverlay(initial,{historyMode:false});
  else if(mainState()!==initial)render(initial,{historyMode:false,exact:true,focus:false});
  else{derive(initial);enhance(initial);}
})();
