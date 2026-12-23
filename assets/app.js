/* Dina Jin Bae — site script. Content lives in /content/*.json (edit via Pages CMS). */
(function () {
  "use strict";

  const T = {
    en: { home: "Home", exhibitions: "Exhibitions", studio: "Studio Notes", bio: "Bio", works: "Works", contact: "Contact", cv: "Download CV (PDF)",
      view: "Installation view", read: "Read article", soon: "Images coming soon.",
      email: "Email", instagram: "Instagram", send: "Send message", name: "Name", yourEmail: "Your email",
      message: "Message", sending: "Sending…", sent: "Thank you. Your message has been sent.",
      failed: "Sorry, something went wrong. Please email directly.", formTitle: "Send a message",
      notFound: "Page not found." },
    ko: { home: "홈", bio: "소개", works: "작업", contact: "연락처", cv: "CV 다운로드 (PDF)",
      view: "설치 전경", read: "기사 보기", soon: "작품 이미지가 곧 업데이트됩니다.",
      email: "이메일", instagram: "인스타그램", send: "메시지 보내기", name: "이름", yourEmail: "이메일 주소",
      message: "메시지", sending: "보내는 중…", sent: "감사합니다. 메시지가 전송되었습니다.",
      failed: "전송에 실패했습니다. 이메일로 직접 연락해 주세요.", formTitle: "메시지 보내기",
      notFound: "페이지를 찾을 수 없습니다." }
  };

  let D = null, timer = null; const lang = "en";
  const $ = (s, r = document) => r.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const img = p => (window.__IMG__ && window.__IMG__[p]) || p;
  const L = (o, k) => (o && (o[k + "_" + lang] || o[k + "_en"])) || "";
  const t = k => T[lang][k];
  const store = (k, v) => { try { v === undefined ? (v = localStorage.getItem(k)) : localStorage.setItem(k, v); } catch (e) { v = null; } return v; };

  async function load() {
    if (window.__DATA__) return window.__DATA__;
    const get = f => fetch("content/" + f + ".json", { cache: "no-cache" }).then(r => r.json());
    const [site, bio, works] = await Promise.all([get("site"), get("bio"), get("works")]);
    return { site, bio, works };
  }

  /* ---------- routing: #/en/works/2026 ---------- */
  function parse() {
    const h = location.hash.replace(/^#\/?/, "").replace(/^(en|ko)(\/|$)/, "").split("/");
    return { page: h[0] || "", sub: decodeURIComponent(h[1] || "") };
  }
  const href = (page, sub) => "#/" + (page || "") + (sub ? "/" + encodeURIComponent(sub) : "");

  function route() {
    const r = parse();
    clearInterval(timer);
    chrome(r);
    const main = $("#main");
    const view = { "": home, bio, works, contact, exhibitions, studio }[r.page];
    main.innerHTML = view ? view(r) : `<section class="page"><p class="empty">${t("notFound")}</p></section>`;
    main.firstElementChild && main.firstElementChild.classList.add("fade");
    if (r.page === "" ) { startSlides(); bindHomeWorks(); }
    if (r.page === "contact") bindForm();
    closeMobile();
    window.scrollTo(0, 0);
    const name = L(D.site, "name");
    document.title = r.page ? `${t(r.page)} — ${name}` : name;
  }

  /* ---------- header / nav ---------- */
  function sections() { return [{slug:"selected",menu_en:"Selected Works",selected:true}, ...(D.works.sections || []).filter(s => s.slug)]; }
  function chrome(r) {
    $(".wordmark").textContent = L(D.site, "name");
    $(".wordmark").href = href("");
    document.querySelectorAll(".nav [data-route]").forEach(a => {
      const p = a.dataset.route; a.href = href(p); a.textContent = t(p || "home");
      a.classList.toggle("active", p === r.page);
    });
    $("#works-submenu").innerHTML = sections().map(s => `<a href="${href("works", s.slug)}">${esc(L(s, "menu"))}</a>`).join("");
    $("#mobile-menu").innerHTML =
      `<a href="${href("")}">${t("home")}</a><a href="${href("bio")}">${t("bio")}</a>` +
      `<a href="${href("works")}">${t("works")}</a><div class="sub">` +
      sections().map(s => `<a href="${href("works", s.slug)}">${esc(L(s, "menu"))}</a>`).join("") +
      `</div><a href="${href("exhibitions")}">Exhibitions</a><a href="${href("studio")}">Studio Notes</a><a href="${href("contact")}">${t("contact")}</a>`;
    $("#footer-text").textContent = `© ${new Date().getFullYear()} ${D.site.name_en}. All rights reserved.`;
  }
  function closeMobile() { $("#mobile-menu").hidden = true; $(".menu-btn").setAttribute("aria-expanded", "false"); document.body.style.overflow = ""; }
  $(".menu-btn").addEventListener("click", () => {
    const open = $("#mobile-menu").hidden;
    $("#mobile-menu").hidden = !open; $(".menu-btn").setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  });

  /* ---------- works helpers ---------- */
  function allWorks() { return sections().flatMap(s => s.collect_recent || s.selected ? [] : (s.works || [])); }
  function sectionWorks(s) { return s.selected ? (D.works.selected_titles || []).map(title => allWorks().find(w => w.title_en === title)).filter(Boolean).map(w => ({...w,group:""})) : s.collect_recent ? allWorks().filter(w => w.recent) : (s.works || []); }
  function caption(w) {
    const parts = [L(w, "medium"), w.size].filter(Boolean).join(", ");
    return `<b>${esc(L(w, "title") || "Untitled")}</b>${w.year ? ", " + esc(w.year) : ""}${parts ? "<br>" + esc(parts) : ""}${L(w, "note") ? "<br>" + esc(L(w, "note")) : ""}`;
  }

  /* ---------- pages ---------- */
  function home() {
    const h = D.site.home || {};
    let slides = (h.slides || []).filter(s => s.image).map(s => ({ src: s.image, cap: L(s, "caption"), fit:s.fit }));
    if (h.use_recent_works || !slides.length) {
      slides = allWorks().filter(w => w.recent).map(w => ({ src: w.image, cap: [L(w, "title"), w.year].filter(Boolean).join(", ") }));
    }
    if (!slides.length) return `<section class="page"></section>`;
    return `<section class="home" data-interval="${(h.interval_seconds || 5) * 1000}">` +
      slides.map((s, i) => `<div class="slide${i ? "" : " on"}"><img class="${s.fit === "contain" ? "contain" : ""}" src="${esc(img(s.src))}" alt="${esc(s.cap || L(D.site, "name"))}" ${i ? 'loading="lazy"' : ""}><span class="cap">${esc(s.cap)}</span></div>`).join("") +
      (slides.length > 1 ? `<div class="dots"><button class="hero-prev" aria-label="Previous slide">‹</button>${slides.map((_, i) => `<button aria-label="Slide ${i + 1}" class="${i ? "" : "on"}"></button>`).join("")}<button class="hero-next" aria-label="Next slide">›</button><button class="hero-pause" aria-label="Pause slideshow">Pause</button></div>` : "") +
      `</section>` + homeWorks();
  }
  function homeSelected() { return sectionWorks(sections()[0]).slice(0,6); }
  function homeWorks() {
    return `<section class="page home-selected"><h2>Selected Works</h2><div class="home-work-grid">${homeSelected().map((w,i)=>`<button type="button" class="home-work" data-i="${i}"><img src="${esc(img(w.image))}" alt="${esc(L(w,"title"))}" loading="lazy"><span>${esc(L(w,"title"))}${w.year ? ", " + esc(w.year) : ""}</span></button>`).join("")}</div><a class="home-all" href="${href("works","selected")}">View all selected works ↗</a></section>`;
  }
  function bindHomeWorks() { const items=homeSelected().map(w=>({src:w.image,cap:caption(w),w})); document.querySelectorAll(".home-work").forEach(b=>b.onclick=()=>openLB(items,+b.dataset.i)); }
  function startSlides() {
    const root = $(".home"); if (!root) return;
    const sl = [...root.querySelectorAll(".slide")], dots = [...root.querySelectorAll(".dots button:not(.hero-prev):not(.hero-next):not(.hero-pause)")];
    if (sl.length < 2) return;
    let i = 0;
    const go = n => { sl[i].classList.remove("on"); dots[i] && dots[i].classList.remove("on"); i = (n + sl.length) % sl.length; sl[i].classList.add("on"); dots[i] && dots[i].classList.add("on"); };
    const tick = () => { clearInterval(timer); timer = setInterval(() => { if (!document.hidden) go(i + 1); }, +root.dataset.interval); };
    sl.forEach(s => s.addEventListener("click", () => { go(i + 1); sync(); }));
    dots.forEach((d, n) => d.addEventListener("click", e => { e.stopPropagation(); go(n); sync(); }));
    let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pause = $(".hero-pause",root); const sync = () => { clearInterval(timer); if (!paused) tick(); pause.textContent = paused ? "Play" : "Pause"; pause.setAttribute("aria-label",paused ? "Play slideshow" : "Pause slideshow"); };
    $(".hero-prev",root).onclick=()=>{go(i-1);sync()}; $(".hero-next",root).onclick=()=>{go(i+1);sync()}; pause.onclick=()=>{paused=!paused;sync()}; sync();
  }

  function works(r) {
    const secs = sections();
    if (!secs.length) return `<section class="page"><p class="empty">${t("soon")}</p></section>`;
    const cur = secs.find(s => s.slug === r.sub) || secs.find(s => sectionWorks(s).length) || secs[0];
    const list = sectionWorks(cur);
    const nav = secs.map(s => `<a class="${s === cur ? "active" : ""}" href="${href("works", s.slug)}">${esc(L(s, "menu"))}</a>`).join("");
    const groups = [...new Set(list.map(w => w.group || ""))];
    const tabs = groups.filter(Boolean).map(g => `<a class="year-chip" href="#group-${esc(g)}">${esc(g)}</a>`).join("");
    const grid = list.length ? groups.map(g => `<section class="work-group" id="group-${esc(g)}">${g ? `<h3>${esc(g)}</h3>` : ""}<div class="grid">${list.map((w, i) => (w.group || "") !== g ? "" : `<button type="button" class="work" data-i="${i}"><img src="${esc(img(w.thumbnail || w.image))}" alt="${esc(L(w, "title"))}" loading="lazy"><span class="work-title">${esc(L(w, "title"))}</span></button>`).join("")}</div></section>`).join("") : `<p class="empty">${t("soon")}</p>`;
    setTimeout(() => {
      document.querySelectorAll(".year-chip").forEach(el => el.addEventListener("click", e => { e.preventDefault(); document.getElementById(el.getAttribute("href").slice(1))?.scrollIntoView({behavior:"smooth"}); }));
      document.querySelectorAll(".work").forEach(f => f.addEventListener("click", () => {
        const items = list.map(w => ({src:w.image, cap:caption(w), w}));
        openLB(items, +f.dataset.i);
      }));
    });
    return `<section class="page"><div class="works"><aside>${nav}</aside><div>
      <nav class="chips">${nav}</nav><h2>${esc(L(cur, "menu"))}</h2>
      ${tabs ? `<nav class="year-tabs" aria-label="Years">${tabs}</nav>` : ""}${grid}</div></div></section>`;
  }

  function bio() {
    const b = D.bio, s = D.site;
    const cvBtns = [[s.cv_pdf_url_en || "cv-en.pdf", "Download CV — English"], [s.cv_pdf_url_ko || "cv-ko.pdf", "CV 다운로드 - Korean"]].map(([u, l]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener">${l} ↓</a>`).join("");
    const paras = L(b, "statement").split(/\n\s*\n/).filter(Boolean).map((p, i) => {
      if (i) return `<p>${esc(p)}</p>`;
      const m = p.match(/^(.+?[.。!?](?:\s|$))([\s\S]*)$/); // first sentence in bold
      return m ? `<p><strong class="lead">${esc(m[1].trim())}</strong> ${esc(m[2])}</p>` : `<p><strong class="lead">${esc(p)}</strong></p>`;
    }).join("");
    const tp = L(b, "tools_text").split(/\n\s*\n/).filter(Boolean);
    const toolsText = tp.map((p, i) => `<p>${i ? "" : "\u201C"}${esc(p)}${i === tp.length - 1 ? "\u201D" : ""}</p>`).join("");
    const tools = (b.tools_image || toolsText) ? `<div class="tools">
        ${b.tools_image ? `<figure><img src="${esc(img(b.tools_image))}" alt="${esc(L(b, "tools_credit"))}" loading="lazy"></figure>` : ""}
        <div><blockquote>${toolsText}</blockquote>${L(b, "tools_note") ? `<p class="note">${esc(L(b, "tools_note"))}</p>` : ""}${L(b, "tools_credit") ? `<p class="credit">${esc(L(b, "tools_credit"))}</p>` : ""}</div>
      </div>` : "";
    const cv = (b.cv || []).map((sec, si) => `<div class="cv-sec"><h3>${esc(L(sec, "title"))}</h3><div>` +
      (sec.items || []).map((it, ii) => {
        const imgs = (it.images || []).map(x => x.image || x).filter(Boolean);
        const raw = L(it, "text");
        // [words](https://...) inside the text become underlined links; otherwise "link" wraps the whole entry
        let body = esc(raw).replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, a, u) => `<a class="ul" href="${u}" target="_blank" rel="noopener">${a}</a>`);
        if (it.link && !/\]\(https?:/.test(raw)) body = `<a class="ul" href="${esc(it.link)}" target="_blank" rel="noopener">${body}</a>`;
        const exhibition = L(sec,"title") === "Selected Exhibitions";
        if (imgs.length && exhibition) {
          const split = raw.indexOf(",");
          const title = split < 0 ? raw : raw.slice(0,split);
          const rest = split < 0 ? "" : raw.slice(split);
          body = `<button type="button" class="more exhibition-link" data-s="${si}" data-i="${ii}" aria-label="Installation view: ${esc(title)}">${esc(title)} <span aria-hidden="true">↗</span></button>${esc(rest)}`;
        }
        return `<div class="cv-row"><span class="y">${esc(it.year)}</span><span class="x">${body}` +
          (imgs.length && !exhibition ? `<button class="more" data-s="${si}" data-i="${ii}">${t("view")} ↗</button>` : "") +
          `</span></div>`;
      }).join("") + `</div></div>`).join("");
    setTimeout(() => document.querySelectorAll("button.more").forEach(btn => btn.addEventListener("click", () => {
      const it = b.cv[btn.dataset.s].items[btn.dataset.i];
      openLB((it.images || []).map(x => ({ src: x.image || x, cap: esc(x.caption || L(it, "text")) })), 0);
    })));
    return `<section class="page">
      <div class="bio-top ${b.portrait ? "" : "no-portrait"}">
        ${b.portrait ? `<div class="portrait"><img src="${esc(img(b.portrait))}" alt="${esc(L(D.site, "name"))}"></div>` : ""}
        <div><p class="bio-line">${esc(L(b, "bio"))}</p><div class="statement">${paras}</div>
        <div class="bio-downloads"><div class="btns">${cvBtns}</div></div></div>
      </div>${cv}${tools}<section class="biography"><h2>Biography</h2><p>${esc(b.biography_en)}</p></section></section>`;
  }

  function studio() { const photos = D.site.studio_images || []; return `<section class="page"><h1>Studio Notes</h1><p class="studio-soon">Coming soon.</p><div class="studio-grid">${photos.map((p,i)=>`<figure><img src="${esc(img(p))}" alt="Studio and work in progress ${i+1}" loading="lazy"></figure>`).join("")}</div></section>`; }
  function exhibitions() {
    const entries = D.bio.cv.find(s=>s.title_en === "Selected Exhibitions")?.items || [];
    const featured = entries.filter(e=>e.images?.length);
    setTimeout(()=>document.querySelectorAll(".exhibition-card").forEach(btn=>btn.onclick=()=>{const e=featured[+btn.dataset.i];openLB(e.images.map(x=>({src:x.image,cap:esc(e.text_en)})),0)}));
    return `<section class="page"><h1>Exhibitions</h1><div class="exhibition-grid">${featured.map((e,i)=>`<button class="exhibition-card" data-i="${i}"><img loading="lazy" src="${esc(img(e.images[0].image))}" alt="Installation view: ${esc(e.text_en)}"><span>${esc(e.text_en.split(",")[0])}</span><small>${esc(e.year)} · ${esc(e.text_en.split(",").slice(1).join(",").trim())}</small></button>`).join("")}</div><section class="exhibition-list"><h2>Exhibition history</h2>${entries.map(e=>`<div class="cv-row"><span class="y">${esc(e.year)}</span><span>${esc(e.text_en)}</span></div>`).join("")}</section></section>`;
  }
  function contact() {
    const s = D.site, ig = (s.instagram || "").replace(/^@/, "");
    return `<section class="page"><div class="contact">
      <div class="links">
        <small>${t("email")}</small><a href="mailto:${esc(s.email)}">${esc(s.email)}</a>
        ${ig ? `<small>${t("instagram")}</small><a href="https://www.instagram.com/${esc(ig)}/" target="_blank" rel="noopener">@${esc(ig)}</a>` : ""}
      </div>
      <form id="cform">
        <h1>${t("formTitle")}</h1>
        <label for="f-name">${t("name")}</label><input id="f-name" name="name" required autocomplete="name">
        <label for="f-email">${t("yourEmail")}</label><input id="f-email" name="email" type="email" required autocomplete="email">
        <label for="f-msg">${t("message")}</label><textarea id="f-msg" name="message" required></textarea>
        <input type="checkbox" name="botcheck" style="display:none" tabindex="-1" autocomplete="off">
        <button class="btn" type="submit">${D.site.contact_form_key ? t("send") : "Open email app"} →</button><p class="form-msg" role="status"></p>
      </form></div></section>`;
  }
  function bindForm() {
    const f = $("#cform"); if (!f) return;
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const msg = $(".form-msg", f), fd = new FormData(f), btn = $("button[type=submit]", f);
      if (btn.disabled) return;
      if (!f.checkValidity()) { f.reportValidity(); return; }
      const key = D.site.contact_form_key;
      if (!key) { // no form service yet: fall back to the visitor's mail app
        msg.textContent = "If your email app does not open, please email " + D.site.email + " directly. Your message has not been sent.";
        location.href = `mailto:${D.site.email}?subject=${encodeURIComponent("Website enquiry — " + fd.get("name"))}&body=${encodeURIComponent(fd.get("message") + "\n\n" + fd.get("name") + " <" + fd.get("email") + ">")}`;
        return;
      }
      btn.disabled = true; btn.textContent = t("sending");
      msg.textContent = t("sending");
      fd.append("access_key", key); fd.append("replyto", fd.get("email")); fd.append("from_name", "Dina Jin Bae website"); fd.append("subject", "Website enquiry — " + fd.get("name"));
      try {
        const response = await fetch("https://api.web3forms.com/submit", { method: "POST", headers: { Accept: "application/json" }, body: fd });
        const r = await response.json();
        if (response.ok && r.success === true) { f.reset(); msg.textContent = t("sent"); } else msg.textContent = t("failed");
      } catch (err) { msg.textContent = t("failed"); } finally { btn.disabled = false; btn.textContent = t("send") + " →"; }
    });
  }

  /* ---------- lightbox ---------- */
  let LB = { items: [], i: 0 };
  const lb = $("#lightbox");
  function showLB() {
    const it = LB.items[LB.i]; $(".lb-image", lb).src = img(it.src); $(".lb-image", lb).alt = it.w ? L(it.w, "title") : "Installation view";
    $("figcaption", lb).innerHTML = it.cap || "";
    const details = it.w ? [it.w.image, ...(it.w.more_images || []).map(x => x.image || x)].filter(Boolean) : [];
    $(".lb-thumbs", lb).innerHTML = details.length > 1 ? details.map((src,i) => `<button type="button" class="thumb${i === 0 ? " active" : ""}" aria-label="${i ? "Detail " + i : "Main image"}"><img src="${esc(img(src))}" alt=""></button>`).join("") : "";
    $(".lb-thumbs", lb).querySelectorAll("button").forEach((btn,i) => btn.onclick = () => { $(".lb-image",lb).src = img(details[i]); $(".lb-thumbs",lb).querySelectorAll("button").forEach(b => b.classList.remove("active")); btn.classList.add("active"); });
    const multi = LB.items.length > 1; $(".lb-prev", lb).style.visibility = $(".lb-next", lb).style.visibility = multi ? "" : "hidden";
  }
  function openLB(items, i) { if (!items.length) return; LB = { items, i: Math.max(0, i) }; showLB(); lb.hidden = false; document.body.style.overflow = "hidden"; }
  function closeLB() { lb.hidden = true; document.body.style.overflow = ""; }
  const step = d => { LB.i = (LB.i + d + LB.items.length) % LB.items.length; showLB(); };
  $(".lb-close", lb).onclick = closeLB; $(".lb-prev", lb).onclick = () => step(-1); $(".lb-next", lb).onclick = () => step(1);
  lb.addEventListener("click", e => { if (e.target === lb) closeLB(); });

  document.addEventListener("keydown", e => { if (lb.hidden) return; if (e.key === "Escape") closeLB(); if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); });
  let sx = null; lb.addEventListener("touchstart", e => sx = e.touches[0].clientX, { passive: true });
  lb.addEventListener("touchend", e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); sx = null; });

  /* ---------- start ---------- */
  load().then(d => { D = d; window.addEventListener("hashchange", route); route(); })
    .catch(() => { $("#main").innerHTML = '<section class="page"><p class="empty">Could not load content.</p></section>'; });
})();
