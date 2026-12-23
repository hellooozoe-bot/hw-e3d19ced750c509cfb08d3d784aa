(() => {
  const DATA = window.HOMEWARE_DATA || [];
  const SETS = window.HOSTING_SETS || [];
  const CAT_ORDER = window.CATEGORY_ORDER || [];
  const MAT_ORDER = window.MATERIAL_ORDER || [];
  const BY_ID = new Map(DATA.map((x) => [x.id, x]));

  const state = {
    tab: "collection",
    cat: "All",
    mat: "All",
    search: "",
    sort: "category",
    drawerOpen: false,
    mixPax: 4,
    mixCuisine: "japanese",
    mixDish: "",
    mixVibe: "any",
    mixSeed: 0,
    setsPax: "all",
    gapsPax: 6,
    indexSearch: "",
    indexCat: "All",
    indexMat: "All",
    modalList: DATA.map((x) => x.id),
    modalIdx: 0,
  };

  const esc = (s) =>
    String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const padId = (id) => "#" + String(id).padStart(3, "0");

  // ---------- NAVIGATION ----------
  function setTab(tab) {
    state.tab = tab;
    document.querySelectorAll(".nav-link").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.tab === tab);
    });
    document.querySelectorAll(".view").forEach((v) => {
      const on = v.id === "view-" + tab;
      v.hidden = !on;
      v.classList.toggle("is-active", on);
    });
    if (tab === "mix") renderMix();
    if (tab === "sets") renderSets();
    if (tab === "gaps") renderGaps();
    if (tab === "index") renderIndex();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  document.querySelectorAll("[data-tab]").forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      setTab(el.dataset.tab);
    });
  });

  // ---------- COLLECTION (SHOPFRONT) ----------
  function initCollectionControls() {
    const totalPieces = DATA.reduce((s, x) => s + x.qty, 0);
    const metaEl = document.getElementById("collection-meta");
    if (metaEl) metaEl.textContent = DATA.length + " objects · " + totalPieces + " pieces";

    const catStrip = document.getElementById("cat-strip");
    const catCounts = new Map();
    for (const it of DATA) catCounts.set(it.cat, (catCounts.get(it.cat) || 0) + 1);
    const cats = ["All", ...CAT_ORDER.filter((c) => catCounts.has(c))];
    catStrip.innerHTML = cats
      .map((c) => {
        const cnt = c === "All" ? DATA.length : catCounts.get(c);
        return '<button class="cat-tab' + (c === state.cat ? " is-active" : "") + '" data-cat="' + esc(c) + '">' + esc(c) + '<span class="cnt">(' + cnt + ")</span></button>";
      })
      .join("");
    catStrip.addEventListener("click", (e) => {
      const btn = e.target.closest(".cat-tab");
      if (!btn) return;
      state.cat = btn.dataset.cat;
      catStrip.querySelectorAll(".cat-tab").forEach((b) => b.classList.toggle("is-active", b.dataset.cat === state.cat));
      renderCollection();
    });

    const matStrip = document.getElementById("material-strip");
    const matCounts = new Map();
    for (const it of DATA) matCounts.set(it.material, (matCounts.get(it.material) || 0) + 1);
    const mats = ["All", ...MAT_ORDER.filter((m) => matCounts.has(m))];
    matStrip.innerHTML = mats
      .map((m) => {
        const cnt = m === "All" ? DATA.length : matCounts.get(m);
        return '<button class="text-toggle' + (m === state.mat ? " is-active" : "") + '" data-mat="' + esc(m) + '">' + esc(m) + " (" + cnt + ")</button>";
      })
      .join("");
    matStrip.addEventListener("click", (e) => {
      const btn = e.target.closest(".text-toggle");
      if (!btn) return;
      state.mat = btn.dataset.mat;
      matStrip.querySelectorAll(".text-toggle").forEach((b) => b.classList.toggle("is-active", b.dataset.mat === state.mat));
      renderCollection();
    });

    const toggleBtn = document.getElementById("filter-toggle");
    const drawer = document.getElementById("filter-drawer");
    toggleBtn.addEventListener("click", () => {
      state.drawerOpen = !state.drawerOpen;
      drawer.hidden = !state.drawerOpen;
      toggleBtn.setAttribute("aria-expanded", String(state.drawerOpen));
      toggleBtn.textContent = state.drawerOpen ? "Filter −" : "Filter +";
    });

    document.getElementById("search-input").addEventListener("input", (e) => {
      state.search = e.target.value.trim().toLowerCase();
      renderCollection();
    });
    document.getElementById("sort-select").addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderCollection();
    });
  }

  function getFilteredCollection() {
    const q = state.search;
    let list = DATA.filter((it) => {
      if (state.cat !== "All" && it.cat !== state.cat) return false;
      if (state.mat !== "All" && it.material !== state.mat) return false;
      if (q) {
        const hay = (it.name + " " + it.brand + " " + it.cat + " " + it.material + " " + (it.origin || "") + " " + it.desc + " " + padId(it.id) + " " + it.id).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const catRank = (c) => {
      const idx = CAT_ORDER.indexOf(c);
      return idx === -1 ? 999 : idx;
    };
    list = [...list].sort((a, b) => {
      if (state.sort === "id") return a.id - b.id;
      if (state.sort === "name") return a.name.localeCompare(b.name);
      if (state.sort === "qty") return b.qty - a.qty || a.id - b.id;
      return catRank(a.cat) - catRank(b.cat) || a.id - b.id;
    });
    return list;
  }

  function renderCollection() {
    const list = getFilteredCollection();
    const pieces = list.reduce((s, x) => s + x.qty, 0);
    const resLine = document.getElementById("results-line");
    if (state.cat === "All" && state.mat === "All" && !state.search) {
      resLine.textContent = "";
    } else {
      resLine.textContent = "Showing " + list.length + " objects (" + pieces + " pieces)";
    }

    const grid = document.getElementById("lookbook-grid");
    grid.innerHTML = list
      .map((it) => {
        const sub = [it.brand ? it.brand : it.material, it.origin].filter(Boolean).join(" · ");
        const qtyLabel = it.qty > 1 ? "×" + it.qty : "Qty 1";
        return (
          '<article class="lookbook-item" data-id="' + it.id + '" tabindex="0" role="button">' +
            '<div class="tile-frame"><img src="' + esc(it.img) + '" alt="' + esc(it.name) + '" loading="lazy" /></div>' +
            '<div class="tile-caption">' +
              '<div class="tile-row">' +
                '<span class="tile-name">' + esc(it.name) + "</span>" +
                '<span class="tile-qty">' + qtyLabel + "</span>" +
              "</div>" +
              '<div class="tile-sub">' + esc(sub) + "</div>" +
            "</div>" +
          "</article>"
        );
      })
      .join("");

    grid.onclick = (e) => {
      const card = e.target.closest(".lookbook-item");
      if (!card) return;
      openModal(Number(card.dataset.id), list.map((x) => x.id));
    };
    grid.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const card = e.target.closest(".lookbook-item");
        if (card) {
          e.preventDefault();
          openModal(Number(card.dataset.id), list.map((x) => x.id));
        }
      }
    };
  }

  // ---------- QUICK-VIEW MODAL ----------
  const modalBackdrop = document.getElementById("modal-backdrop");
  function openModal(id, listIds) {
    state.modalList = listIds && listIds.length ? listIds : DATA.map((x) => x.id);
    state.modalIdx = Math.max(0, state.modalList.indexOf(id));
    renderModal();
    modalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modalBackdrop.hidden = true;
    document.body.style.overflow = "";
  }

  function renderModal() {
    const it = BY_ID.get(state.modalList[state.modalIdx]);
    if (!it) return;
    document.getElementById("modal-img").src = it.img;
    document.getElementById("modal-img").alt = it.name;
    document.getElementById("modal-eyebrow").textContent = padId(it.id) + " · " + it.cat;
    document.getElementById("modal-title").textContent = it.name;

    const rows = [];
    if (it.brand) rows.push(["Brand", it.brand]);
    rows.push(["Category", it.cat]);
    if (it.origin) rows.push(["Origin", it.origin]);
    rows.push(["Material", it.materialNote && it.materialNote !== it.material ? it.material + " — " + it.materialNote : it.material]);
    rows.push(["Quantity", String(it.qty)]);
    rows.push(["Notes", it.desc]);
    if (it.verifyNote) rows.push(["To confirm", it.verifyNote]);

    document.getElementById("modal-rows").innerHTML = rows
      .map(([k, v]) => '<div class="modal-row"><dt>' + esc(k) + "</dt><dd>" + esc(v) + "</dd></div>")
      .join("");
  }

  document.getElementById("modal-close").addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  document.getElementById("modal-prev").addEventListener("click", () => {
    state.modalIdx = (state.modalIdx - 1 + state.modalList.length) % state.modalList.length;
    renderModal();
  });
  document.getElementById("modal-next").addEventListener("click", () => {
    state.modalIdx = (state.modalIdx + 1) % state.modalList.length;
    renderModal();
  });
  document.addEventListener("keydown", (e) => {
    if (modalBackdrop.hidden) return;
    if (e.key === "Escape") closeModal();
    if (e.key === "ArrowLeft") document.getElementById("modal-prev").click();
    if (e.key === "ArrowRight") document.getElementById("modal-next").click();
  });

  // ---------- MIX & MATCH ENGINE ----------
  const CUISINE_LABELS = {
    japanese: "Japanese / Izakaya",
    chinese: "Chinese / Family-Style",
    korean: "Korean / Banchan",
    western: "Western / Pasta & Mains",
    brunch: "Brunch / Café",
    tea: "Afternoon Tea & Dessert",
    snacks: "Snacks & Sharing",
  };

  const VIBE_LABELS = {
    any: "Any mood",
    splatter: "Playful & Splatter",
    rustic: "Rustic & Earthy",
    floral: "Floral & Classic",
    "blue-white": "Blue & White",
    pastel: "Pastel & Soft",
    neutral: "Minimal Neutral",
  };

  function inferFromDish(keyword, fallbackCuisine) {
    const k = keyword.toLowerCase();
    let cuisine = fallbackCuisine;
    const tweaks = {};
    if (/ramen|udon|soba|noodle|pho|laksa/.test(k)) {
      cuisine = /pho|laksa/.test(k) ? "chinese" : "japanese";
      tweaks.soupSpoons = true;
      tweaks.noodleBowls = true;
    } else if (/sushi|sashimi|izakaya|gyoza|tempura|donburi|rice/.test(k)) {
      cuisine = "japanese";
      if (/sushi|sashimi/.test(k)) tweaks.sushiPlatters = true;
    } else if (/dim sum|dumpling|hotpot|congee|steamboat/.test(k)) {
      cuisine = "chinese";
      if (/hotpot|steamboat|congee/.test(k)) tweaks.soupSpoons = true;
    } else if (/bibimbap|banchan|kimchi|kbbq|korean/.test(k)) {
      cuisine = "korean";
    } else if (/pasta|steak|salad|risotto|roast|curry|bistro|wine/.test(k)) {
      cuisine = "western";
      if (/pasta|risotto|curry/.test(k)) tweaks.deepPlates = true;
    } else if (/matcha|tea|cake|pastry|scone|dessert|tart/.test(k)) {
      cuisine = "tea";
    } else if (/coffee|pancake|toast|egg|breakfast|brunch/.test(k)) {
      cuisine = "brunch";
    } else if (/tapas|cheese|snack|nibbles|mezze|sharing/.test(k)) {
      cuisine = "snacks";
    }
    return { cuisine, tweaks };
  }

  function getRecipe(pax, cuisine, tweaks) {
    const platterCount = pax >= 4 ? 2 : 1;
    if (cuisine === "japanese") {
      const r = [
        { label: tweaks.noodleBowls ? "Noodle & Broth Bowls" : "Main Bowls", roles: ["noodle-bowl", "main-bowl"], need: pax, unit: "bowls" },
        { label: "Dipping & Small Dishes", roles: ["dipping-dish"], need: pax, unit: "dishes" },
        { label: "Sharing Platters", roles: ["platter"], need: tweaks.sushiPlatters ? 2 : platterCount, unit: "platters" },
        { label: "Cups & Glasses", roles: ["cup", "glass"], need: pax, unit: "cups/glasses" },
        { label: "Chopsticks", roles: ["chopsticks"], need: pax, unit: "pairs" },
        { label: "Chopstick Rests", roles: ["chopstick-rest"], need: pax, unit: "rests" },
      ];
      if (tweaks.soupSpoons) r.push({ label: "Soup Spoons", roles: ["soup-spoon"], need: pax, unit: "spoons" });
      return r;
    }
    if (cuisine === "chinese") {
      return [
        { label: "Rice & Soup Bowls", roles: ["main-bowl", "soup-bowl"], need: pax, unit: "bowls" },
        { label: "Sharing Platters", roles: ["platter"], need: platterCount, unit: "platters" },
        { label: "Dipping Dishes", roles: ["dipping-dish"], need: pax, unit: "dishes" },
        { label: "Soup Spoons", roles: ["soup-spoon"], need: pax, unit: "spoons" },
        { label: "Chopsticks", roles: ["chopsticks"], need: pax, unit: "pairs" },
        { label: "Chopstick Rests", roles: ["chopstick-rest"], need: pax, unit: "rests" },
        { label: "Tea Cups & Mugs", roles: ["cup", "mug"], need: pax, unit: "cups" },
      ];
    }
    if (cuisine === "korean") {
      return [
        { label: "Main Bowls", roles: ["main-bowl", "soup-bowl"], need: pax, unit: "bowls" },
        { label: "Banchan Dishes", roles: ["dipping-dish", "side-plate"], need: Math.min(pax + 2, 8), unit: "small dishes" },
        { label: "Serving Platter / Pan", roles: ["platter", "cookware"], need: platterCount, unit: "serving pieces" },
        { label: "Chopsticks", roles: ["chopsticks"], need: pax, unit: "pairs" },
        { label: "Soup Spoons", roles: ["soup-spoon"], need: pax, unit: "spoons" },
        { label: "Chopstick Rests", roles: ["chopstick-rest"], need: pax, unit: "rests" },
        { label: "Drinks", roles: ["glass", "cup"], need: pax, unit: "glasses/cups" },
      ];
    }
    if (cuisine === "western") {
      return [
        { label: tweaks.deepPlates ? "Pasta & Deep Plates" : "Dinner Plates", roles: tweaks.deepPlates ? ["deep-plate", "dinner-plate"] : ["dinner-plate", "deep-plate"], need: pax, unit: "plates" },
        { label: "Side & Dessert Plates", roles: ["side-plate"], need: pax, unit: "side plates" },
        { label: "Serving Platter / Roaster", roles: ["platter", "cookware"], need: platterCount, unit: "serving pieces" },
        { label: "Drinking Glasses", roles: ["glass"], need: pax, unit: "glasses" },
        { label: "Cutlery Place Settings", roles: ["cutlery-set"], need: pax, unit: "place settings" },
      ];
    }
    if (cuisine === "brunch") {
      return [
        { label: "Plates & Side Dishes", roles: ["side-plate", "dinner-plate"], need: pax, unit: "plates" },
        { label: "Bowls", roles: ["main-bowl", "dipping-dish"], need: pax, unit: "bowls" },
        { label: "Coffee & Tea Mugs", roles: ["mug"], need: pax, unit: "mugs" },
        { label: "Cold Glasses", roles: ["glass"], need: pax, unit: "glasses" },
        { label: "Cutlery Settings", roles: ["cutlery-set"], need: pax, unit: "place settings" },
      ];
    }
    if (cuisine === "tea") {
      return [
        { label: "Teapot", roles: ["teapot"], need: 1, unit: "teapot" },
        { label: "Teacups & Mugs", roles: ["mug", "cup"], need: pax, unit: "cups/mugs" },
        { label: "Dessert Plates", roles: ["side-plate"], need: pax, unit: "plates" },
        { label: "Petite Sweet Dishes", roles: ["dipping-dish"], need: Math.min(pax, 4), unit: "small dishes" },
        { label: "Small Spoons", roles: ["small-spoon"], need: pax, unit: "spoons" },
      ];
    }
    // snacks
    return [
      { label: "Sharing Platters", roles: ["platter"], need: platterCount, unit: "platters" },
      { label: "Small Plates", roles: ["side-plate"], need: pax, unit: "small plates" },
      { label: "Nibbles & Dipping Bowls", roles: ["dipping-dish"], need: pax, unit: "small bowls" },
      { label: "Glasses & Cups", roles: ["glass", "cup"], need: pax, unit: "glasses/cups" },
      { label: "Small Spoons & Servers", roles: ["serving-utensil", "small-spoon"], need: Math.min(pax, 4), unit: "utensils" },
    ];
  }

  function hashJitter(id, seed) {
    let x = (id * 2654435761 + seed * 1013904223) >>> 0;
    x = ((x ^ (x >> 13)) * 1274126177) >>> 0;
    return (x % 1000) / 1000;
  }

  let lastMixResult = null;

  function computeMix() {
    const { cuisine, tweaks } = inferFromDish(state.mixDish, state.mixCuisine);
    const recipe = getRecipe(state.mixPax, cuisine, tweaks);
    const usedUnits = new Map();
    const sections = [];
    const shortfalls = [];

    for (const step of recipe) {
      const candidates = DATA.filter((it) => {
        if (it.roles.includes("pet-only")) return false;
        const cap = it.unitCapacity || it.qty;
        const avail = cap - (usedUnits.get(it.id) || 0);
        if (avail <= 0) return false;
        return step.roles.some((r) => it.roles.includes(r));
      });

      candidates.sort((a, b) => {
        const score = (it) => {
          let s = 0;
          if (it.roles.includes(step.roles[0])) s += 20;
          if (it.cuisines.includes(cuisine)) s += 16;
          if (state.mixVibe !== "any" && it.vibes.includes(state.mixVibe)) s += 28;
          const cap = it.unitCapacity || it.qty;
          if (cap >= 2 && step.need >= 2) s += 12;
          s += hashJitter(it.id, state.mixSeed) * 14;
          return s;
        };
        return score(b) - score(a);
      });

      let filled = 0;
      const picked = [];
      for (const it of candidates) {
        if (filled >= step.need) break;
        const cap = it.unitCapacity || it.qty;
        const avail = cap - (usedUnits.get(it.id) || 0);
        const take = Math.min(avail, step.need - filled);
        if (take > 0) {
          usedUnits.set(it.id, (usedUnits.get(it.id) || 0) + take);
          picked.push({ item: it, take, cap });
          filled += take;
        }
      }

      sections.push({ ...step, filled, picked });
      if (filled < step.need) {
        shortfalls.push({
          label: step.label,
          have: filled,
          need: step.need,
          short: step.need - filled,
          unit: step.unit,
        });
      }
    }

    lastMixResult = { pax: state.mixPax, cuisine, dish: state.mixDish, vibe: state.mixVibe, sections, shortfalls };
    return lastMixResult;
  }

  function renderMix() {
    const res = computeMix();
    const out = document.getElementById("mix-output");
    const titleParts = [CUISINE_LABELS[res.cuisine] + " for " + res.pax];
    if (res.vibe !== "any") titleParts.push(VIBE_LABELS[res.vibe]);
    if (res.dish) titleParts.push("“" + res.dish + "”");

    const allPickedIds = [];
    for (const sec of res.sections) for (const p of sec.picked) allPickedIds.push(p.item.id);

    const statusHtml = res.shortfalls.length === 0
      ? '<span class="status-line is-complete">Complete for ' + res.pax + "</span>"
      : '<span class="status-line">Short on ' + res.shortfalls.length + (res.shortfalls.length === 1 ? " category" : " categories") + "</span>";

    const shortfallHtml = res.shortfalls.length === 0
      ? '<div class="mix-shortfall"><h4>Table readiness</h4><p style="margin:0;font-size:12.5px;color:var(--sage);">Everything needed for this table is already in your collection.</p></div>'
      : '<div class="mix-shortfall"><h4>What is short for this meal</h4><ul>' +
          res.shortfalls
            .map((s) => "<li>" + esc(s.label) + ": have " + s.have + ", need " + s.need + " (short " + s.short + " " + esc(s.unit) + ")</li>")
            .join("") +
        "</ul></div>";

    const sectionsHtml = res.sections
      .map((sec) => {
        const cards = sec.picked
          .map((p) => {
            const it = p.item;
            const useText = p.cap > 1 ? "Use " + p.take + " of " + p.cap : "Use 1";
            return (
              '<article class="lookbook-item" data-id="' + it.id + '" tabindex="0" role="button">' +
                '<div class="tile-frame"><img src="' + esc(it.img) + '" alt="' + esc(it.name) + '" loading="lazy" /></div>' +
                '<div class="tile-caption">' +
                  '<div class="tile-row"><span class="tile-name">' + esc(it.name) + '</span><span class="tile-qty">' + useText + "</span></div>" +
                  '<div class="tile-sub">' + esc(it.brand || it.material) + "</div>" +
                "</div>" +
              "</article>"
            );
          })
          .join("");
        return (
          '<div class="role-section">' +
            '<div class="role-heading"><h3>' + esc(sec.label) + "</h3><span>" + sec.filled + " / " + sec.need + " " + esc(sec.unit) + "</span></div>" +
            '<div class="mini-grid">' + (cards || '<p class="muted-cell">None currently catalogued.</p>') + "</div>" +
          "</div>"
        );
      })
      .join("");

    out.innerHTML =
      '<div class="mix-header"><h2 class="mix-title">' + esc(titleParts.join(" · ")) + "</h2>" + statusHtml + "</div>" +
      shortfallHtml +
      sectionsHtml;

    out.onclick = (e) => {
      const card = e.target.closest(".lookbook-item");
      if (!card) return;
      openModal(Number(card.dataset.id), allPickedIds);
    };
  }

  function initMixControls() {
    const paxGroup = document.getElementById("mix-pax-group");
    paxGroup.addEventListener("click", (e) => {
      const btn = e.target.closest(".text-toggle");
      if (!btn) return;
      state.mixPax = Number(btn.dataset.pax);
      paxGroup.querySelectorAll(".text-toggle").forEach((b) => b.classList.toggle("is-active", Number(b.dataset.pax) === state.mixPax));
      renderMix();
    });

    const cuisineGroup = document.getElementById("mix-cuisine-group");
    cuisineGroup.addEventListener("click", (e) => {
      const btn = e.target.closest(".text-toggle");
      if (!btn) return;
      state.mixCuisine = btn.dataset.cuisine;
      cuisineGroup.querySelectorAll(".text-toggle").forEach((b) => b.classList.toggle("is-active", b.dataset.cuisine === state.mixCuisine));
      renderMix();
    });

    document.getElementById("mix-dish-input").addEventListener("input", (e) => {
      state.mixDish = e.target.value.trim();
      renderMix();
    });

    document.getElementById("mix-vibe-select").addEventListener("change", (e) => {
      state.mixVibe = e.target.value;
      renderMix();
    });

    document.getElementById("mix-shuffle").addEventListener("click", () => {
      state.mixSeed++;
      renderMix();
    });

    const copyBtn = document.getElementById("mix-copy");
    copyBtn.addEventListener("click", async () => {
      if (!lastMixResult) return;
      const lines = [CUISINE_LABELS[lastMixResult.cuisine] + " for " + lastMixResult.pax + (lastMixResult.dish ? " (" + lastMixResult.dish + ")" : ""), ""];
      for (const sec of lastMixResult.sections) {
        lines.push(sec.label + " (" + sec.filled + "/" + sec.need + "):");
        for (const p of sec.picked) {
          lines.push("  - " + padId(p.item.id) + " " + (p.item.brand ? p.item.brand + " " : "") + p.item.name + " (use " + p.take + ")");
        }
      }
      if (lastMixResult.shortfalls.length) {
        lines.push("", "Shortfalls:");
        for (const s of lastMixResult.shortfalls) {
          lines.push("  - " + s.label + ": short " + s.short + " " + s.unit);
        }
      }
      try {
        await navigator.clipboard.writeText(lines.join("\n"));
        copyBtn.textContent = "Copied";
        setTimeout(() => { copyBtn.textContent = "Copy list"; }, 1600);
      } catch {
        copyBtn.textContent = "Copy unavailable";
      }
    });
  }

  // ---------- HOSTING SETS ----------
  function initSetsControls() {
    const strip = document.getElementById("sets-pax-strip");
    strip.addEventListener("click", (e) => {
      const btn = e.target.closest(".text-toggle");
      if (!btn) return;
      state.setsPax = btn.dataset.setPax;
      strip.querySelectorAll(".text-toggle").forEach((b) => b.classList.toggle("is-active", b.dataset.setPax === state.setsPax));
      renderSets();
    });
  }

  function renderSets() {
    const container = document.getElementById("sets-container");
    const filtered = state.setsPax === "all" ? SETS : SETS.filter((s) => String(s.pax) === state.setsPax);

    container.innerHTML = filtered
      .map((s) => {
        const seen = new Set();
        const uniqueItems = [];
        for (const g of s.groups) {
          for (const entry of g.items) {
            if (!seen.has(entry.id) && BY_ID.has(entry.id)) {
              seen.add(entry.id);
              uniqueItems.push(BY_ID.get(entry.id));
            }
          }
        }
        const mosaicHtml = uniqueItems
          .map((it) =>
            '<article class="lookbook-item" data-id="' + it.id + '" data-set="' + esc(s.id) + '" tabindex="0" role="button">' +
              '<div class="tile-frame"><img src="' + esc(it.img) + '" alt="' + esc(it.name) + '" loading="lazy" /></div>' +
              '<div class="tile-caption"><div class="tile-row"><span class="tile-name">' + esc(it.name) + '</span><span class="tile-qty">×' + it.qty + "</span></div></div>" +
            "</article>"
          )
          .join("");

        const breakdownHtml = s.groups
          .map((g) => {
            const listStr = g.items
              .map((entry) => {
                const it = BY_ID.get(entry.id);
                return it ? it.name + " (" + padId(it.id) + (it.qty > 1 ? ", ×" + it.qty : "") + ")" : "";
              })
              .filter(Boolean)
              .join(" · ");
            return '<div class="set-role-col"><h4>' + esc(g.role) + "</h4><p>" + esc(listStr) + "</p></div>";
          })
          .join("");

        return (
          '<section class="set-block">' +
            '<div class="set-head"><h2 class="set-title">' + esc(s.title) + '</h2><span class="set-pax">For ' + s.pax + "</span></div>" +
            '<p class="set-vibe">' + esc(s.vibe) + "</p>" +
            '<div class="set-mosaic">' + mosaicHtml + "</div>" +
            '<div class="set-breakdown">' + breakdownHtml + "</div>" +
            '<div class="set-status' + (s.statusType === "complete" ? " is-complete" : "") + '">' + esc(s.statusText) + "</div>" +
          "</section>"
        );
      })
      .join("");

    container.onclick = (e) => {
      const card = e.target.closest(".lookbook-item");
      if (!card) return;
      const s = SETS.find((x) => x.id === card.dataset.set);
      const ids = s ? [...new Set(s.groups.flatMap((g) => g.items.map((i) => i.id)))] : DATA.map((x) => x.id);
      openModal(Number(card.dataset.id), ids);
    };
  }

  // ---------- COLLECTION GAPS (2 / 4 / 6 ONLY) ----------
  function initGapsControls() {
    const strip = document.getElementById("gaps-pax-strip");
    strip.addEventListener("click", (e) => {
      const btn = e.target.closest(".text-toggle");
      if (!btn) return;
      state.gapsPax = Number(btn.dataset.gapPax);
      strip.querySelectorAll(".text-toggle").forEach((b) => b.classList.toggle("is-active", Number(b.dataset.gapPax) === state.gapsPax));
      renderGaps();
    });
  }

  function renderGaps() {
    const pax = state.gapsPax;
    const sumQty = (fn) => DATA.filter(fn).reduce((s, x) => s + x.qty, 0);

    const dinnerPlates = sumQty((x) => x.cat === "Plates");
    const splatterPlates = sumQty((x) => x.id === 62 || x.id === 63);
    const sidePlates = sumQty((x) => x.cat === "Small plates");
    const mainBowls = sumQty((x) => x.cat === "Bowls");
    const splatterBowls = sumQty((x) => x.id >= 64 && x.id <= 67);
    const smallBowls = sumQty((x) => x.cat === "Small bowls");
    const glasses = sumQty((x) => x.roles.includes("glass"));
    const mugs = sumQty((x) => x.cat === "Mugs" && !x.roles.includes("teapot"));
    const cutlerySets = DATA.filter((x) => x.roles.includes("cutlery-set")).reduce((s, x) => s + (x.unitCapacity || 1), 0);
    const chopstickPairs = DATA.filter((x) => x.roles.includes("chopsticks")).reduce((s, x) => s + (x.unitCapacity || 1), 0);
    const chopstickRests = sumQty((x) => x.cat === "Chopstick rests");
    const platters = sumQty((x) => x.cat === "Serving platters");
    const platterTarget = pax <= 2 ? 1 : 2;

    const metrics = [
      {
        name: "Full-size dinner plates",
        owned: dinnerPlates,
        target: pax,
        note: "4 individual styles (#058–#061); plus " + splatterPlates + " Crow Canyon 8″ flat salad plates (#062–#063).",
      },
      {
        name: "Side & dessert plates",
        owned: sidePlates,
        target: pax,
        note: sidePlates + " pieces across 7 styles (largest pair: 2 fluted oval dishes #055).",
      },
      {
        name: "Main ceramic bowls",
        owned: mainBowls,
        target: pax,
        note: mainBowls + " ceramic bowls (largest matching pairs: 2 rustic #068, 2 pale blue #069); plus " + splatterBowls + " Crow Canyon cereal bowls (#064–#067).",
      },
      {
        name: "Small bowls & dipping dishes",
        owned: smallBowls,
        target: pax,
        note: smallBowls + " pieces across 8 styles (including 3 cream blossom bowls #080).",
      },
      {
        name: "Drinking glasses",
        owned: glasses,
        target: pax,
        note: "2 Ichendorf Milano flower tumblers (#001–#002) + 2 tinted ribbed glasses (#036–#037).",
      },
      {
        name: "Mugs",
        owned: mugs,
        target: pax,
        note: mugs + " mugs across ceramic & enamel (character teapot #041 counted separately).",
      },
      {
        name: "Matched cutlery place settings",
        owned: cutlerySets,
        target: pax,
        note: "3 Sabre Paris Bistrot dessert sets (Ivory #019, Dark Brown #020, Green Fern #082), plus shell fork & knife (#012).",
      },
      {
        name: "Chopstick pairs",
        owned: chopstickPairs,
        target: pax,
        note: "3 Sabre Paris Bistrot pairs (#017, #018, #083) + 3 colourful pairs (#021) = 6 pairs total.",
      },
      {
        name: "Chopstick rests",
        owned: chopstickRests,
        target: pax,
        note: chopstickRests + " pieces (8 matched pairs).",
      },
      {
        name: "Serving platters",
        owned: platters,
        target: platterTarget,
        note: "2 oval platters (#056 floral scalloped, #057 rustic sage).",
      },
    ];

    const barsHtml = metrics
      .map((m) => {
        const pct = Math.min(100, Math.round((m.owned / m.target) * 100));
        const met = m.owned >= m.target;
        return (
          '<div class="gap-bar-row">' +
            '<div class="gap-bar-top"><span class="gap-bar-name">' + esc(m.name) + '</span><span class="gap-bar-nums">' + m.owned + " / " + m.target + "</span></div>" +
            '<div class="gap-track"><div class="gap-fill' + (met ? " is-met" : "") + '" style="width:' + pct + '%"></div></div>' +
            '<div class="gap-bar-note">' + esc(m.note) + "</div>" +
          "</div>"
        );
      })
      .join("");

    const priorityGaps = [];
    if (dinnerPlates < pax) {
      priorityGaps.push("<strong>Dinner plates (short " + (pax - dinnerPlates) + "):</strong> Only 4 full-size plates, all different styles (and #058 appears brushed metal). A cohesive set of " + pax + " neutral 26–27 cm stoneware dinner plates would immediately anchor hosting.");
    } else {
      priorityGaps.push("<strong>Cohesive dinner plates:</strong> You have 4 individual plates (plus 2 Crow Canyon 8″ plates), so " + pax + " guests are covered in mix-and-match — a matched neutral set is optional if you want uniform plating.");
    }
    if (cutlerySets < pax) {
      priorityGaps.push("<strong>Cutlery place settings (short " + (pax - cutlerySets) + "):</strong> You now have 3 matched Sabre Paris Bistrot dessert sets (Ivory, Dark Brown, Green Fern). Adding " + (pax - cutlerySets) + " more Sabre Bistrot set(s) completes a cohesive table of " + pax + ".");
    }
    if (glasses < pax) {
      priorityGaps.push("<strong>Drinking glasses (short " + (pax - glasses) + "):</strong> 4 glasses total (#001, #002, #036, #037). Adding " + (pax - glasses) + " simple everyday water tumblers (or a matching set of 6) makes hosting " + pax + " effortless.");
    }
    if (pax >= 4) {
      priorityGaps.push("<strong>Matched bowl set:</strong> You have 12 bowls total (8 ceramic + 4 Crow Canyon cereal bowls), but the largest matching ceramic set is 2 (#068 or #069). Consider 4–6 matching rice/noodle bowls if you host Asian family-style meals often.");
    }

    const verifyItems = DATA.filter((x) => x.verifyNote);

    document.getElementById("gaps-container").innerHTML =
      '<div class="gaps-bars">' + barsHtml + "</div>" +
      '<div class="gaps-editorial">' +
        '<div class="gaps-section"><h3>Already Strong</h3><ul>' +
          "<li><strong>Chopsticks &amp; rests:</strong> 6 chopstick pairs (3 Sabre Paris Bistrot + 3 colourful pairs) and 16 rests (8 pairs) — fully ready for 2, 4, or 6 guests.</li>" +
          "<li><strong>Mugs &amp; tea vessels:</strong> 12 mugs plus 5 cups and 1 character teapot (#041) easily cover coffee, tea, and brunch for 6.</li>" +
          "<li><strong>Small bowls &amp; side plates:</strong> 10 dipping/small bowls and 8 side/dessert plates give generous variety for banchan, desserts, and sharing plates.</li>" +
          "<li><strong>Splatter enamel family:</strong> 10 Crow Canyon Home pieces create an instant, cohesive casual tablescape for 2 to 4.</li>" +
        "</ul></div>" +
        '<div class="gaps-section"><h3>Priority Gaps for Hosting ' + pax + "</h3><ul>" +
          priorityGaps.map((g) => "<li>" + g + "</li>").join("") +
        "</ul></div>" +
        '<div class="gaps-section"><h3>Missing Table &amp; Serving Essentials</h3><ul>' +
          "<li><strong>Large sharing / salad bowl:</strong> No deep communal serving bowl currently catalogued.</li>" +
          "<li><strong>Water carafe or pitcher:</strong> Helpful alongside your tumblers for table service.</li>" +
          "<li><strong>Everyday functional teapot:</strong> #041 is a novelty character teapot; a clean ceramic or glass everyday pot would pair well with your stoneware cups.</li>" +
          "<li><strong>Serving utensils:</strong> Serving spoons, tongs, soup ladle, and rice paddle.</li>" +
          "<li><strong>Table linens &amp; condiments:</strong> Salt &amp; pepper vessels, soy/oil cruets, trivets, coasters, and cloth napkins.</li>" +
        "</ul></div>" +
        '<div class="gaps-section"><h3>Items to Review (' + verifyItems.length + ")</h3><ul>" +
          verifyItems
            .map((it) => "<li><strong>" + padId(it.id) + " " + esc(it.name) + ":</strong> <span>" + esc(it.verifyNote) + "</span></li>")
            .join("") +
        "</ul></div>" +
      "</div>";
  }

  // ---------- INDEX (FULL LIST) & CSV ----------
  function initIndexControls() {
    const catSel = document.getElementById("index-cat");
    catSel.innerHTML = '<option value="All">All categories</option>' + CAT_ORDER.map((c) => '<option value="' + esc(c) + '">' + esc(c) + "</option>").join("");
    const matSel = document.getElementById("index-mat");
    matSel.innerHTML = '<option value="All">All materials</option>' + MAT_ORDER.map((m) => '<option value="' + esc(m) + '">' + esc(m) + "</option>").join("");

    document.getElementById("index-search").addEventListener("input", (e) => {
      state.indexSearch = e.target.value.trim().toLowerCase();
      renderIndex();
    });
    catSel.addEventListener("change", (e) => {
      state.indexCat = e.target.value;
      renderIndex();
    });
    matSel.addEventListener("change", (e) => {
      state.indexMat = e.target.value;
      renderIndex();
    });

    document.getElementById("export-csv-btn").addEventListener("click", () => {
      const headers = ["id", "brand", "name", "category", "material", "material_detail", "qty", "description", "to_confirm"];
      const csvEsc = (v) => '"' + String(v ?? "").replace(/"/g, '""') + '"';
      const rows = [
        headers.join(","),
        ...DATA.map((x) =>
          [x.id, x.brand, x.name, x.cat, x.material, x.materialNote, x.qty, x.desc, x.verifyNote].map(csvEsc).join(",")
        ),
      ];
      const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "homeware-inventory.csv";
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }

  function renderIndex() {
    const q = state.indexSearch;
    const list = DATA.filter((it) => {
      if (state.indexCat !== "All" && it.cat !== state.indexCat) return false;
      if (state.indexMat !== "All" && it.material !== state.indexMat) return false;
      if (q) {
        const hay = (it.name + " " + it.brand + " " + it.cat + " " + it.material + " " + (it.origin || "") + " " + it.desc + " " + it.verifyNote + " " + it.id).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const tbody = document.getElementById("index-tbody");
    tbody.innerHTML = list
      .map((it) =>
        '<tr data-id="' + it.id + '">' +
          '<td><img class="index-thumb" src="' + esc(it.img) + '" alt="" loading="lazy" /></td>' +
          '<td class="muted-cell">' + padId(it.id) + "</td>" +
          "<td>" + esc(it.name) + "</td>" +
          '<td class="muted-cell">' + esc(it.brand || "—") + "</td>" +
          '<td class="muted-cell">' + esc(it.cat) + "</td>" +
          '<td class="muted-cell">' + esc(it.material) + "</td>" +
          '<td class="num">' + it.qty + "</td>" +
          '<td class="muted-cell">' + esc(it.desc) + (it.verifyNote ? " — " + esc(it.verifyNote) : "") + "</td>" +
        "</tr>"
      )
      .join("");

    tbody.onclick = (e) => {
      const tr = e.target.closest("tr");
      if (!tr) return;
      openModal(Number(tr.dataset.id), list.map((x) => x.id));
    };
  }

  // ---------- INIT ----------
  initCollectionControls();
  initMixControls();
  initSetsControls();
  initGapsControls();
  initIndexControls();
  renderCollection();
})();
