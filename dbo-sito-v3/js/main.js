(function () {
  "use strict";

  var WHATSAPP_NUMBER = "393371650473";
  var OWNER_EMAIL = "donatibusoperator@gmail.com";
  var TURNSTILE_SITEKEY = "0x4AAAAAAFzjLW7etnrTwJm2"; // public site key; the secret is TURNSTILE_SECRET_KEY on Pages
  var CONSENT_KEY = "donati_cookie_consent";

  function $(sel, root) { return (root || document).querySelector(sel); }

  /* gtag is defined inline in <head> on every page that loads this script.
     Events only reach Google tags that Consent Mode allows. */
  function track(name, params) { gtag("event", name, params); }

  $("#year").textContent = new Date().getFullYear();

  /* ---------- Cookie consent (Google Consent Mode v2) ---------- */
  var banner = $("#cookie-banner");
  var bannerOpener = null; // control that reopened the banner, gets focus back on close
  // The banner is fixed on screen but sits at the end of the DOM: move it right after the skip link
  // so keyboard and screen-reader users meet it first instead of after the whole page.
  var skip = $(".skip-link");
  if (skip) skip.after(banner);
  banner.tabIndex = -1;
  var mapEmbed = $("#map-embed"); // contact section only

  function loadMap(focusIt) {
    if (!mapEmbed || mapEmbed.querySelector("iframe")) return;
    var iframe = document.createElement("iframe");
    iframe.loading = "lazy";
    iframe.title = "Donati Bus Operator location in Pisa";
    iframe.src = mapEmbed.getAttribute("data-map-src");
    mapEmbed.innerHTML = "";
    mapEmbed.appendChild(iframe);
    if (focusIt === true) iframe.focus(); // the "Load map" button is gone, keep keyboard focus here
  }

  /* Consent is stored per category with a timestamp and asked again after 6 months (Garante cookie guidelines, 2021) */
  var CONSENT_MAX_AGE = 182 * 24 * 3600 * 1000;
  var choices = $("#cookie-choices");
  var boxes = { analytics: $("#consent-analytics"), ads: $("#consent-ads"), maps: $("#consent-maps") };
  var customizeBtn = $("#cookie-customize"), saveBtn = $("#cookie-save");

  function applyConsent(c) {
    var ads = c.ads ? "granted" : "denied";
    gtag("consent", "update", {
      analytics_storage: c.analytics ? "granted" : "denied",
      ad_storage: ads, ad_user_data: ads, ad_personalization: ads
    });
    if (c.maps) loadMap();
    // withdrawn consent: also remove the cookies Google set while it was granted
    document.cookie.split(";").forEach(function (part) {
      var name = part.split("=")[0].trim();
      var drop = (!c.analytics && /^_ga(_|$)/.test(name)) || (!c.ads && /^_gcl_/.test(name));
      if (!drop) return;
      // Google picks the widest domain it can set (e.g. donatibusoperator.com from www): try every level
      var parts = location.hostname.split(".");
      for (var i = 0; i < parts.length - 1; i++) {
        document.cookie = name + "=; Max-Age=0; path=/; domain=" + parts.slice(i).join(".");
      }
      document.cookie = name + "=; Max-Age=0; path=/";
    });
  }

  function showChoices(open) {
    choices.hidden = !open;
    saveBtn.hidden = !open;
    customizeBtn.hidden = open;
    customizeBtn.setAttribute("aria-expanded", String(open));
  }

  function choose(c) {
    c.t = Date.now();
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify(c)); } catch (e) { /* storage blocked: the choice lasts for this page view */ }
    applyConsent(c);
    banner.hidden = true;
    showChoices(false);
    if (bannerOpener) bannerOpener.focus();
    bannerOpener = null;
  }

  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(CONSENT_KEY)); } catch (e) { /* storage blocked or old plain-text value: ask again */ }
  if (saved && typeof saved === "object" && Date.now() - saved.t < CONSENT_MAX_AGE) applyConsent(saved);
  else { saved = null; banner.hidden = false; }

  $("#cookie-accept").addEventListener("click", function () { choose({ analytics: true, ads: true, maps: true }); });
  $("#cookie-reject").addEventListener("click", function () { choose({ analytics: false, ads: false, maps: false }); });
  customizeBtn.addEventListener("click", function () { showChoices(true); boxes.analytics.focus(); });
  saveBtn.addEventListener("click", function () {
    choose({ analytics: boxes.analytics.checked, ads: boxes.ads.checked, maps: boxes.maps.checked });
  });
  $("#cookie-settings-btn").addEventListener("click", function () {
    bannerOpener = this;
    var current = saved || {};
    try { current = JSON.parse(localStorage.getItem(CONSENT_KEY)) || current; } catch (e) { /* keep last known */ }
    Object.keys(boxes).forEach(function (k) { boxes[k].checked = !!current[k]; });
    banner.hidden = false;
    banner.focus();
  });
  var mapBtn = $("#map-consent-btn");
  if (mapBtn) mapBtn.addEventListener("click", function () { loadMap(true); });

  /* ---------- Mobile nav ---------- */
  var navToggle = $("#nav-toggle");
  var mainNav = $("#main-nav");
  var behindNav = document.querySelectorAll("main, footer, .whatsapp-float, .action-bar");
  // Full-screen drawer (<=980px or zoomed): focus goes into it, the page behind is inert,
  // and closing it returns focus to the toggle so it is never lost on a hidden link.
  function setNav(open, focusToggle) {
    var wasOpen = mainNav.classList.contains("open");
    mainNav.classList.toggle("open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    behindNav.forEach(function (el) { el.inert = open; });
    if (open && !wasOpen) mainNav.querySelector("a, button").focus();
    if (!open && wasOpen && focusToggle) navToggle.focus();
  }
  navToggle.addEventListener("click", function () { var open = !mainNav.classList.contains("open"); setNav(open, !open); });
  // widening past the drawer breakpoint (rotation, zoom out) must not leave the page inert
  window.matchMedia("(max-width: 980px)").addEventListener("change", function (e) { if (!e.matches) setNav(false); });
  mainNav.addEventListener("click", function (e) { if (e.target.closest("a")) setNav(false); });

  /* ---------- Services menu (click or keyboard everywhere, hover on desktop) ---------- */
  var dropBtn = $(".nav-drop-btn");
  var drop = dropBtn && dropBtn.parentNode;
  var hoverMenu = window.matchMedia("(hover: hover) and (min-width: 981px)");
  var dropTimer, openedByHover = false;
  function setDrop(open) {
    clearTimeout(dropTimer);
    if (!open) openedByHover = false;
    if (dropBtn) dropBtn.setAttribute("aria-expanded", String(open));
  }
  if (dropBtn) {
    /* a click right after hover-opening keeps the menu open instead of toggling it shut */
    dropBtn.addEventListener("click", function () {
      if (openedByHover) { openedByHover = false; return; }
      setDrop(dropBtn.getAttribute("aria-expanded") !== "true");
    });
    drop.addEventListener("mouseenter", function () {
      if (!hoverMenu.matches || dropBtn.getAttribute("aria-expanded") === "true") return clearTimeout(dropTimer);
      setDrop(true);
      openedByHover = true;
    });
    drop.addEventListener("mouseleave", function () {
      if (hoverMenu.matches) dropTimer = setTimeout(function () { setDrop(false); }, 180);
    });
    document.addEventListener("click", function (e) { if (!drop.contains(e.target)) setDrop(false); });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (dropBtn && dropBtn.getAttribute("aria-expanded") === "true") { setDrop(false); dropBtn.focus(); }
    else setNav(false, true);
  });

  /* ---------- Live Google rating and reviews (/api/reviews, Google Places) ---------- */
  var ratingSlots = document.querySelectorAll("[data-g-rating]");
  var reviewWall = $("#g-reviews");
  if (ratingSlots.length || reviewWall) {
    fetch("/api/reviews").then(function (res) {
      if (!res.ok) throw new Error("reviews API " + res.status);
      return res.json();
    }).then(function (g) {
      if (!g.rating || !g.user_rating_count) return; // listing without reviews: keep the static "read on Google" link
      var rating = g.rating.toFixed(1);
      var countText = "Google rating, " + g.user_rating_count + " reviews";
      ratingSlots.forEach(function (li) {
        $(".trust-num-value", li).textContent = rating;
        $(".trust-label", li).textContent = countText;
        li.hidden = false;
      });
      var box = $("#g-rating");
      if (!box) return;
      $(".rating-num", box).textContent = rating;
      var stars = $(".stars", box);
      stars.style.setProperty("--rating", g.rating);
      stars.setAttribute("aria-label", "Rated " + rating + " out of 5 on Google");
      $(".rating-caption", box).textContent = countText;
      box.hidden = false;
      if (g.google_maps_uri) $("#g-read").href = g.google_maps_uri;
      if (g.place_id) $("#g-write").href = "https://search.google.com/local/writereview?placeid=" + encodeURIComponent(g.place_id);
      var picked = (g.reviews || []).filter(function (r) { return r.text; }).slice(0, 3);
      if (!picked.length) return;
      picked.forEach(function (r, i) {
        var text = r.text.length > 320 ? r.text.slice(0, 317).replace(/\s+\S*$/, "") + "…" : r.text;
        var q = document.createElement("blockquote");
        q.className = i === 0 ? "review review-featured" : "review";
        var p = document.createElement("p");
        p.textContent = "“" + text + "”";
        var attrib = document.createElement("div");
        attrib.className = "review-attrib";
        var avatar = document.createElement("span");
        avatar.className = "review-avatar";
        avatar.setAttribute("aria-hidden", "true");
        avatar.textContent = (r.author_name || "G").charAt(0).toUpperCase();
        var who = document.createElement("div");
        var name = document.createElement("div");
        name.className = "review-name";
        name.textContent = r.author_name || "Google user";
        var role = document.createElement("div");
        role.className = "review-role";
        role.textContent = "★".repeat(r.rating || 5) + " on Google" + (r.relative_time ? ", " + r.relative_time : "");
        who.appendChild(name);
        who.appendChild(role);
        attrib.appendChild(avatar);
        attrib.appendChild(who);
        q.appendChild(p);
        q.appendChild(attrib);
        reviewWall.appendChild(q);
      });
      reviewWall.hidden = false;
      $("#g-empty").hidden = true;
    }).catch(function () { /* API down: the static links to Google Maps stay visible */ });
  }

  /* ---------- Fleet photo carousels ---------- */
  document.querySelectorAll(".fleet-slider").forEach(function (slider) {
    var track = $(".fleet-track", slider);
    var dots = slider.querySelectorAll(".fleet-dots button");
    var prev = $(".fleet-prev", slider), next = $(".fleet-next", slider);
    function index() { return Math.round(track.scrollLeft / track.clientWidth); }
    var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Arrows wrap around instead of disabling themselves, so keyboard focus never drops
    // Smooth only for one-slide steps: Chrome drops smooth jumps of 2+ slides under mandatory scroll-snap
    function go(i) {
      i = (i + dots.length) % dots.length;
      var smooth = !calm.matches && Math.abs(i - index()) === 1;
      track.scrollTo({ left: i * track.clientWidth, behavior: smooth ? "smooth" : "auto" });
    }
    function sync() {
      var i = index();
      dots.forEach(function (d, k) { if (k === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current"); });
    }
    prev.addEventListener("click", function () { go(index() - 1); });
    next.addEventListener("click", function () { go(index() + 1); });
    dots.forEach(function (d, k) { d.addEventListener("click", function () { go(k); }); });
    track.addEventListener("scroll", function () { window.requestAnimationFrame(sync); }, { passive: true });
    sync();
  });

  /* ---------- Vehicle finder (home): the group size picks the smallest vehicle that fits ---------- */
  var range = $("#finder-range");
  if (range) {
    var vehicles = Array.prototype.slice.call(document.querySelectorAll(".veh"));
    var picks = document.querySelectorAll(".pick");
    vehicles.forEach(function (v) {
      var plan = $(".veh-plan", v);
      if (!plan) return; // the "more than 57" panel has no plan
      var rows = v.dataset.plan.split(",");
      if (rows.length > 8) plan.classList.add("is-long");
      plan.innerHTML = '<div class="seats">' + rows.map(function (n) {
        return '<span class="c' + n + '">' + "<i></i>".repeat(+n) + "</span>";
      }).join("") + '</div><p class="seats-free"></p>';
    });
    var showVehicle = function (n, index) {
      if (index === undefined) index = vehicles.findIndex(function (v) { return +v.dataset.cap >= n; });
      var v = vehicles[index], cap = +v.dataset.cap, big = n > 57;
      vehicles.forEach(function (x) { x.classList.toggle("is-on", x === v); });
      picks.forEach(function (p) { p.setAttribute("aria-pressed", String(+p.dataset.panel === index)); });
      $("#finder-n").textContent = big ? "57+" : n;
      range.value = n;
      range.style.setProperty("--p", (n - 1) / (range.max - 1) * 100 + "%");
      range.setAttribute("aria-valuetext", (big ? "More than 57" : n) + " passengers, " + $("h3", v).textContent);
      v.querySelectorAll(".seats i").forEach(function (seat, i) { seat.classList.toggle("on", i < n); });
      var free = cap - n, note = $(".seats-free", v);
      if (note) note.textContent = (free ? free + (free === 1 ? " seat" : " seats") + " to spare" : "Every seat taken") + ". Indicative layout.";
    };
    range.addEventListener("input", function () { showVehicle(+range.value); });
    picks.forEach(function (p) {
      p.addEventListener("click", function () { var i = +p.dataset.panel; showVehicle(+vehicles[i].dataset.cap, i); });
    });
    showVehicle(+range.value);
    // carry the group size into the quote form
    $("#veh-list").addEventListener("click", function (e) {
      if (e.target.closest("[data-interest]")) $("#passengers").value = +range.value > 57 ? "" : range.value;
    });
  }

  /* ---------- Quote forms (home page only) ---------- */
  var quick = $("#quick-quote");
  var form = $("#quote-form");

  var today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  document.querySelectorAll('input[type="date"]').forEach(function (input) { input.min = today; });
  document.addEventListener("input", function (e) { e.target.removeAttribute("aria-invalid"); });

  function collect(f) {
    var data = {};
    new FormData(f).forEach(function (value, key) { data[key] = String(value).trim(); });
    return data;
  }

  function buildMessage(d) {
    var lines = ["New quote request from the website:"];
    if (d.interest) lines.push("Interested in: " + d.interest);
    lines.push("Pickup: " + d.pickup, "Drop-off: " + d.dropoff, "Date: " + d.date + (d.time ? " at " + d.time : ""), "Passengers: " + d.passengers);
    if (d.vehicle) lines.push("Vehicle: " + d.vehicle);
    if (d.tripType) lines.push("Trip type: " + d.tripType);
    if (d.name) lines.push("Name: " + d.name);
    if (d.phone) lines.push("Phone: " + d.phone);
    if (d.email) lines.push("Email: " + d.email);
    if (d.notes) lines.push("Notes: " + d.notes);
    return lines.join("\n");
  }

  /* Marks invalid fields, lists them in the form's error line and focuses the first one */
  function validate(f) {
    var invalid = [];
    Array.prototype.forEach.call(f.elements, function (el) {
      if (el.checkValidity()) {
        el.removeAttribute("aria-invalid");
      } else {
        el.setAttribute("aria-invalid", "true");
        invalid.push(el);
      }
    });
    $(".form-error", f).textContent = invalid.length
      ? "Please check: " + invalid.map(function (el) { return el.labels[0].textContent.replace(/[\s*]+$/, ""); }).join(", ") + "."
      : "";
    if (invalid.length) {
      var details = invalid[0].closest("details");
      if (details) details.open = true;
      invalid[0].focus();
    }
    return !invalid.length;
  }

  function sendWhatsApp(f, method) {
    if (!validate(f)) return;
    var d = collect(f), msg = buildMessage(d);
    window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
    // Count one lead per distinct request: re-clicking the same request must not inflate Ads conversions
    if (f.dataset.lastLead !== msg) {
      f.dataset.lastLead = msg;
      track("generate_lead", { method: method, service: d.interest || "general" });
    }
    var status = $(".form-status", f);
    if (status) status.textContent = "Opening WhatsApp with your request. Press send there and we will reply as soon as we can.";
  }

  if (quick) {
    quick.addEventListener("submit", function (e) {
      e.preventDefault();
      sendWhatsApp(quick, "whatsapp_quick");
    });
  }

  if (form) {
    var formLoadedAt = Date.now();
    var interestField = $("#interest");
    var interestBadge = $("#form-interest");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      sendWhatsApp(form, "whatsapp_form");
    });

    /* Email path: sends the request to /api/quotes (Cloudflare Function, emails the owner and the customer).
       If the API is unreachable, falls back to opening the visitor's mail app so the lead is never lost. */
    /* Cloudflare Turnstile anti-bot check, loaded only when someone uses the email path.
       cb(token) on success, cb(null) if the check cannot run (blocked script, network). */
    var tsWidget = null, tsToken = "", tsPending = null, tsFailed = false;
    function withTurnstile(cb) {
      if (tsToken) return cb(tsToken);
      if (tsFailed) return cb(null); // script blocked: go straight to the mail app
      tsPending = cb;
      if (tsWidget === false) return; // script still loading, onTurnstileLoad will render
      if (tsWidget) return window.turnstile.reset(tsWidget); // re-run after a timeout, error or used token
      tsWidget = false;
      var box = document.createElement("div");
      box.id = "turnstile-box";
      box.className = "turnstile-box";
      form.insertBefore(box, $(".form-status", form));
      var settle = function (t) { var p = tsPending; tsPending = null; if (p) p(t); };
      window.onTurnstileLoad = function () {
        tsWidget = window.turnstile.render(box, {
          sitekey: TURNSTILE_SITEKEY, appearance: "interaction-only", action: "quote",
          callback: function (t) { tsToken = t; settle(t); },
          "expired-callback": function () { tsToken = ""; },
          "before-interactive-callback": function () {
            $(".form-status", form).textContent = "Please tick the box above to confirm you are not a robot.";
          },
          // challenge left unsolved: fall back to the mail app instead of leaving the button disabled
          "timeout-callback": function () { settle(null); },
          "error-callback": function () { settle(null); return true; }
        });
      };
      var s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad";
      s.async = true;
      s.onerror = function () { tsFailed = true; settle(null); };
      document.head.appendChild(s);
    }
    function resetTurnstile() {
      tsToken = "";
      if (tsWidget && window.turnstile) window.turnstile.reset(tsWidget);
    }

    function mailtoFallback(d, status) {
      status.textContent = "Opening your email app with the request. If nothing opens, write to " + OWNER_EMAIL + " or call +39 050 46209.";
      track("generate_lead", { method: "email_mailto", service: d.interest || "general" });
      window.location.href = "mailto:" + OWNER_EMAIL + "?subject=" + encodeURIComponent("Quote request: " + d.pickup + " to " + d.dropoff) + "&body=" + encodeURIComponent(buildMessage(d));
    }

    $("#email-alt").addEventListener("click", function () {
      var btn = this;
      var status = $(".form-status", form);
      form.elements.email.required = true; // we can only reply by email if we have the address
      var ok = validate(form);
      form.elements.email.required = false;
      if (!ok) return;
      var d = collect(form);
      // same request already delivered: no second owner email and no second Ads conversion
      if (form.dataset.sentEmail === buildMessage(d)) {
        status.textContent = "We already have this request and will email you a quote within 48 hours.";
        return;
      }
      btn.disabled = true;
      status.textContent = "Checking you are not a robot…";
      withTurnstile(function (token) {
        if (!token) { mailtoFallback(d, status); btn.disabled = false; return; }
        sendQuote(d, token, btn, status);
      });
    });

    function sendQuote(d, token, btn, status) {
      var notes = [d.interest && "Interested in: " + d.interest, d.vehicle && "Vehicle: " + d.vehicle, d.notes].filter(Boolean).join("\n");
      status.textContent = "Sending your request…";
      fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickup: d.pickup, dropoff: d.dropoff, date: d.date, time: d.time, passengers: Number(d.passengers),
          trip_type: (d.tripType || "One-way").toLowerCase(), name: d.name, email: d.email, phone: d.phone, notes: notes,
          hp_field: d.hp_field || "", elapsed_ms: Date.now() - formLoadedAt, turnstile_token: token
        })
      }).then(function (res) {
        if (res.ok) {
          form.dataset.sentEmail = buildMessage(d);
          track("generate_lead", { method: "email_form", service: d.interest || "general" });
          status.textContent = "Thank you! We have your request and will email you a quote within 48 hours.";
          return;
        }
        if (res.status >= 500) throw new Error("quote API " + res.status);
        // 4xx: the server explains what to fix (or to call us); show it instead of losing the lead silently
        return res.json().catch(function () { return {}; }).then(function (body) {
          status.textContent = res.status === 422
            ? "Please check the details (a working email address is needed for an email reply)."
            : (body.detail || "We couldn't send your request. Please call +39 050 46209 or WhatsApp +39 337 1650473.");
        });
      }).catch(function () {
        mailtoFallback(d, status);
      }).then(function () { btn.disabled = false; resetTurnstile(); }); // tokens are single-use
    }

    function setInterest(value) {
      interestField.value = value;
      interestBadge.hidden = !value;
      $(".form-interest-text", interestBadge).textContent = value ? "Asking about: " + value : "";
    }
    $("#interest-clear").addEventListener("click", function () { setInterest(""); });

    /* Service tiles, fleet cards and route chips pre-fill the full form before jumping to it */
    document.addEventListener("click", function (e) {
      var el = e.target.closest("[data-interest], [data-pickup]");
      if (!el) return;
      if (el.dataset.interest) setInterest(el.dataset.interest);
      if (el.dataset.pickup) {
        form.elements.pickup.value = el.dataset.pickup;
        form.elements.dropoff.value = el.dataset.dropoff;
      }
    });

    /* "Use the full form" in the hero carries over what was already typed */
    $("#qq-full").addEventListener("click", function () {
      Array.prototype.forEach.call(quick.elements, function (el) {
        if (el.name && el.value && form.elements[el.name]) form.elements[el.name].value = el.value;
      });
    });
  }

  /* ---------- Click-to-call / WhatsApp / email tracking ---------- */
  document.addEventListener("click", function (e) {
    var link = e.target.closest("a[href]");
    if (!link) return;
    var href = link.getAttribute("href");
    // Same names as the live site: GA4 key events and Ads conversions are built on them
    if (href.indexOf("tel:") === 0) track("contact_phone", { link_url: href });
    else if (href.indexOf("https://wa.me/") === 0) track("contact_whatsapp", { link_url: href });
    else if (href.indexOf("mailto:") === 0) track("click_email", { link_url: href });
  });
})();
