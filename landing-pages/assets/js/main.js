/* MAC Solar landing pages — shared script (no libraries).
   1. Contact settings in ONE place (phone, WhatsApp)  -> PLACEHOLDERS
   2. Hidden form fields: utm_*, gclid, lead_ref
   3. Google Ads conversion hooks: form submit, WhatsApp click, call click -> PLACEHOLDERS
   4. Scroll-reveal animation
   5. Background loop clips */

(function () {
  "use strict";

  /* ================================================================
     1. CONTACT SETTINGS  — PLACEHOLDER
     Replace with the dedicated sales number from HR (launch plan E16)
     and the WhatsApp Business number (E17). Digits only, with 91.
     ================================================================ */
  var CONFIG = {
    phoneDisplay: "+91 XXXXX XXXXX",   // PLACEHOLDER: shown on the page
    phoneDial:    "+91XXXXXXXXXX",     // PLACEHOLDER: used in tel: links
    whatsapp:     "91XXXXXXXXXX",      // PLACEHOLDER: used in wa.me links
    isPlaceholder: true                // set to false once the real numbers are in
  };

  var page = document.documentElement.getAttribute("data-page") || "kw"; // "kw" | "mw"
  var waText = {
    kw: "Hello MAC Solar, I'd like a quote for ACDB / DCDB.",
    mw: "Hello MAC Solar, I'd like a quote for SCB / SMB."
  };

  document.documentElement.classList.add("js");

  // Fill every call / WhatsApp link from CONFIG
  document.querySelectorAll("[data-call]").forEach(function (a) {
    a.setAttribute("href", "tel:" + CONFIG.phoneDial);
  });
  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.setAttribute("href", "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(waText[page] || waText.kw));
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener");
  });
  document.querySelectorAll("[data-phone-text]").forEach(function (el) {
    el.textContent = CONFIG.phoneDisplay;
    if (CONFIG.isPlaceholder) el.classList.add("todo");
  });

  /* ================================================================
     2. HIDDEN FIELDS: UTM + gclid (kept for the visit in sessionStorage)
     ================================================================ */
  var KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid"];
  var params = new URLSearchParams(location.search);
  KEYS.forEach(function (k) {
    var v = params.get(k);
    try {
      if (v) sessionStorage.setItem("mac_" + k, v);
      else v = sessionStorage.getItem("mac_" + k);
    } catch (e) {}
    var input = document.querySelector('input[name="' + k + '"]');
    if (input && v) input.value = v;
  });

  // Lead reference. Format is a proposal until agreed with both KAMs (launch plan A10):
  // MS-<KW|MW>-<YYMMDD>-<4 random characters>, e.g. MS-KW-261213-7Q4F
  function makeLeadRef() {
    var d = new Date();
    var ymd = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", r = "";
    for (var i = 0; i < 4; i++) r += chars[Math.floor(Math.random() * chars.length)];
    return "MS-" + page.toUpperCase() + "-" + ymd + "-" + r;
  }

  /* ================================================================
     3. GOOGLE ADS CONVERSIONS — PLACEHOLDER
     When the Google Ads account is ready (E18/E15):
       a) paste the Google tag (gtag.js) in each page <head> where marked
       b) put each conversion's "AW-XXXXXXXXX/label" below
     Until then this only logs to the browser console.
     ================================================================ */
  var CONVERSIONS = {
    form_submit:    "AW-XXXXXXXXX/FORM_LABEL",      // PLACEHOLDER
    whatsapp_click: "AW-XXXXXXXXX/WHATSAPP_LABEL",  // PLACEHOLDER
    call_click:     "AW-XXXXXXXXX/CALL_LABEL"       // PLACEHOLDER
  };
  function trackConversion(type, callback) {
    var done = false;
    function finish() { if (!done) { done = true; if (callback) callback(); } }
    if (typeof window.gtag === "function" && CONVERSIONS[type].indexOf("XXXX") === -1) {
      window.gtag("event", "conversion", { send_to: CONVERSIONS[type], event_callback: finish });
      setTimeout(finish, 1000); // never block the visitor
    } else {
      console.info("[tracking placeholder] conversion:", type, "page:", page);
      finish();
    }
  }
  window.macTrack = trackConversion;

  document.querySelectorAll("[data-wa]").forEach(function (a) {
    a.addEventListener("click", function () { trackConversion("whatsapp_click"); });
  });
  document.querySelectorAll("[data-call]").forEach(function (a) {
    a.addEventListener("click", function () { trackConversion("call_click"); });
  });

  /* Form: set lead_ref, track, then send.
     While the form action is still the PLACEHOLDER, the submit goes straight
     to the thank-you page so the flow can be tested end to end. */
  var form = document.getElementById("quote-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      if (!form.checkValidity()) return; // let the browser show what is missing
      e.preventDefault();
      var ref = makeLeadRef();
      form.querySelector('input[name="lead_ref"]').value = ref;
      form.querySelector('input[name="page_url"]').value = location.href.split("#")[0];
      var btn = form.querySelector('button[type="submit"]');
      if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
      var thanks = form.getAttribute("data-thanks") + "?ref=" + encodeURIComponent(ref) + "&p=" + page;

      trackConversion("form_submit", function () {
        var action = form.getAttribute("action") || "";
        if (action.indexOf("PLACEHOLDER") !== -1) {
          console.warn("[form placeholder] Form action not set yet. Data that would be sent:",
            Object.fromEntries(new FormData(form)));
          location.href = thanks;
          return;
        }
        // Live: POST as JSON to the Power Automate HTTP trigger, then go to thank-you.
        fetch(action, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(Object.fromEntries(new FormData(form)))
        }).then(function () { location.href = thanks; })
          .catch(function () {
            if (btn) { btn.disabled = false; btn.textContent = "Send my quote request"; }
            alert("Sorry, the form could not be sent. Please WhatsApp or call us, or email sales@macindia.in.");
          });
      });
    });
  }

  // Thank-you page: show the reference
  var refOut = document.querySelector("[data-ref-out]");
  if (refOut) {
    var ref = params.get("ref");
    if (ref && /^MS-(KW|MW)-\d{6}-[A-Z0-9]{4}$/.test(ref)) refOut.textContent = ref;
    else refOut.parentElement.hidden = true;
    if (params.get("p") === "mw") {
      document.querySelectorAll("[data-back]").forEach(function (b) { b.setAttribute("href", "mw/index.html"); });
    }
  }

  /* ================================================================
     4. SCROLL REVEAL
     ================================================================ */
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("is-in"); });
  }
})();

/* 5. Background loop clips (AI mood clips, no product shown).
   The still <img> stays as the fallback. A clip loads only when it is near the screen,
   never for "reduce motion" or data-saver visitors, and pauses when scrolled away. */
(function () {
  var vids = Array.prototype.slice.call(document.querySelectorAll("video.loopclip"));
  if (!vids.length) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var save = navigator.connection && navigator.connection.saveData;
  if (reduce || save || !("IntersectionObserver" in window)) { vids.forEach(function (v) { v.remove(); }); return; }
  function load(v) {
    if (v.dataset.loaded) return;
    v.dataset.loaded = "1";
    var big = window.innerWidth * (window.devicePixelRatio || 1) > 1100;
    v.src = big ? v.dataset.srcLg : v.dataset.srcSm;
    v.addEventListener("playing", function () { v.classList.add("is-playing"); }, { once: true });
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var v = en.target;
      if (en.isIntersecting) { load(v); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      else if (v.dataset.loaded) { v.pause(); }
    });
  }, { rootMargin: "200px 0px" });
  vids.forEach(function (v) { v.muted = true; io.observe(v); });
})();
