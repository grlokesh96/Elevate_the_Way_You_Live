/**
 * Elevora browser bundle — hand-written, dependency-free.
 *
 * Responsibilities (all progressive enhancements over server-rendered HTML):
 *   · mobile navigation dialog, header scroll state, announcements
 *   · gallery paging with keyboard support
 *   · guest collections in the same localStorage keys as the Next.js reference
 *     (`elevora-local-collection` zustand envelope, `elevora-recently-viewed`,
 *     `elevora-virtual-tour-preferences`, `elevora-demo-claim:<category>`)
 *   · one-time guest → account transfer on first authenticated page load
 *   · explorer/tour controls that keep the URL as the single source of truth
 *   · optional 3D scenes, loaded on demand, disposed on navigation
 *
 * No framework runtime, no bundler, no network calls at import time.
 */
(function () {
  "use strict";

  var COLLECTION_KEY = "elevora-local-collection";
  var RECENT_KEY = "elevora-recently-viewed";
  var TOUR_KEY = "elevora-virtual-tour-preferences";
  var CLAIM_PREFIX = "elevora-demo-claim:";
  var MAX_COMPARE = 4;
  var MAX_RECENT = 6;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function read(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (error) {
      /* storage may be full or blocked; guest features degrade quietly */
    }
  }

  function readJson(key, fallback) {
    var raw = read(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  /* ------------------------------------------------------------ collection */

  function defaultCollection() {
    return { wishlistIds: [], compareIds: [], emiListingId: null };
  }

  /** Reads the zustand persist envelope written by the reference app. */
  function readCollection() {
    var stored = readJson(COLLECTION_KEY, null);
    var state = stored && stored.state ? stored.state : defaultCollection();
    return {
      wishlistIds: Array.isArray(state.wishlistIds) ? state.wishlistIds.slice() : [],
      compareIds: Array.isArray(state.compareIds) ? state.compareIds.slice() : [],
      emiListingId: typeof state.emiListingId === "string" ? state.emiListingId : null,
    };
  }

  function writeCollection(collection) {
    write(COLLECTION_KEY, JSON.stringify({ state: collection, version: 0 }));
  }

  function recentlyViewed() {
    var ids = readJson(RECENT_KEY, []);
    return Array.isArray(ids) ? ids : [];
  }

  function recordRecentlyViewed(id) {
    if (!id) return;
    var next = [id].concat(recentlyViewed().filter(function (item) {
      return item !== id;
    })).slice(0, MAX_RECENT);
    write(RECENT_KEY, JSON.stringify(next));
  }

  function toggleWishlist(id) {
    var collection = readCollection();
    var exists = collection.wishlistIds.indexOf(id) >= 0;
    collection.wishlistIds = exists
      ? collection.wishlistIds.filter(function (item) {
          return item !== id;
        })
      : collection.wishlistIds.concat([id]);
    writeCollection(collection);
    return !exists;
  }

  function toggleCompare(id) {
    var collection = readCollection();
    var exists = collection.compareIds.indexOf(id) >= 0;
    if (exists) {
      collection.compareIds = collection.compareIds.filter(function (item) {
        return item !== id;
      });
      writeCollection(collection);
      return { added: false, limit: false };
    }
    if (collection.compareIds.length >= MAX_COMPARE) {
      return { added: false, limit: true };
    }
    collection.compareIds = collection.compareIds.concat([id]);
    writeCollection(collection);
    return { added: true, limit: false };
  }

  /* ------------------------------------------------------- account transfer */

  /** Claims a category once per account, mirroring `elevora-demo-claim:<name>`. */
  function claim(category, userId) {
    var key = CLAIM_PREFIX + category;
    var owner = read(key);
    if (owner === userId) return false;
    if (owner) return false;
    write(key, userId);
    return true;
  }

  function restoreClaims(userId) {
    ["collection", "recently-viewed", "bookings", "receipts", "tour"].forEach(function (category) {
      write(CLAIM_PREFIX + category, userId);
    });
  }

  function transferGuestState(userId) {
    if (!userId) return;
    var collection = readCollection();
    var payload = {
      wishlistIds: collection.wishlistIds,
      compareIds: collection.compareIds.slice(0, MAX_COMPARE),
      recentlyViewedIds: recentlyViewed(),
      tourPreferences: readJson(TOUR_KEY, null),
    };
    if (
      payload.wishlistIds.length === 0 &&
      payload.compareIds.length === 0 &&
      payload.recentlyViewedIds.length === 0 &&
      !payload.tourPreferences
    ) {
      restoreClaims(userId);
      return;
    }
    fetch("/api/guest/transfer", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(payload),
      credentials: "same-origin",
    })
      .then(function (response) {
        if (response.ok) restoreClaims(userId);
      })
      .catch(function () {
        /* transfer retries on the next authenticated load */
      });
  }

  /* ------------------------------------------------------------- navigation */

  function setupHeader() {
    var header = document.querySelector("[data-header]");
    if (!header) return;
    var solid = ["bg-midnight", "border-white/10"];
    var transparent = ["bg-transparent", "border-transparent"];
    function apply() {
      var scrolled = window.scrollY > 24;
      solid.forEach(function (name) {
        header.classList.toggle(name, scrolled);
      });
      transparent.forEach(function (name) {
        header.classList.toggle(name, !scrolled);
      });
    }
    apply();
    window.addEventListener("scroll", apply, { passive: true });
  }

  function setupMobileNav() {
    var toggle = document.querySelector("[data-nav-toggle]");
    var dialog = document.getElementById("mobile-navigation");
    if (!toggle || !dialog) return;
    var closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.textContent = "Close";
    closeButton.className =
      "absolute right-5 top-4 font-sans text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory/70 hover:text-champagne";
    dialog.appendChild(closeButton);
    var lastFocus = null;

    function open() {
      lastFocus = document.activeElement;
      dialog.classList.remove("hidden");
      toggle.setAttribute("aria-expanded", "true");
      document.body.style.overflow = "hidden";
      var first = dialog.querySelector("a, button");
      if (first) first.focus();
      document.addEventListener("keydown", onKey);
    }

    function close() {
      dialog.classList.add("hidden");
      toggle.setAttribute("aria-expanded", "false");
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function onKey(event) {
      if (event.key === "Escape") close();
      if (event.key !== "Tab") return;
      var focusable = dialog.querySelectorAll("a, button, input, select, textarea");
      if (focusable.length === 0) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    toggle.addEventListener("click", function () {
      if (toggle.getAttribute("aria-expanded") === "true") close();
      else open();
    });
    closeButton.addEventListener("click", close);
  }

  /* ---------------------------------------------------------------- gallery */

  function setupGallery() {
    var root = document.querySelector("[data-gallery]");
    if (!root) return;
    var slides = Array.prototype.slice.call(root.querySelectorAll("[data-gallery-slide]"));
    var thumbs = Array.prototype.slice.call(root.querySelectorAll("[data-gallery-thumb]"));
    var counter = root.querySelector("[data-gallery-count]");
    var index = 0;

    function show(next) {
      if (slides.length === 0) return;
      index = (next + slides.length) % slides.length;
      slides.forEach(function (slide, position) {
        slide.classList.toggle("hidden", position !== index);
      });
      thumbs.forEach(function (thumb, position) {
        thumb.classList.toggle("border-champagne", position === index);
        thumb.classList.toggle("border-transparent", position !== index);
        thumb.setAttribute("aria-pressed", position === index ? "true" : "false");
      });
      if (counter) counter.textContent = index + 1 + " / " + slides.length;
    }

    var previous = root.querySelector("[data-gallery-prev]");
    var next = root.querySelector("[data-gallery-next]");
    if (previous) previous.addEventListener("click", function () {
      show(index - 1);
    });
    if (next) next.addEventListener("click", function () {
      show(index + 1);
    });
    thumbs.forEach(function (thumb, position) {
      thumb.addEventListener("click", function () {
        show(position);
      });
    });
    root.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        show(index - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        show(index + 1);
      }
    });
    show(0);
  }

  /* ---------------------------------------------------------------- compare */

  function announce(message) {
    var tray = document.querySelector("[data-compare-tray]");
    if (!tray) return;
    var status = tray.querySelector("[data-compare-status]");
    if (status) status.textContent = message;
  }

  function renderTray() {
    var tray = document.querySelector("[data-compare-tray]");
    if (!tray) return;
    var collection = readCollection();
    var count = collection.compareIds.length;
    if (count === 0) {
      tray.innerHTML = "<p class=\"sr-only\" data-compare-status aria-live=\"polite\"></p>";
      return;
    }
    tray.innerHTML =
      '<div class="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-midnight/95 px-4 py-3 text-ivory backdrop-blur">' +
      '<div class="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3">' +
      '<p class="font-sans text-[10px] uppercase tracking-[0.18em] text-ivory/60">' +
      count +
      " of " +
      MAX_COMPARE +
      " selected for comparison</p>" +
      '<div class="flex flex-wrap items-center gap-2">' +
      '<a href="/compare" class="inline-flex h-9 items-center bg-champagne px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-midnight">Compare</a>' +
      '<a href="/wishlist" class="inline-flex h-9 items-center border border-white/25 px-4 font-sans text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory">Wishlist</a>' +
      "</div>" +
      '<p class="sr-only" data-compare-status aria-live="polite"></p>' +
      "</div></div>";
  }

  function setupCollectionToggles() {
    var wishlistButtons = document.querySelectorAll("[data-wishlist-toggle]");
    wishlistButtons.forEach(function (button) {
      var id = button.getAttribute("data-wishlist-toggle");
      var saved = readCollection().wishlistIds.indexOf(id) >= 0;
      button.setAttribute("aria-pressed", saved ? "true" : "false");
      button.textContent = saved ? "Saved to wishlist" : "Save to wishlist";
      button.addEventListener("click", function () {
        var nowSaved = toggleWishlist(id);
        button.setAttribute("aria-pressed", nowSaved ? "true" : "false");
        button.textContent = nowSaved ? "Saved to wishlist" : "Save to wishlist";
        renderWishlistPage();
      });
    });

    document.querySelectorAll("[data-compare-toggle]").forEach(function (button) {
      var id = button.getAttribute("data-compare-toggle");
      var pressed = readCollection().compareIds.indexOf(id) >= 0;
      button.setAttribute("aria-pressed", pressed ? "true" : "false");
      button.addEventListener("click", function () {
        var outcome = toggleCompare(id);
        if (outcome.limit) {
          announce("Comparison holds four residences. Remove one to add another.");
          return;
        }
        button.setAttribute("aria-pressed", outcome.added ? "true" : "false");
        renderTray();
        renderComparePage();
      });
    });
  }

  /* --------------------------------------------------------------- wishlist */

  function cardFor(listing) {
    return (
      '<article class="group flex h-full flex-col border border-midnight/12 bg-white">' +
      '<a href="' +
      listing.path +
      '" class="relative block aspect-[4/3] overflow-hidden bg-charcoal">' +
      '<img src="' +
      listing.image +
      '" alt="' +
      listing.alt.replace(/"/g, "&quot;") +
      '" loading="lazy" class="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" width="800" height="600" />' +
      "</a>" +
      '<div class="flex flex-1 flex-col p-5">' +
      '<p class="font-sans text-[9px] uppercase tracking-[0.18em] text-stone">' +
      listing.locality +
      "</p>" +
      '<h3 class="mt-2 font-display text-2xl leading-tight"><a href="' +
      listing.path +
      '" class="hover:text-midnight">' +
      listing.title +
      "</a></h3>" +
      '<p class="mt-2 font-sans text-sm text-midnight">' +
      listing.priceLabel +
      " · " +
      listing.areaLabel +
      "</p>" +
      '<div class="mt-auto flex flex-wrap gap-2 pt-4">' +
      '<button type="button" data-wishlist-toggle="' +
      listing.id +
      '" aria-pressed="true" class="inline-flex h-9 items-center border border-midnight/20 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-midnight">Saved</button>' +
      '<button type="button" data-compare-toggle="' +
      listing.id +
      '" aria-pressed="false" class="inline-flex h-9 items-center border border-midnight/20 px-3 font-sans text-[9px] font-semibold uppercase tracking-[0.16em] text-midnight">Compare</button>' +
      "</div></div></article>"
    );
  }

  function pageData() {
    var script = document.getElementById("elevora-page-data");
    if (!script) return null;
    try {
      return JSON.parse(script.textContent || "{}");
    } catch (error) {
      return null;
    }
  }

  function renderWishlistPage() {
    var root = document.querySelector("[data-wishlist-root]");
    if (!root) return;
    var data = pageData();
    if (!data || !Array.isArray(data.listings)) return;
    var ids = readCollection().wishlistIds;
    var grid = root.querySelector("[data-wishlist-grid]");
    var empty = root.querySelector("[data-wishlist-empty]");
    if (!grid || !empty) return;
    var listings = data.listings.filter(function (listing) {
      return ids.indexOf(listing.id) >= 0;
    });
    grid.innerHTML = listings.map(cardFor).join("");
    grid.classList.toggle("hidden", listings.length === 0);
    grid.classList.toggle("grid", listings.length > 0);
    empty.classList.toggle("hidden", listings.length > 0);
    setupCollectionToggles();
  }

  function renderComparePage() {
    var root = document.querySelector("[data-compare-root]");
    if (!root) return;
    var data = pageData();
    if (!data || !Array.isArray(data.listings)) return;
    var ids = readCollection().compareIds;
    var target = root.querySelector("[data-compare-table]");
    var empty = root.querySelector("[data-compare-empty]");
    if (!target || !empty) return;
    var listings = ids
      .map(function (id) {
        return data.listings.filter(function (listing) {
          return listing.id === id;
        })[0];
      })
      .filter(Boolean);
    if (listings.length === 0) {
      target.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }
    empty.classList.add("hidden");
    var rows = [
      ["Price", function (listing) { return listing.priceLabel; }],
      ["Area", function (listing) { return listing.areaLabel; }],
      ["Bedrooms", function (listing) { return listing.bedrooms ? listing.bedrooms + " BHK" : "—"; }],
      ["Locality", function (listing) { return listing.locality; }],
      ["Status", function (listing) { return listing.statusLabel; }],
    ];
    var head =
      '<tr><td class="px-4 py-3 font-sans text-[10px] uppercase tracking-[0.18em] text-stone">' +
      listings.length +
      " of " +
      MAX_COMPARE +
      "</td>" +
      listings
        .map(function (listing) {
          return (
            '<th scope="col" class="min-w-[180px] border-l border-midnight/10 px-4 py-3 text-left align-top">' +
            '<a href="' +
            listing.path +
            '" class="font-display text-lg leading-tight text-midnight underline decoration-champagne underline-offset-4">' +
            listing.title +
            "</a>" +
            '<button type="button" data-compare-toggle="' +
            listing.id +
            '" class="mt-2 block font-sans text-[9px] uppercase tracking-[0.16em] text-stone underline decoration-champagne underline-offset-4">Remove</button></th>'
          );
        })
        .join("") +
      "</tr>";
    var body = rows
      .map(function (row) {
        return (
          '<tr class="border-b border-midnight/10"><th scope="row" class="py-2.5 pr-4 text-left font-sans text-[10px] uppercase tracking-[0.16em] text-stone">' +
          row[0] +
          "</th>" +
          listings
            .map(function (listing) {
              return (
                '<td class="border-l border-midnight/10 px-4 py-2.5 text-sm text-charcoal/75">' +
                row[1](listing) +
                "</td>"
              );
            })
            .join("") +
          "</tr>"
        );
      })
      .join("");
    target.innerHTML =
      '<div class="overflow-x-auto border border-midnight/12 bg-white"><table class="w-full border-collapse"><caption class="sr-only">Comparison of selected residences</caption><thead>' +
      head +
      "</thead><tbody>" +
      body +
      "</tbody></table></div>";
    setupCollectionToggles();
  }

  /* ------------------------------------------------------------------- EMI */

  function rupees(value) {
    var rounded = Math.round(value);
    var digits = String(Math.abs(rounded));
    var last = digits.slice(-3);
    var rest = digits.slice(0, -3);
    if (rest) last = "," + last;
    while (rest.length > 2) {
      last = "," + rest.slice(-2) + last;
      rest = rest.slice(0, -2);
    }
    if (rest) last = rest + last;
    return (rounded < 0 ? "-₹" : "₹") + last;
  }

  /**
   * Optional WASM core. When `/static/wasm/elevora_core.wasm` is present, the
   * calculator uses the *same* Rust functions as the server; if the fetch or
   * instantiation fails (offline, blocked), the JS mirror takes over silently.
   */
  var wasmCore = null;
  var wasmReady = null;

  function loadWasmCore() {
    if (wasmReady) return wasmReady;
    wasmReady = fetch("/static/wasm/elevora_core.wasm", { credentials: "same-origin" })
      .then(function (response) {
        if (!response.ok) throw new Error("no wasm");
        return response.arrayBuffer();
      })
      .then(function (bytes) {
        return WebAssembly.instantiate(bytes, {});
      })
      .then(function (result) {
        var exports = result.instance.exports;
        if (typeof exports.abi_version === "function" && exports.abi_version() === 1) {
          wasmCore = exports;
        }
        return wasmCore;
      })
      .catch(function () {
        wasmCore = null;
        return null;
      });
    return wasmReady;
  }

  function emiMath(principal, annualRate, years) {
    var months = Math.max(1, Math.round(years * 12));
    var monthlyRate = annualRate / 12 / 100;
    if (principal <= 0) {
      return { monthly: 0, total: 0, interest: 0, months: months };
    }
    var monthly =
      monthlyRate === 0
        ? principal / months
        : (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
          (Math.pow(1 + monthlyRate, months) - 1);
    return {
      monthly: monthly,
      total: monthly * months,
      interest: monthly * months - principal,
      months: months,
    };
  }

  function setupEmi() {
    var form = document.querySelector("[data-emi-form]");
    if (!form) return;
    var price = form.querySelector("[data-emi-price]");
    var down = form.querySelector("[data-emi-down]");
    var rate = form.querySelector("[data-emi-rate]");
    var tenure = form.querySelector("[data-emi-tenure]");
    var summary = document.querySelector("[data-emi-summary]");
    if (!price || !down || !rate || !tenure || !summary) return;

    var timer = null;
    function update() {
      var propertyPrice = Number(price.value) || 0;
      var downPercent = Math.min(100, Math.max(0, Number(down.value) || 0));
      var annualRate = Math.min(50, Math.max(0, Number(rate.value) || 0));
      var years = Math.min(40, Math.max(1, Number(tenure.value) || 1));
      var downPayment = (propertyPrice * downPercent) / 100;
      var principal = Math.max(0, propertyPrice - downPayment);
      var result = emiMath(principal, annualRate, years);
      var set = function (selector, text) {
        var node = summary.querySelector(selector);
        if (node) node.textContent = text;
      };
      set("[data-emi-monthly]", rupees(result.monthly));
      set("[data-emi-loan]", rupees(principal));
      set("[data-emi-down-amount]", rupees(downPayment));
      set("[data-emi-interest]", rupees(result.interest));
      set("[data-emi-total]", rupees(result.total));
    }
    function schedule() {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(update, 120);
    }
    [price, down, rate, tenure].forEach(function (input) {
      input.addEventListener("input", schedule);
    });
    update();
    if (summary.hasAttribute("data-emi-wasm")) {
      loadWasmCore().then(function (core) {
        if (!core) return;
        var monthlyNode = summary.querySelector("[data-emi-monthly]");
        if (!monthlyNode) return;
        var principal = Number(price.value) || 0;
        principal = Math.max(0, principal * (1 - (Number(down.value) || 0) / 100));
        var monthly = core.emi_monthly(principal, Number(rate.value) || 0, Number(tenure.value) || 1);
        monthlyNode.textContent = rupees(monthly);
        monthlyNode.setAttribute("data-source", "wasm");
      });
    }

    var save = form.querySelector("[data-emi-save]");
    var status = form.querySelector("[data-emi-status]");
    if (save) {
      save.addEventListener("click", function () {
        var payload = {
          price: Number(price.value) || 0,
          downPercent: Number(down.value) || 0,
          rate: Number(rate.value) || 0,
          tenureYears: Number(tenure.value) || 1,
          monthlyEmi: emiMath(
            Math.max(0, (Number(price.value) || 0) * (1 - (Number(down.value) || 0) / 100)),
            Number(rate.value) || 0,
            Number(tenure.value) || 1
          ).monthly,
        };
        fetch("/api/emi", {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify(payload),
          credentials: "same-origin",
        })
          .then(function (response) {
            if (status) {
              status.textContent = response.ok
                ? "Calculation saved to your account."
                : "Guest calculation kept on this device only.";
            }
            if (response.ok) return response.json();
            return null;
          })
          .then(function (body) {
            var target = document.querySelector("[data-emi-saved]");
            if (body && body.calculation && target) {
              target.innerHTML =
                '<p class="text-xs text-charcoal/70">Saved ' +
                rupees(body.calculation.monthlyEmi) +
                " per month · " +
                body.calculation.tenureYears +
                " years at " +
                body.calculation.rate +
                "%</p>";
            }
          })
          .catch(function () {
            if (status) status.textContent = "Could not reach the server; nothing was saved.";
          });
      });
    }
  }

  /* --------------------------------------------------------------- explorer */

  function setupExplorer() {
    var scene = document.querySelector("[data-explorer-scene]");
    if (!scene) return;
    var status = scene.querySelector("[data-scene-status]");
    var start = scene.querySelector("[data-scene-start]");

    scene.querySelectorAll("[data-unit-select]").forEach(function (button) {
      button.addEventListener("click", function () {
        var unit = button.getAttribute("data-unit-select");
        var target = new URL(window.location.href);
        target.searchParams.set("unit", unit);
        target.searchParams.delete("tower");
        target.searchParams.delete("floor");
        target.searchParams.delete("isolate");
        window.location.assign(target.pathname + target.search);
      });
    });

    var views = scene.parentElement.querySelectorAll("[data-camera-view]");
    views.forEach(function (button) {
      button.addEventListener("click", function () {
        views.forEach(function (other) {
          other.setAttribute("aria-pressed", "false");
          other.classList.remove("border-champagne", "bg-champagne/15", "text-champagne");
          other.classList.add("border-white/20", "text-ivory/70");
        });
        button.setAttribute("aria-pressed", "true");
        button.classList.add("border-champagne", "bg-champagne/15", "text-champagne");
        button.classList.remove("border-white/20", "text-ivory/70");
        window.dispatchEvent(
          new CustomEvent("elevora:explorer-view", {
            detail: { view: button.getAttribute("data-camera-view") },
          })
        );
      });
    });

    var night = document.querySelector("[data-toggle-night]");
    if (night) {
      night.addEventListener("click", function () {
        var active = night.getAttribute("aria-pressed") === "true";
        night.setAttribute("aria-pressed", active ? "false" : "true");
        scene.setAttribute("data-night", active ? "false" : "true");
        window.dispatchEvent(
          new CustomEvent("elevora:explorer-night", { detail: { night: !active } })
        );
      });
    }

    var reset = document.querySelector("[data-reset-view]");
    if (reset) {
      reset.addEventListener("click", function () {
        window.dispatchEvent(new CustomEvent("elevora:explorer-reset"));
        var url = new URL(window.location.href);
        url.search = "";
        window.location.assign(url.pathname + "?tower=" + (scene.getAttribute("data-tower") || "A") + "&floor=" + (scene.getAttribute("data-floor") || "12"));
      });
    }

    function loadScene() {
      if (scene.getAttribute("data-scene-loaded") === "true") return;
      scene.setAttribute("data-scene-loaded", "true");
      if (status) status.textContent = "Loading presentation…";
      var script = document.createElement("script");
      script.type = "module";
      script.src = "/static/js/elevora-3d.js";
      script.onerror = function () {
        if (status) status.textContent = "3D unavailable — static preview (list access unaffected)";
        scene.setAttribute("data-scene-state", "unavailable");
      };
      script.onload = function () {
        if (status) status.textContent = "Interactive scene ready";
        scene.setAttribute("data-scene-state", "ready");
      };
      document.head.appendChild(script);
      if (start) start.hidden = true;
    }

    if (start) {
      start.addEventListener("click", loadScene);
      if (scene.getAttribute("data-prefetch") === "true" && !reduceMotion) {
        if ("requestIdleCallback" in window) window.requestIdleCallback(loadScene);
        else window.setTimeout(loadScene, 1200);
      }
    }
  }

  /* ------------------------------------------------------------------ tour */

  function setupTour() {
    var scene = document.querySelector("[data-tour-scene]");
    if (!scene) return;
    var start = scene.querySelector("[data-tour-start]");
    var status = scene.querySelector("[data-tour-status]");
    var form = document.querySelector("[data-tour-preferences]");

    function savePreferences(patch) {
      var stored = readJson(TOUR_KEY, null);
      var records = stored && stored.state && stored.state.records ? stored.state.records : {};
      var key = (scene.getAttribute("data-property-key") || "standalone") + "::" + (scene.getAttribute("data-plan-id") || "plan");
      records[key] = Object.assign(
        {
          propertyKey: scene.getAttribute("data-property-key") || "standalone",
          layoutId: scene.getAttribute("data-plan-id") || "plan",
          wallColor: scene.getAttribute("data-wall") || "ivory",
          flooring: scene.getAttribute("data-flooring") || "italian-marble",
          furnitureStyle: scene.getAttribute("data-furniture") || "modern",
          lighting: scene.getAttribute("data-lighting") || "morning",
          savedAt: null,
          updatedAt: new Date().toISOString(),
        },
        patch || {}
      );
      write(TOUR_KEY, JSON.stringify({ state: { records: records, currentKey: key, comparisonMode: "single" }, version: 0 }));
      return records[key];
    }

    savePreferences({ savedAt: new Date().toISOString() });

    if (form) {
      form.addEventListener("change", function () {
        savePreferences();
      });
    }

    var save = document.querySelector("[data-tour-save]");
    var saveStatus = document.querySelector("[data-tour-save-status]");
    if (save) {
      save.addEventListener("click", function () {
        var preferences = savePreferences({ savedAt: new Date().toISOString() });
        fetch("/api/interiors", {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify(preferences),
          credentials: "same-origin",
        })
          .then(function (response) {
            if (saveStatus) {
              saveStatus.textContent = response.ok
                ? "Saved to your account."
                : "Saved on this device only.";
            }
          })
          .catch(function () {
            if (saveStatus) saveStatus.textContent = "Saved on this device only.";
          });
      });
    }

    var reset = document.querySelector("[data-tour-reset]");
    if (reset) {
      reset.addEventListener("click", function () {
        var url = new URL(window.location.href);
        url.search = "";
        url.searchParams.set("plan", scene.getAttribute("data-plan-id") || "3bhk-signature");
        window.location.assign(url.pathname + url.search);
      });
    }

    if (start) {
      start.addEventListener("click", function () {
        if (status) status.textContent = "Loading presentation…";
        var script = document.createElement("script");
        script.type = "module";
        script.src = "/static/js/elevora-3d.js";
        script.onerror = function () {
          if (status) status.textContent = "3D unavailable — room list and hotspots remain available";
        };
        script.onload = function () {
          if (status) status.textContent = "Interactive tour ready";
        };
        document.head.appendChild(script);
        start.hidden = true;
      });
    }
  }

  /* ------------------------------------------------------------- plan rooms */

  function setupFloorPlan() {
    var root = document.querySelector("[data-plan-svg]");
    if (!root) return;
    var status = document.getElementById("plan-room-status");
    if (!status) {
      status = document.createElement("p");
      status.id = "plan-room-status";
      status.className = "mt-2 min-h-4 px-1 font-sans text-[10px] uppercase tracking-[0.16em] text-stone";
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      root.parentElement.appendChild(status);
    }
    root.querySelectorAll("[data-room]").forEach(function (group) {
      function show() {
        status.textContent = group.getAttribute("aria-label") || "";
      }
      group.addEventListener("focus", show);
      group.addEventListener("mouseenter", show);
      group.addEventListener("click", show);
      group.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          show();
        }
      });
    });
  }

  /* ---------------------------------------------------------- page wiring  */

  function setupHeaderAccount() {
    var node = document.querySelector("[data-elevora-user]");
    if (!node) return;
    var userId = node.getAttribute("data-elevora-user");
    if (userId) transferGuestState(userId);
  }

  function setupOffline() {
    var banner = document.querySelector("[data-offline-banner]");
    if (banner && navigator.onLine === false) banner.hidden = false;
    window.addEventListener("offline", function () {
      if (banner) banner.hidden = false;
    });
    window.addEventListener("online", function () {
      if (banner) banner.hidden = true;
    });
    if ("serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker.register("/sw.js").catch(function () {
        /* offline support is optional */
      });
    }
  }

  function boot() {
    setupHeader();
    setupMobileNav();
    setupGallery();
    setupCollectionToggles();
    renderTray();
    renderWishlistPage();
    renderComparePage();
    setupEmi();
    setupExplorer();
    setupTour();
    setupFloorPlan();
    setupHeaderAccount();
    setupOffline();

    var detailId = document.body.getAttribute("data-listing-id");
    if (detailId) recordRecentlyViewed(detailId);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
