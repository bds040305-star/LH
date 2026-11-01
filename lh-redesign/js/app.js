/* Static portfolio demo. State stays in this browser; no messages or documents are sent. */
(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const params = new URLSearchParams(location.search);
  const route =
    document.body.dataset.page ||
    location.pathname.split("/").pop().replace(".html", "") ||
    "index";
  const preview = document.body.dataset.view || params.get("view");
  const file = location.pathname.split("/").pop() || "index.html";
  const isGallery = params.has("gallery");
  const STORE = "lh-redesign-v1";
  let listFilter =
    params.get("filter") === "closing"
      ? 1
      : params.get("filter") === "bookmarks"
        ? 2
        : 0;
  const fresh = () => ({
    region: "",
    rent: "매입임대",
    household: "",
    income: false,
    sent: false,
    opened: false,
    signed: false,
    channel: "카카오톡",
    image: "",
    bookmarks: [],
    bank: false,
    schedule: [],
    consent: false,
    draftImage: "",
    noticeId: 0,
    tasks: {},
    docs: { 주민등록등본: true, 가족관계증명서: true, "소득 증빙 서류": true },
  });
  let state = fresh();
  try {
    state = { ...state, ...JSON.parse(localStorage.getItem(STORE) || "{}") };
  } catch (_) {
    /* Storage is optional. */
  }
  const save = () => {
    try {
      localStorage.setItem(STORE, JSON.stringify(state));
    } catch (_) {
      toast("브라우저 저장 공간을 사용할 수 없어요.");
    }
  };
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const icon = (name, folder = "icon") =>
    `<img src="./images/${folder}/${name}" alt="">`;
  const bookmarkIcon = (saved = false) =>
    icon(saved ? "bookmark-saved.svg" : "bookmark.svg", "figma");
  const button = (text, action, kind = "", attrs = "") =>
    `<button type="button" class="btn ${kind}" data-action="${action}" ${attrs}>${text}</button>`;
  const link = (text, href, kind = "") =>
    `<a class="btn ${kind}" href="${href}">${text}</a>`;
  const eyebrow = (text, color = "") =>
    `<span class="eyebrow ${color}">${text}</span>`;
  const header = (title, back = "index.html", side = "") =>
    `<header class="header"><a href="${back}" class="back" aria-label="이전 화면">‹</a><h1>${title}</h1>${side}</header>`;
  const badge = (text = "접수 중", color = "") =>
    `<span class="badge ${color}">${text}</span>`;
  const progress = (n, total = 5, text = "준비 완료") =>
    `<div class="progress"><i style="width:${(n / total) * 100}%"></i></div><p class="progress-label">${n} / ${total} ${text}</p>`;
  const sampleSignature = `<svg viewBox="0 0 200 90" aria-label="서명 예시" role="img"><path d="M65 20C26 1 28 62 66 62C103 62 98 15 79 36C55 61 105 87 125 40C113 75 148 74 154 53C159 62 174 64 181 56" fill="none" stroke="#616970" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  const signatureImage = () =>
    `<div class="signature-preview">${state.image ? `<img src="${escape(state.image)}" alt="가족이 남긴 서명">` : sampleSignature}</div>`;
  const navItems = [
    ["index", "홈", "nav-home.png"],
    ["custom-list", "맞춤공고", "nav-file.png"],
    ["schedule", "내 일정", "nav-calendar.png"],
    ["estate-map", "부동산 맵", "nav-map.png"],
    ["mypage", "MY", "nav-user.png"],
  ];
  function nav(active = route) {
    if (
      [
        "custom-conditions",
        "notice-detail",
        "document-checklist",
        "signature-request",
        "signature-sent",
        "signature-opened",
        "signature-reminder",
      ].includes(active)
    )
      active = "custom-list";
    if (active === "application-status") active = "mypage";
    return `<nav class="nav" aria-label="주요 메뉴">${navItems.map(([r, t, i]) => `<a href="${r}.html" ${r === active ? 'class="active" aria-current="page"' : ""}>${icon(i, "figma")}<span>${t}</span></a>`).join("")}</nav>`;
  }
  const footer = () =>
    `<footer class="footer"><div class="footer-top"><img src="./images/footer-icon/살고 싶은 집과 도시로 국민의 희망을 가꾸는 기업.png" alt="살고 싶은 집과 도시로 국민의 희망을 가꾸는 기업"><img src="./images/footer-icon/한국토지주택공사.png" alt="한국토지주택공사"></div><p>52852 경상남도 진주시 충의로 19 (충무공동) · <button data-action="privacy">개인정보 처리방침</button><br>Copyright 2026 LH All rights reserved. · 포트폴리오 시연</p></footer>`;
  const noticeTitle = "수원시 청년 매입임대<br>예비입주자 모집";
  const activeNoticeTitle = () => notices[state.noticeId]?.[0] || noticeTitle;
  const taskDoc = (title) => ({ "주민등록등본 준비": "주민등록등본" })[title];
  const todo = (title, sub, done = true) => {
    const checked = taskDoc(title)
      ? state.docs[taskDoc(title)]
      : title === "가족 서명 요청"
        ? state.sent
        : (state.tasks[title] ?? done);
    const requestHref =
      title === "가족 서명 요청"
        ? state.sent
          ? "signature-status.html"
          : "signature-share.html"
        : title === "가족 서명 확인"
          ? state.signed
            ? "signature-complete.html"
            : "signature-status.html"
          : "";
    const href = {
      "주민등록등본 준비": "document-checklist.html",
      "가족 서명 요청": "document-checklist.html",
      "가족 서명 확인": "signature-status.html",
      "접수 마감일 확인": "schedule.html",
      "필수 서류 준비": "document-checklist.html",
    }[title];
    const content = `<strong>${title}</strong><p>${sub}</p>`;
    return `<div class="task"><button class="check ${checked ? "done" : ""}" type="button" data-task="${escape(title)}" ${requestHref ? `data-task-href="${requestHref}"` : ""} aria-label="${escape(title.replace(/<br>/g, " "))} 완료 표시" aria-pressed="${checked}">${icon(checked ? "checkbox-checked.png" : "checkbox-empty.png", "figma")}</button>${href ? `<a href="${href}">${content}</a>` : `<div>${content}</div>`}</div>`;
  };
  const doc = (title, sub, done = true) => {
    if (title === "개인정보 수집·이용 동의서")
      return `<div class="doc-item"><a class="check done" href="signature-complete.html" aria-label="가족 서명 확인">${icon("checkbox-checked.png", "figma")}</a><div><strong>${title}</strong><small class="done-text">${sub}</small></div></div>`;
    const checked = state.docs[title] ?? done;
    return `<label class="doc-item"><span class="check"><input type="checkbox" data-doc="${escape(title)}" aria-label="${escape(title)} 준비 완료" ${checked ? "checked" : ""}></span><span><strong>${title}</strong><small class="${checked ? "done-text" : ""}">${checked ? sub : "준비 전"}</small></span></label>`;
  };
  function home() {
    return `<header class="home-header"><a href="index.html" aria-label="LH 청약플러스 홈">${icon("logo.png", "header-icon")}</a><button class="icon-btn" data-action="consult" aria-label="상담 안내">${icon("call.svg", "header-icon")}</button><button class="icon-btn" data-action="search" aria-label="공고 검색">${icon("serch.svg", "header-icon")}</button><button class="icon-btn" data-action="quick" aria-label="빠른 메뉴 열기">${icon("ham-btn.svg", "header-icon")}</button></header><main class="content"><section class="home-intro">${eyebrow("내 집 마련 여정")}<h2>오늘도 내 집 마련을<br><span>차근차근 준비해요</span></h2><p>나에게 맞는 공고와 준비할 일을<br>한눈에 확인해 보세요.</p></section><section class="section"><div class="row between">${eyebrow("나의 맞춤 공고")}<a class="text-link" href="custom-conditions.html">조건 편집 ›</a></div><h3>나에게 맞는 공고</h3><div class="stats"><a class="stat" href="custom-list.html" aria-label="신청 가능한 공고 3건 보기"><span>신청 가능</span><strong>3<small>건</small></strong></a><a class="stat" href="custom-list.html?filter=closing" aria-label="마감 임박 공고 1건 보기"><span>마감 임박</span><strong>1<small>건</small></strong></a></div>${link("맞춤 공고 확인하기", "custom-list.html")}</section><section class="section">${eyebrow("신청 준비")}<h3>오늘 해야 할 일</h3>${todo("주민등록등본 준비", "발급 완료")}${todo("가족 서명 요청", "서류 준비 화면에서 확인해 주세요", false)}${todo("접수 마감일 확인", "마감 전에 미리 준비해 두세요", false)}<a class="text-link" href="document-checklist.html">서류 준비하러 가기 ›</a></section><section class="section"><div class="row between">${eyebrow("저장한 공고")}<span class="interest-icon">${bookmarkIcon()}</span></div><h3>관심 공고</h3>${state.bookmarks.length ? state.bookmarks.map((id) => `<a class="notice" href="notice-detail.html?id=${id}">${notices[id][0]}</a>`).join("") : '<div class="empty">관심 공고를 모아보세요</div>'}</section></main>`;
  }
  function conditions() {
    const count =
      1 +
      Number(!!state.region) +
      Number(!!state.household) +
      Number(state.income);
    return `${header("맞춤 조건 설정", "index.html", '<button class="side" data-action="reset-conditions">초기화 ›</button>')}<main class="content"><section class="hero"><h2>나에게 맞는 공고만<br>골라볼게요</h2><p>조건은 언제든 변경할 수 있어요.</p></section>${progress(count, 4, "조건 설정")}<section class="condition"><h3>지역</h3><button class="select" data-action="region"><span id="selected-region">${escape(state.region || "지역을 선택해 주세요")}</span><span>⌄</span></button></section><section class="condition"><h3>임대 유형</h3><div class="chip-row">${["전세임대", "매입임대", "분양"].map((t) => `<button class="chip ${state.rent === t ? "active" : ""}" data-choice="rent" aria-pressed="${state.rent === t}">${t}</button>`).join("")}</div></section><section class="condition"><h3>세대 구성</h3><div class="chip-row">${["한부모 가정", "청년 1인", "신혼부부"].map((t) => `<button class="chip ${state.household === t ? "active" : ""}" data-choice="household" aria-pressed="${state.household === t}">${t}</button>`).join("")}</div></section><section class="condition"><div class="row between"><h3>소득분위</h3><button class="text-link" data-action="income" aria-label="소득 기준 안내">ⓘ</button></div><div class="row between"><small>모르면 자동 확인하기</small><button class="switch" role="switch" aria-label="소득 자동 확인" aria-checked="${state.income}" data-action="income-toggle"></button></div></section><p class="hint">조건을 모두 모르셔도 괜찮아요.<br>선택한 조건으로 맞는 공고를 먼저 보여드릴게요.</p>${button("조건 저장하고 공고 보기", "save-conditions")}</main>`;
  }
  const notices = [
    [
      "수원시 청년 매입임대<br>예비입주자 모집",
      "매입임대 · 경기도 수원시",
      "2026.09.22",
    ],
    [
      "성남시 매입임대 신규<br>예비입주자 모집",
      "매입임대 · 경기도 성남시",
      "2026.09.24",
    ],
    [
      "하남시 행복주택<br>추가 입주자 모집",
      "행복주택 · 경기도 하남시",
      "2026.09.18",
    ],
  ];
  function noticeList() {
    return `${header("맞춤 공고", "custom-conditions.html", '<a class="side" href="custom-conditions.html">조건 변경 ›</a>')}<main class="content"><section class="hero"><h2>지금 확인할 공고 <span style="color:#70a537">3건</span></h2><p>선택한 조건에 맞는 공고를 모았어요.</p></section><div class="chip-row">${["접수 중", "마감 임박", "관심 공고"].map((t, i) => `<button class="chip ${i === listFilter ? "active" : ""}" data-list-filter="${i}" aria-pressed="${i === listFilter}">${t}</button>`).join("")}</div><div id="notice-results">${noticeCards()}</div></main>`;
  }
  function noticeCards(filter = listFilter) {
    const selected = notices.filter((_, i) =>
      filter === 1
        ? i === 2
        : filter === 2
          ? state.bookmarks.includes(i)
          : true,
    );
    if (!selected.length)
      return '<p class="empty">저장한 관심 공고가 없어요.<br>공고의 북마크를 눌러 저장해 보세요.</p>';
    return notices
      .map(([title, sub, date], i) =>
        selected.includes(notices[i])
          ? `<article class="notice">${badge(i === 2 ? "마감 임박" : "접수 중", i === 2 ? "orange" : "")}<button class="bookmark" data-bookmark="${i}" aria-label="${title.replace("<br>", " ")} 관심 공고 저장" aria-pressed="${state.bookmarks.includes(i)}">${bookmarkIcon(state.bookmarks.includes(i))}</button><a href="notice-detail.html?id=${i}"><h3>${title}</h3><p>${sub}</p><small>접수 마감 ${date}</small></a></article>`
          : "",
      )
      .join("");
  }
  function detail() {
    const i = Math.max(
      0,
      Math.min(
        2,
        Number(params.has("id") ? params.get("id") : state.noticeId) || 0,
      ),
    );
    if (!isGallery) {
      state.noticeId = i;
      save();
    }
    return `${header("공고 상세", "custom-list.html", `<button class="side bookmark-control" data-bookmark="${i}" aria-pressed="${state.bookmarks.includes(i)}" aria-label="관심 공고 저장">${bookmarkIcon(state.bookmarks.includes(i))}</button>`)}<main class="content">${badge()}<h2 class="detail-title">${notices[i][0]}</h2><p class="muted">${notices[i][1]}</p><section class="section">${eyebrow("공고 기본정보")}${[
      ["접수 기간", `2026.09.08 – ${notices[i][2]}`],
      ["공급 대상", "무주택 청년 · 대학생 · 취업준비생"],
      ["모집 지역", notices[i][1].split(" · ")[1]],
    ]
      .map(
        ([a, b], index) =>
          `<div class="bullet with-icon">${icon(["clock.png", "user.png", "pin.png"][index], "figma")}<div><strong>${a}</strong><small>${b}</small></div></div>`,
      )
      .join(
        "",
      )}${button("내 일정에 추가", "add-schedule", "secondary")}</section><section class="section"><h3>신청 전에 확인해 주세요</h3>${todo("신청 자격 확인", "공고의 소득·자산 기준을 확인해 주세요.", false)}${todo("필수 서류 준비", "주민등록등본, 가족관계증명서 등", false)}<p class="hint">모든 서류가 준비되어야 신청을 진행할 수 있어요.</p><h3>준비할 서류 미리보기</h3><div class="bullet">주민등록등본 · 가족관계증명서<br>소득 증빙 서류 · 개인정보 수집·이용 동의서</div>${link("서류 준비 시작하기", "document-checklist.html")}</section><small>실제 공고가 아닌 포트폴리오 시연용 정보입니다.</small></main>`;
  }
  function checklist() {
    const signed = preview === "signed" || state.signed;
    const sent = ["sent", "signed"].includes(preview) || state.sent;
    const opened = state.opened || signed;
    const count =
      Object.values(state.docs).filter(Boolean).length +
      Number(signed) +
      Number(state.bank);
    return `${header("서류 준비", "notice-detail.html")}<main class="content">${eyebrow("준비 중인 공고")}<h2>${activeNoticeTitle()}</h2>${progress(count)}<div class="doc-list">${doc("주민등록등본", "준비 완료")}${doc("가족관계증명서", "준비 완료")}${doc("소득 증빙 서류", "준비 완료")}</div>${signed ? `${doc("개인정보 수집·이용 동의서", "가족 서명 완료")}${signatureImage()}${link("가족 서명 다시 확인하기", "signature-complete.html", "secondary")}` : sent ? `<section class="request-track">${eyebrow("요청 현황")}<h3>개인정보 수집·이용 동의서<br>가족 서명 요청</h3><ol><li class="done"><span>✓</span><div>요청함<small class="muted" style="display:block">${escape(state.channel)}으로 서명 요청을 보냈어요.</small></div></li><li class="${opened ? "done" : ""}"><span>${opened ? "✓" : "2"}</span><div>링크 열림<small class="muted" style="display:block">${opened ? "가족이 서류를 확인했어요." : "가족이 링크를 열면 알려드려요."}</small></div></li><li><span>3</span><div>서명 완료<small class="muted" style="display:block">아직 서명을 기다리고 있어요.</small></div></li></ol>${link("요청 진행 현황 보기", "signature-opened.html", "secondary")}${link("가족에게 도착한 요청 보기", "signature-request.html", "secondary")}${link("요청 다시 보내기", "signature-reminder.html", "secondary")}</section>` : `<section class="signature-need">${eyebrow("가족 서명 필요", "orange")}<h3>개인정보 수집·이용 동의서</h3><p>가족에게 서명을 요청해 주세요.<br>앱 설치 없이 링크에서 서명할 수 있어요.</p>${button("가족에게 서명 요청", "share")}</section>`}<label class="doc-item"><span class="check"><input type="checkbox" id="bank-copy" ${state.bank ? "checked" : ""} aria-label="통장 사본 준비 완료"></span><span><strong>통장 사본</strong><small>${state.bank ? "준비 완료" : "준비 전"}</small></span></label>${signed ? `${button(state.bank ? "신청 준비 완료 · 내 신청 확인" : "남은 서류 확인하기", "remaining")}<p class="hint">서명을 받았어요. 나머지 서류도 준비하면 신청을 진행할 수 있어요.</p>` : '<p class="muted">준비가 끝난 서류는 체크해 주세요.</p>'}<button class="text-link" data-action="reset-demo">시연 처음부터 ↺</button></main>`;
  }
  function sentPage() {
    return `${header("서명 요청 현황", "document-checklist.html")}<main class="content"><section class="hero"><h2>서명 요청이 도착했어요</h2><p>가족에게 서명 요청을 보냈어요.</p></section><p>LH청약플러스<br>도윤님이 서류 서명을 요청했어요. 내용을 확인하고 서명을 남겨 주세요.</p>${link("서류 확인하기", "signature-request.html")}<small>메시지는 이 브라우저 안에서만 시연됩니다.</small><p class="hint">서명은 제출 전에 내용을 확인한 후 진행해 주세요.</p>${link("서류 준비로 돌아가기", "signature-status.html", "secondary")}</main>`;
  }
  let familyStage =
    preview === "done"
      ? "done"
      : ["consent", "document"].includes(preview)
        ? "document"
        : ["empty", "drawn"].includes(preview)
          ? "sign"
          : state.signed
            ? "done"
            : "document";
  let consent =
    preview === "consent" || (preview !== "document" && state.consent);
  let drawn = preview === "drawn";
  function family() {
    if (!state.sent && !preview)
      return `${header("서류 내용 확인", "document-checklist.html")}<main class="content">${eyebrow("가족 서명 · 1/2")}<section class="hero"><h2>아직 서명 요청이 없어요</h2><p>신청자가 서명을 요청하면 확인할 수 있어요.</p></section>${link("서류 준비에서 요청 보내기", "document-checklist.html")}</main>`;
    if (familyStage === "done")
      return `${header("서명 완료", "document-checklist.html")}<main class="content">${eyebrow("서명 완료", "green")}<section class="success"><div class="tick">✓</div><h2>서명이 전달됐어요.</h2><p>도윤님의 서류 준비 화면에 반영됐어요.</p></section><h3>내가 남긴 서명</h3>${signatureImage()}${button("신청자 화면 확인하기", "return-applicant", "secondary")}<p class="muted">포트폴리오 시연으로 실제 개인정보나 전자서명은 전송되지 않습니다.</p><button class="text-link" data-action="reset-demo">다시 처음부터 시연하기 ↺</button></main>`;
    if (familyStage === "sign")
      return `${header("서명하기", "signature-request.html")}<main class="content">${eyebrow("가족 서명 · 2/2")}<section class="hero"><h3 style="margin:0">아래 칸에 손가락으로 서명해 주세요</h3></section><div class="canvas-wrap"><div class="canvas-box"><canvas id="signature-canvas" aria-label="서명 입력 영역" tabindex="0"></canvas><span class="canvas-placeholder" ${drawn ? "hidden" : ""}>여기에 서명해 주세요</span></div></div>${button("다시 쓰기", "clear-signature", "secondary")}<section class="section"><h3>서명 미리보기</h3><small>개인정보 수집·이용 동의서 · 가족</small><div class="signature-preview" id="live-preview">${drawn ? sampleSignature : "<small>서명하면 여기에 표시돼요</small>"}</div>${button("서명 완료", "complete-signature", "", drawn ? "" : "disabled")}<p class="feedback" id="signature-feedback" role="status"></p><small>서명을 완료하면 신청자에게 전달됩니다.</small></section></main>`;
    return `${header("서류 내용 확인", "signature-sent.html")}<main class="content">${eyebrow("가족 서명 · 1/2")}<h2>도윤 님이<br>서명을 요청했어요</h2><section class="paper"><h3>개인정보 수집·이용 동의서</h3><p>서류 제출을 위해 확인이 필요해요.</p><p>서명 요청자: 도윤<br>요청 서류: 개인정보 수집·이용 동의서<br>사용 목적: LH 청약 신청</p><small>실제 개인정보를 수집하지 않는 포트폴리오 시연입니다. 내용을 확인한 뒤 서명해 주세요.</small></section><label class="consent"><input id="consent" type="checkbox" ${consent ? "checked" : ""}>${icon(consent ? "checkbox-checked.png" : "checkbox-empty.png", "figma")}서류 내용을 확인했고 서명에 동의합니다.</label>${button("서명하러 가기", "start-signature", "", consent ? "" : "disabled")}<small>확인 후에만 서명을 진행할 수 있어요.</small></main>`;
  }
  function openedPage() {
    return `${header("서명 진행 현황", "signature-status.html")}<main class="content">${eyebrow("가족 서명")}<h2>가족이 서류를<br>확인했어요</h2><section class="panel soft"><ol class="step-list"><li><strong>요청함</strong><small>가족에게 요청을 보냈어요.</small></li><li><strong>링크 열림</strong><small>가족이 서류 내용을 확인했어요.</small></li><li><strong>서명 대기</strong><small>서명이 완료되면 알려드릴게요.</small></li></ol></section>${link("서류 준비로 돌아가기", "signature-status.html")}${link("가족 서명 화면 확인하기", "signature-request.html", "secondary")}</main>`;
  }
  function reminder() {
    return `${header("서명 재요청 안내", "signature-status.html")}<main class="content">${eyebrow("재요청 안내", "orange")}<section class="hero"><h2>아직 남은 서류가 있어요.</h2><p>가족 서명이 완료되면 준비를 이어갈 수 있어요.</p></section><p class="hint" style="background:var(--peach);color:var(--orange)">한 번 더 안내하면 가족이 서명을 놓치지 않을 수 있어요.</p>${button("요청 안내문 다시 보내기", "resend")}<p class="feedback" role="status" id="reminder-feedback"></p></main>`;
  }
  let weekOffset = 0,
    selectedDay = 18,
    selectedStamp = new Date(2026, 8, 18).getTime();
  const weekStart = () => new Date(2026, 8, 13 + weekOffset * 7);
  function schedule() {
    return `${header("내 일정")}<main class="content"><section class="hero"><h3 style="margin-bottom:5px">잊지 않도록, 내 일정 알림</h3><p>2026년 9월 · 다가오는 일정을 확인해 보세요.</p></section><div class="calendar-head"><strong>${weekStart().getFullYear()}년 ${weekStart().getMonth() + 1}월</strong><div><button data-action="prev-week" aria-label="이전 주">‹</button><button data-action="next-week" aria-label="다음 주">›</button></div></div><div class="calendar">${["일", "월", "화", "수", "목", "금", "토"].map((t) => `<span>${t}</span>`).join("")}${Array.from(
      { length: 7 },
      (_, i) => {
        const date = new Date(2026, 8, 13 + i + weekOffset * 7),
          d = date.getDate();
        return `<button class="${date.getTime() === selectedStamp ? "active" : ""}" data-day="${d}" data-date="${date.getTime()}">${d}<small>${date.getTime() === new Date(2026, 8, 18).getTime() ? "오늘" : "·"}</small></button>`;
      },
    ).join(
      "",
    )}</div><h3 id="selected-day">${new Date(selectedStamp).getMonth() + 1}월 ${selectedDay}일 일정</h3><div id="day-tasks">${selectedStamp === new Date(2026, 8, 18).getTime() ? `${state.schedule.map((id) => `<a href="notice-detail.html?id=${id}">${todo(notices[id][0], "내가 추가한 공고 일정", false)}</a>`).join("")}${todo("가족 서명 확인", "수원시 청년 매입임대")}${todo("주민등록등본 준비", "발급해서 미리 준비해 두세요", false)}` : '<p class="empty">등록된 일정이 없어요.</p>'}</div><section class="panel warning">${eyebrow("놓치지 마세요", "orange")}<h3>수원시 청년 매입임대<br>서류 제출을 준비해요</h3>${link("공고 확인하기", "notice-detail.html", "secondary")}${link("준비할 서류 보기", "document-checklist.html", "secondary")}</section></main>`;
  }
  function application() {
    return `${header("신청 현황", "mypage.html")}<main class="content">${badge("진행 중")}<h2 style="margin-top:22px">서류 심사가<br>진행 중이에요</h2><p class="muted">${activeNoticeTitle().split("<br>")[0]}</p><section class="panel soft"><ol class="step-list"><li><strong>서류 제출 완료</strong><small>필요한 서류를 모두 제출했어요.</small></li><li><strong>서류 심사 중</strong><small>제출 서류를 확인하고 있어요.</small></li><li><strong>결과 발표 예정</strong><small>심사 결과가 나오면 알려드릴게요.</small></li></ol></section><h3>제출한 서류</h3><a class="file" href="document-checklist.html">${icon("file.png", "figma")}가족관계증명서<span style="margin-left:auto;color:#777">확인 ›</span></a><p class="muted">결과 발표 전까지 제출한 서류를 확인할 수 있어요.</p>${link("내 신청 확인하기", "mypage.html")}</main>`;
  }
  let mapFilter = "match";
  function mapPage() {
    return `${header("부동산맵")}<main class="content"><h3>지역</h3><button class="select" data-action="map-region">${escape(state.region || "지역을 선택해 주세요")}<span>⌄</span></button><div class="chip-row"><button class="chip ${mapFilter === "match" ? "active" : ""}" data-map="match" aria-pressed="${mapFilter === "match"}">내 조건만</button><button class="chip ${mapFilter === "all" ? "active" : ""}" data-map="all" aria-pressed="${mapFilter === "all"}">전체 보기</button></div><div class="map" role="group" aria-label="주변 공고 위치 개략도"><span class="map-label" style="left:20px;top:25px">수원시</span><span class="map-label" style="right:20px;bottom:25px">성남시</span><button style="left:25%;top:40%" data-pin="0" aria-label="수원시 청년 매입임대">${icon("pin.png", "figma")}</button><button style="left:66%;top:57%" data-pin="1" aria-label="성남시 매입임대">${icon("pin.png", "figma")}</button>${mapFilter === "all" ? '<button style="left:53%;top:19%" data-pin="2" aria-label="하남시 행복주택"><img src="./images/figma/pin.png" alt=""></button>' : ""}</div><section class="hero"><h2>주변 공고 <span style="color:#6d9b3d">${mapFilter === "all" ? 3 : 2}건</span></h2><p>실제 위치 서비스가 아닌 공고 위치 시연 지도입니다.</p></section>${notices
      .slice(0, mapFilter === "all" ? 3 : 2)
      .map(
        ([title], i) =>
          `<a class="bullet" href="notice-detail.html?id=${i}"><div><strong>${title}</strong><small>현재 위치 ${i ? 5.4 : 2.1}km ›</small></div></a>`,
      )
      .join("")}</main>`;
  }
  function mypage() {
    return `${header("마이페이지")}<main class="content"><section class="profile"><span class="avatar" aria-hidden="true">${icon("user.png", "figma")}</span><div><strong>도윤님</strong><br><a class="text-link" href="custom-conditions.html">내 조건 프로필 관리 ›</a></div></section><h3>신청 현황</h3><a class="panel soft" href="application-status.html" style="display:block">${eyebrow(activeNoticeTitle().split("<br>")[0])}<h3>서류 심사 중 <span style="float:right;font-size:10px;color:#777">진행 현황 ›</span></h3><div class="progress"><i style="width:66%"></i></div><div class="row between"><small>서류 제출</small><small>심사 중</small><small>결과 발표</small></div><p style="color:#6b9b36;font-size:11px">✓ 제출한 서류를 확인하고 있어요.</p></a><h3>제출 서류함</h3><button class="select" data-action="files">${icon("file.png", "figma")}가족관계증명서 <span>⌄</span></button><div id="my-files" hidden><a class="file" href="document-checklist.html">서류 준비 현황 확인 ›</a></div><div style="height:80px"></div></main>`;
  }
  const views = window.LH_SCREENS.map((screen) => [screen.title, screen.file]);
  function gallery() {
    document.body.className = "gallery-page";
    document.title = "LH 청약플러스 · 전체 화면";
    $("#app").outerHTML =
      `<section class="guide"><h1>LH 청약플러스 · UI 기준 정비</h1><p class="muted">첨부 화면을 기준으로 구성한 디자인 시스템과 전체 화면 · 각 화면 제목을 누르면 직접 사용할 수 있습니다.</p><div class="guide-grid"><section><h2>01 Typography</h2><small>체계적인 위계와 읽기 쉬운 한글</small><h2 style="font-size:28px">28 / Bold · 페이지 제목</h2><h2>24 / Bold · 섹션 제목</h2><h3>19 / Bold · 카드 제목</h3><p>17 / Bold · 본문 강조</p><p>15 / Regular · 일반 본문</p><small>11 / Regular · 안내 문구</small></section><section><h2>02 Color</h2>${[
        ["#0066B3", "기본 버튼 · 주요 액션"],
        ["#84C814", "완료 · 체크"],
        ["#171717", "제목 · 본문"],
        ["#777777", "보조 문구"],
        ["#EEF5FC", "정보 배경"],
        ["#EDF5E8", "안내 · 완료 배경"],
        ["#FFF6EA", "주의 · 재요청 배경"],
      ]
        .map(
          ([c, t]) =>
            `<div class="swatch"><i style="background:${c}"></i>${c} ${t}</div>`,
        )
        .join(
          "",
        )}</section><section><h2>03 Layout & Shape</h2><h3>390px / 4 Columns</h3><p>좌우 여백 22px · 카드 간격 16px<br>헤더 높이 66px · 하단 메뉴 80px<br>버튼 높이 46px · 카드 모서리 20px</p><div class="chip-row"><span class="chip active">2px</span><span class="chip">4px</span><span class="chip">8px</span><span class="chip">16px</span></div><small>본문 → 카드 → 공통 푸터 → 하단 메뉴<br>바텀시트는 화면 하단에서 열립니다.</small></section><section><h2>04 State & Use</h2>${badge()} ${badge("완료", "green")} ${badge("가족 서명 필요", "orange")}<p>선택한 조건은 파란색<br>준비 완료는 초록색<br>대기·재요청은 주황색</p><h3>포트폴리오 안내</h3><small>실제 메시지 발송, 전자서명 인증, 청약 신청은 하지 않습니다. 상태는 현재 브라우저에만 저장됩니다.</small></section></div><section class="guide-components"><h3>공통 컴포넌트 · 버튼 / 상태 / 선택 / 하단 메뉴</h3><div class="row">${link("기본 버튼", "index.html")}${link("보조 버튼", "custom-conditions.html", "outline")}<button class="btn" disabled>비활성 버튼</button>${badge()}${badge("완료", "green")}${badge("가족 서명 필요", "orange")}<select class="select" aria-label="지역 예시"><option>경기도 · 수원시</option></select><label class="guide-check"><span class="check"><input type="checkbox" checked aria-label="선택 완료 예시"></span> 선택 완료</label></div><div class="nav-examples">${navItems.map(([r]) => nav(r)).join("")}</div>${footer()}<div class="sample-logo">${icon("logo.png", "header-icon")}</div></section></section><div class="gallery-heading"><div class="overview-links"><a href="index.html">홈에서 시작하기 ↗</a><a href="style-guide.html">스타일 가이드 ↗</a><a href="help.html">도움말 ↗</a></div><h2>01–23 · 기본 흐름에 적용한 화면</h2><p>기본 화면과 팝업·동의·입력·완료 상태까지 모두 코드로 구현했습니다.</p></div><section class="screen-grid">${views.map(([title, url], i) => `<article class="screen-card"><a href="${url}">${String(i + 1).padStart(2, "0")} · ${title} ↗</a><div class="screen-viewport"><iframe title="${title}" src="${url}${url.includes("?") ? "&" : "?"}gallery=1" loading="eager"></iframe></div></article>`).join("")}</section>`;
    const interaction = document.createElement("div");
    interaction.innerHTML =
      '<div id="modal-root"></div><div id="toast" class="toast" role="status" hidden></div>';
    document.body.append(interaction);
    const resize = () => {
      $$(".screen-viewport").forEach((el) => {
        const frame = el.firstElementChild;
        const scale = el.clientWidth / 390;
        const content = frame.contentDocument?.querySelector(".app");
        const height = Math.max(1050, content?.scrollHeight || 1050);
        frame.style.height = height + "px";
        frame.style.transform = `scale(${scale})`;
        el.style.height = height * scale + "px";
      });
    };
    $$(".screen-viewport iframe").forEach((frame) =>
      frame.addEventListener("load", () => {
        resize();
        frame.contentDocument?.fonts.ready.then(resize);
      }),
    );
    new ResizeObserver(resize).observe($(".screen-grid"));
    resize();
    if (route === "style-guide") {
      $$(".gallery-heading,.screen-grid").forEach((el) => el.remove());
      const back = document.createElement("a");
      back.href = "screens.html";
      back.className = "text-link";
      back.textContent = "전체 화면과 연결 확인하기 →";
      $(".guide").append(back);
    }
  }

  const pages = {
    index: home,
    "custom-conditions": conditions,
    "custom-list": noticeList,
    "notice-detail": detail,
    "document-checklist": checklist,
    "signature-sent": sentPage,
    "signature-opened": openedPage,
    "signature-request": family,
    "signature-reminder": reminder,
    schedule,
    "application-status": application,
    "estate-map": mapPage,
    mypage,
  };
  function render() {
    if (route === "screens" || route === "style-guide") {
      gallery();
      return;
    }
    const page = pages[route] || home;
    $("#app").innerHTML =
      `<div class="app">${page()}${footer()}${nav()}<div id="modal-root"></div><div id="toast" class="toast" role="status" hidden></div></div>`;
    if (route === "signature-request" && familyStage === "sign") setupCanvas();
  }
  let modalOpener = null,
    oldOverflow = "";
  function openSheet(title, body) {
    if (!$("#modal-root")) return;
    modalOpener = document.activeElement;
    oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    $("#modal-root").innerHTML =
      `<div class="overlay"><section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabindex="-1"><div class="handle"></div><div class="row between"><h2 id="sheet-title">${title}</h2><button class="close" data-action="close" aria-label="닫기">${icon("close.png", "figma")}</button></div>${body}</section></div>`;
    $(".sheet").focus();
  }
  function closeSheet() {
    if (!$("#modal-root")) return;
    const destinations = {
      "home-menu.html": "index.html",
      "region-select.html":
        params.get("from") === "map"
          ? "estate-map.html"
          : "custom-conditions.html",
      "income-guide.html": "custom-conditions.html",
      "signature-share.html": "document-checklist.html",
    };
    if (destinations[file]) {
      location.href = destinations[file];
      return;
    }
    $("#modal-root").innerHTML = "";
    document.body.style.overflow = oldOverflow;
    if (modalOpener?.isConnected) modalOpener.focus();
  }
  let toastTimer;
  function toast(text) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 3200);
  }
  function share() {
    openSheet(
      "가족에게 서명 요청",
      `<p>개인정보 수집·이용 동의서 · 1건</p><div class="chip-row">${["카카오톡", "문자"].map((t) => `<button class="chip ${state.channel === t ? "active" : ""}" data-channel="${t}" aria-pressed="${state.channel === t}">${t}</button>`).join("")}</div><section class="paper"><h3>LH청약플러스</h3><p>도윤님이 서류 서명을 요청했어요.<br>아래 링크에서 내용을 확인하고 서명해 주세요.</p><small>앱 설치 없이 · 브라우저에서 서명</small></section>${button(state.channel + "으로 요청 보내기", "send")}${button("링크 복사하기", "copy-link", "secondary")}`,
    );
  }
  function regions() {
    openSheet(
      "어디의 공고를 볼까요?",
      `<div style="margin:15px 0">${["전국", "경기도 · 수원시", "서울특별시", "인천광역시", "부산광역시"].map((t) => `<button class="region-option ${state.region === t ? "active" : ""}" data-region="${t}" aria-pressed="${state.region === t}">${t}</button>`).join("")}</div>${button("경기도 선택하기", "confirm-region")}`,
    );
  }
  function income() {
    openSheet(
      "소득 기준 확인",
      `<h3 style="margin-top:24px">잘 모르셔도 괜찮아요</h3><p>가구원 수와 소득에 따라 확인해야 할 기준이 달라요.<br>정확한 기준은 공고문에서 확인할 수 있어요.</p><p class="hint">공고를 먼저 확인하고 필요한 조건을 함께 준비해요.</p>${button("확인했어요", "close")}`,
    );
  }
  function quick() {
    openSheet(
      "무엇을 도와드릴까요?",
      `<p>자주 찾는 메뉴를 모았어요.</p><div class="quick-grid">${[
        [
          "sliders.png",
          "맞춤 조건 설정",
          "내 조건에 맞는 공고",
          "custom-conditions.html",
        ],
        ["calendar.png", "청약 일정", "내 일정 한눈에 보기", "schedule.html"],
        [
          "file.png",
          "청약 가이드",
          "처음이라면 읽어보세요",
          "document-checklist.html",
        ],
        ["qua.svg", "도움말", "궁금한 점을 찾아보기", "help.html"],
      ]
        .map(
          ([i, t, s, h]) =>
            `<a href="${h}">${icon(i, i.endsWith(".png") ? "figma" : "main-popup-icon")}<strong>${t}</strong><small>${s}</small></a>`,
        )
        .join("")}</div>`,
    );
  }
  function setupCanvas() {
    const canvas = $("#signature-canvas");
    const rect = canvas.getBoundingClientRect(),
      ratio = devicePixelRatio || 1;
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    ctx.strokeStyle = "#616970";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    let down = false;
    const showPreview = () => {
      const image = canvas.toDataURL();
      if (!isGallery) {
        state.draftImage = image;
        save();
        history.replaceState(null, "", "signature-preview.html");
      }
      $("#live-preview").innerHTML =
        `<img src="${image}" alt="입력한 서명 미리보기">`;
    };
    if (drawn && state.draftImage) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
        $("#live-preview").innerHTML =
          `<img src="${state.draftImage}" alt="입력한 서명 미리보기">`;
      };
      img.src = state.draftImage;
    } else if (drawn) {
      ctx.beginPath();
      ctx.moveTo(80, 45);
      ctx.bezierCurveTo(20, 5, 30, 100, 95, 95);
      ctx.bezierCurveTo(150, 90, 125, 15, 100, 65);
      ctx.bezierCurveTo(80, 120, 170, 130, 180, 70);
      ctx.bezierCurveTo(170, 125, 220, 122, 235, 90);
      ctx.stroke();
      $("#live-preview").innerHTML =
        `<img src="${canvas.toDataURL()}" alt="서명 예시 미리보기">`;
    }
    const point = (e) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      down = true;
      drawn = true;
      canvas.setPointerCapture(e.pointerId);
      const [x, y] = point(e);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 0.1, y + 0.1);
      ctx.stroke();
      $(".canvas-placeholder").hidden = true;
      $('[data-action="complete-signature"]').disabled = false;
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!down) return;
      ctx.lineTo(...point(e));
      ctx.stroke();
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((t) =>
      canvas.addEventListener(t, () => {
        if (down) {
          down = false;
          showPreview();
        }
      }),
    );
    canvas.clear = () => {
      if (!isGallery) {
        state.draftImage = "";
        save();
        history.replaceState(null, "", "signature-pad.html");
      }
      ctx.clearRect(0, 0, rect.width, rect.height);
      drawn = false;
      $(".canvas-placeholder").hidden = false;
      $("#live-preview").innerHTML = "<small>서명하면 여기에 표시돼요</small>";
      $('[data-action="complete-signature"]').disabled = true;
    };
  }
  document.addEventListener("click", async (e) => {
    const el = e.target.closest("button,a");
    if (!el) return;
    if (el.matches("[data-task]")) {
      if (el.dataset.taskHref) {
        location.href = el.dataset.taskHref;
        return;
      }
      const checked = el.getAttribute("aria-pressed") !== "true";
      if (taskDoc(el.dataset.task))
        state.docs[taskDoc(el.dataset.task)] = checked;
      else state.tasks[el.dataset.task] = checked;
      save();
      render();
      return;
    }
    if (el.matches("[data-choice]")) {
      state[el.dataset.choice] = el.textContent;
      save();
      render();
      return;
    }
    if (el.matches("[data-region]")) {
      state.region = el.dataset.region;
      save();
      closeSheet();
      return;
    }
    if (el.matches("[data-channel]")) {
      state.channel = el.dataset.channel;
      save();
      $$("[data-channel]").forEach((b) => {
        b.classList.toggle("active", b === el);
        b.setAttribute("aria-pressed", String(b === el));
      });
      $('[data-action="send"]').textContent =
        state.channel + "으로 요청 보내기";
      return;
    }
    if (el.matches("[data-bookmark]")) {
      const n = Number(el.dataset.bookmark);
      state.bookmarks = state.bookmarks.includes(n)
        ? state.bookmarks.filter((x) => x !== n)
        : [...state.bookmarks, n];
      save();
      const pressed = state.bookmarks.includes(n);
      el.setAttribute("aria-pressed", String(pressed));
      el.innerHTML = bookmarkIcon(pressed);
      if (route === "custom-list" && listFilter === 2)
        $("#notice-results").innerHTML = noticeCards();
      toast(pressed ? "관심 공고에 저장했어요." : "관심 공고에서 해제했어요.");
      return;
    }
    if (el.matches("[data-list-filter]")) {
      listFilter = Number(el.dataset.listFilter);
      $$("[data-list-filter]").forEach((b) => {
        b.classList.toggle("active", b === el);
        b.setAttribute("aria-pressed", String(b === el));
      });
      $("#notice-results").innerHTML = noticeCards(
        Number(el.dataset.listFilter),
      );
      return;
    }
    if (el.matches("[data-map]")) {
      mapFilter = el.dataset.map;
      render();
      return;
    }
    if (el.matches("[data-pin]")) {
      location.href = `notice-detail.html?id=${el.dataset.pin}`;
      return;
    }
    if (el.matches("[data-day]")) {
      selectedDay = Number(el.dataset.day);
      selectedStamp = Number(el.dataset.date);
      render();
      return;
    }
    switch (el.dataset.action) {
      case "quick":
        location.href = "home-menu.html";
        break;
      case "region":
        location.href = "region-select.html";
        break;
      case "map-region":
        location.href = "region-select.html?from=map";
        break;
      case "confirm-region":
        state.region = "경기도 · 수원시";
        save();
        closeSheet();
        break;
      case "income":
        location.href = "income-guide.html";
        break;
      case "income-toggle":
        state.income = !state.income;
        save();
        render();
        break;
      case "reset-conditions":
        Object.assign(state, {
          region: "",
          rent: "매입임대",
          household: "",
          income: false,
        });
        save();
        render();
        break;
      case "save-conditions":
        save();
        location.href = "custom-list.html";
        break;
      case "share":
        location.href = "signature-share.html";
        break;
      case "send":
        Object.assign(state, {
          sent: true,
          opened: false,
          signed: false,
          consent: false,
          draftImage: "",
          image: "",
        });
        save();
        location.href = "signature-sent.html";
        break;
      case "close":
        closeSheet();
        break;
      case "start-signature":
        if (!$("#consent")?.checked) return;
        state.opened = true;
        state.consent = true;
        state.draftImage = "";
        save();
        location.href = "signature-pad.html";
        break;
      case "clear-signature":
        $("#signature-canvas")?.clear();
        break;
      case "complete-signature":
        if (!drawn) return;
        Object.assign(state, {
          sent: true,
          opened: true,
          signed: true,
          image: $("#signature-canvas").toDataURL(),
        });
        save();
        location.href = "signature-complete.html";
        break;
      case "return-applicant":
        location.href = "document-signed.html";
        break;
      case "reset-demo":
        Object.assign(state, {
          sent: false,
          opened: false,
          signed: false,
          consent: false,
          draftImage: "",
          image: "",
          bank: false,
          docs: {
            주민등록등본: true,
            가족관계증명서: true,
            "소득 증빙 서류": true,
          },
          tasks: {},
        });
        save();
        location.href = "document-checklist.html";
        break;
      case "resend":
        location.href = "signature-share.html?resend=1";
        break;
      case "remaining":
        if (state.bank && Object.values(state.docs).every(Boolean)) {
          location.href = "application-status.html";
        } else {
          toast("아직 준비하지 않은 서류를 확인하고 체크해 주세요.");
          const pending = $(
            "[data-doc]:not(:checked),#bank-copy:not(:checked)",
          );
          pending?.scrollIntoView({ block: "center" });
          pending?.focus();
        }
        break;
      case "prev-week":
        weekOffset--;
        selectedStamp = weekStart().getTime();
        selectedDay = weekStart().getDate();
        render();
        break;
      case "next-week":
        weekOffset++;
        selectedStamp = weekStart().getTime();
        selectedDay = weekStart().getDate();
        render();
        break;
      case "add-schedule":
        const id = Math.max(0, Math.min(2, Number(params.get("id")) || 0));
        if (!state.schedule.includes(id)) state.schedule.push(id);
        save();
        toast("내 일정에 추가했어요.");
        break;
      case "files":
        $("#my-files").hidden = !$("#my-files").hidden;
        el.setAttribute("aria-expanded", String(!$("#my-files").hidden));
        break;
      case "copy-link": {
        const url = new URL("signature-request.html", location.href).href;
        let copied = false;
        try {
          await navigator.clipboard.writeText(url);
          copied = true;
        } catch (_) {}
        openSheet(
          "서명 확인 링크",
          `<p>${copied ? "링크를 복사했어요." : "아래 링크를 선택해 복사하거나 바로 열어볼 수 있어요."}</p><label for="share-link">서명 확인 주소</label><input class="search-input" id="share-link" type="text" readonly value="${escape(url)}">${link("가족 서명 화면 열어보기", "signature-request.html")}${link("요청 화면으로 돌아가기", "signature-share.html", "secondary")}`,
        );
        $("#share-link").select();
        break;
      }
      case "privacy":
        openSheet(
          "개인정보 안내",
          "<p>이 사이트는 포트폴리오 시연입니다. 입력한 서명과 준비 상태는 이 브라우저에만 저장되며 외부 서버로 전송하지 않습니다.</p>" +
            button("확인", "close"),
        );
        break;
      case "consult":
        openSheet(
          "상담 안내",
          '<h3 style="margin-top:20px">LH 상담센터 1600-1004</h3><p>평일 09:00–18:00<br>실제 신청과 자격 문의는 LH 공식 채널을 이용해 주세요.</p>' +
            button("확인", "close"),
        );
        break;
      case "search":
        openSheet(
          "공고 검색",
          '<label class="sr-only" for="search-query">검색어</label><input class="search-input" id="search-query" placeholder="지역 또는 공고 이름을 입력하세요">' +
            button("검색하기", "search-submit"),
        );
        $("#search-query").focus();
        break;
      case "search-submit": {
        const q = $("#search-query").value.trim();
        if (!q) {
          toast("검색어를 입력해 주세요.");
          $("#search-query").focus();
          break;
        }
        const found = notices.findIndex((n) => (n[0] + n[1]).includes(q));
        if (found >= 0) location.href = `notice-detail.html?id=${found}`;
        else toast("검색 결과가 없어요. 지역 이름을 확인해 주세요.");
        break;
      }
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.matches("[data-doc]")) {
      state.docs[e.target.dataset.doc] = e.target.checked;
      save();
      render();
    }
    if (e.target.id === "consent") {
      state.consent = e.target.checked;
      save();
      location.href = e.target.checked
        ? "signature-consent.html"
        : "signature-request.html";
    }
    if (e.target.id === "bank-copy") {
      state.bank = e.target.checked;
      save();
      render();
    }
  });
  document.addEventListener("click", (e) => {
    if (e.target.classList.contains("overlay")) closeSheet();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.id === "search-query") {
      e.preventDefault();
      $('[data-action="search-submit"]')?.click();
      return;
    }
    const sheet = $(".sheet");
    if (!sheet) return;
    if (e.key === "Escape") {
      closeSheet();
      return;
    }
    if (e.key === "Tab") {
      const f = $$(
        'a[href],button:not(:disabled),input,select,[tabindex="0"]',
        sheet,
      );
      if (!f.length) {
        e.preventDefault();
        return;
      }
      const first = f[0],
        last = f[f.length - 1];
      if (
        e.shiftKey &&
        (document.activeElement === first || document.activeElement === sheet)
      ) {
        e.preventDefault();
        last.focus();
      } else if (
        !e.shiftKey &&
        (document.activeElement === last || document.activeElement === sheet)
      ) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  if (route === "help")
    pages.help = () =>
      `${header("도움말")}<main class="content">${eyebrow("청약 준비 가이드")}<h2>처음이라도<br>차근차근 준비해요</h2>${[
        [
          "맞춤 공고는 어떻게 보나요?",
          "맞춤 조건에서 지역과 임대 유형을 선택하면 관련 공고를 볼 수 있어요.",
        ],
        [
          "가족 서명은 어떻게 받나요?",
          "서류 준비에서 가족에게 서명을 요청하고, 요청 메시지의 링크에서 동의 후 직접 서명해 주세요.",
        ],
        [
          "실제 신청이 되나요?",
          "이 사이트는 포트폴리오 시연으로 실제 메시지나 청약 신청을 전송하지 않아요.",
        ],
      ]
        .map(
          ([q, a]) =>
            `<details class="section"><summary>${q}</summary><p>${a}</p></details>`,
        )
        .join(
          "",
        )}${link("모든 화면 보기", "screens.html", "secondary")}${link("스타일 가이드", "style-guide.html", "secondary")}</main>`;
  // Preview URLs show isolated reference states and never change persisted application state.
  if (params.has("gallery")) state = fresh();
  if (preview === "opened") state = { ...state, sent: true, opened: true };
  if (
    route === "signature-request" &&
    state.sent &&
    ["signature-request.html", "signature-consent.html"].includes(file) &&
    !isGallery
  ) {
    state.opened = true;
    save();
  }
  render();
  if (preview === "quick") quick();
  if (preview === "region") regions();
  if (preview === "income") income();
  if (preview === "share") share();
})();
