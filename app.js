// Made by Farbod Yekta.
(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const views = {
    home: { title: "Home" },
    books: { title: "Books", description: "Practical field manuals, illustrated classics, and thoughtfully curated digital editions.", category: "books" },
    apps: { title: "Apps", description: "Professional apps and developer tools from ClayFolks.", category: "apps" },
    persian: { title: "Persian Classics", description: "Bilingual English and Persian collector's editions.", category: "persian" },
    all: { title: "All Products", description: "The complete collection of books, digital editions, and professional apps." },
    flagship: { title: "Flagship Field Manuals", description: "Our featured collection of practical manuals and illustrated guides.", category: "flagship", parent: "books" },
    "new-books": { title: "New Releases", description: "Newly added illustrated collector editions, engineering, architecture, esoteric sciences, and bundles.", category: "new-books", parent: "books" }
  };
  const shelves = [
    { key: "flagship", eyebrow: "The signature collection", title: "Flagship Field Manuals" },
    { key: "new-books", eyebrow: "Just arrived", title: "New Releases — Illustrated Collector Series & Bundles" },
    { key: "persian", eyebrow: "Timeless literature", title: "Persian Classics Collector's Editions" },
    { key: "apps", eyebrow: "Tools for everyday work", title: "ClayFolks Pro Apps & Developer Tools" }
  ];
  let products = [], collections = {}, byId = new Map();
  let view = "home", filter = "any", query = "", sort = "featured", ready = false;
  const search = $("#search");

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function external(cls, p) {
    const a = el("a", cls);
    a.href = p.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }
  function cover(p, cls = "cover", eager = false) {
    const a = external(cls, p);
    a.setAttribute("aria-label", p.title + (p.app ? " — open the live app (opens in a new tab)" : " — view on Payhip (opens in a new tab)"));
    const img = el("img");
    img.src = p.image;
    img.alt = p.title;
    img.width = 750;
    img.height = 750;
    img.loading = "lazy"; if (eager) { img.loading = "eager"; img.fetchPriority = "high"; }
    img.decoding = "async";
    img.addEventListener("error", () => {
      const original = p.image.includes("https://pe56d.s3.amazonaws.com/")
        ? p.image.slice(p.image.lastIndexOf("https://pe56d.s3.amazonaws.com/")) : "";
      if (original && img.src !== original) img.src = original;
    }, { once: true });
    a.append(img);
    return a;
  }
  function card(p) {
    const article = el("article", "card");
    article.dataset.id = p.id;
    article.append(cover(p));
    const body = el("div", "card-body");
    const meta = el("div", "card-meta");
    const kind = p.categories.includes("apps") ? "ClayFolks Apps"
      : p.categories.includes("persian") ? "Persian Classics"
      : p.categories.includes("new-books") ? "New Release"
      : p.categories.includes("flagship") ? "Field Manual" : "Books & Editions";
    meta.append(el("span", "kind", kind), el("span", "price", p.price));
    const h = el("h3");
    const title = external("", p);
    title.textContent = p.title;
    title.title = p.title;
    h.append(title);
    const buy = external("buy", p);
    buy.append(el("span", "", p.app ? "Open Live App" : "Buy on Payhip"), el("span", "", "→"));
    buy.setAttribute("aria-label", p.app ? "Open " + p.title + " (opens in a new tab)" : "Buy " + p.title + " on Payhip (opens in a new tab)");
    body.append(meta, h, buy);
    if (p.kofiUrl || p.liveUrl) {
      const extra = el("div", "card-extra-links");
      [[p.kofiUrl, "Buy on Ko-fi"], [p.liveUrl, "Open Live App"]].forEach(([href, label]) => {
        if (!href) return;
        const link = external("card-extra-link", { url: href });
        link.textContent = label;
        link.setAttribute("aria-label", label + " — " + p.title + " (opens in a new tab)");
        extra.append(link);
      });
      body.append(extra);
    }
    article.append(body);
    return article;
  }
  function normalize(s) {
    return s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }
  function matches(p, q) {
    if (!q) return true;
    const labels = p.categories.map(c => ({
      flagship: "flagship field manuals", "new-books": "new releases",
      persian: "persian classics", books: "books", apps: "apps developer tools clayfolks"
    }[c] || c)).join(" ");
    const haystack = normalize(p.title + " " + labels);
    return normalize(q).split(/\s+/).filter(Boolean).every(term => haystack.includes(term));
  }
  function route() {
    const key = location.hash.slice(1);
    return Object.prototype.hasOwnProperty.call(views, key) ? key : "home";
  }
  function buildHome() {
    const heroIds = ["OrjH2", "uaA0E", "pgTIe"];
    $("#hero-art").replaceChildren(...heroIds.map(id => byId.get(id)).filter(Boolean).map(p => cover(p, "hero-cover", true)));
    const fragment = document.createDocumentFragment();
    shelves.forEach(s => {
      const section = el("section", "shelf");
      section.setAttribute("aria-labelledby", "shelf-" + s.key);
      const head = el("div", "shelf-head");
      const heading = el("div");
      const h = el("h2", "", s.title);
      h.id = "shelf-" + s.key;
      heading.append(el("p", "eyebrow", s.eyebrow), h);
      const actions = el("div", "shelf-actions");
      const all = el("a", "view-all", "View All →");
      all.href = "#" + s.key;
      all.dataset.view = s.key;
      all.setAttribute("aria-label", "View all " + s.title);
      const arrows = el("div", "arrows");
      const prev = el("button", "arrow", "‹");
      const next = el("button", "arrow", "›");
      prev.type = next.type = "button";
      prev.setAttribute("aria-label", "Previous: " + s.title);
      next.setAttribute("aria-label", "Next: " + s.title);
      arrows.append(prev, next);
      actions.append(all, arrows);
      head.append(heading, actions);
      const track = el("div", "track");
      track.id = "track-" + s.key;
      track.tabIndex = 0;
      track.setAttribute("role", "region");
      track.setAttribute("aria-label", s.title);
      prev.setAttribute("aria-controls", track.id);
      next.setAttribute("aria-controls", track.id);
      track.append(...collections[s.key].map(id => card(byId.get(id))));
      const update = () => {
        prev.disabled = track.scrollLeft <= 2;
        next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
      };
      const move = direction => {
        const first = track.firstElementChild;
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        const step = first ? first.getBoundingClientRect().width + gap : track.clientWidth;
        const count = Math.max(1, Math.floor(track.clientWidth / step));
        track.scrollBy({ left: direction * step * count, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      };
      prev.addEventListener("click", () => move(-1));
      next.addEventListener("click", () => move(1));
      track.addEventListener("scroll", update, { passive: true });
      new ResizeObserver(update).observe(track);
      section.append(head, track);
      fragment.append(section);
    });
    $("#sliders").replaceChildren(fragment);
  }
  function filterOptions() {
    const base = views[view].category;
    if (view === "apps") return [["any", "All Apps"], ["single", "Individual Apps & Tools"], ["bundle", "Bundles & Passes"]];
    if (view === "all") return [["any", "All Products"], ["books", "Books"], ["apps", "Apps"], ["flagship", "Flagship Manuals"], ["new-books", "New Releases"], ["persian", "Persian Classics"]];
    if (view === "books") return [["any", "All Books"], ["flagship", "Flagship Manuals"], ["new-books", "New Releases"], ["persian", "Persian Classics"]];
    return [["any", base === "persian" ? "All Persian Classics" : "All in this collection"]];
  }
  function renderFilters() {
    const options = filterOptions();
    $("#filters").replaceChildren(...options.map(([key, label]) => {
      const b = el("button", "filter", label);
      b.type = "button";
      b.setAttribute("aria-pressed", String(filter === key));
      b.addEventListener("click", () => { filter = key; renderFilters(); renderGrid(); });
      return b;
    }));
  }
  function renderGrid() {
    const category = views[view].category;
    let list = products.filter(p => !category || p.categories.includes(category));
    if (view === "persian" || view === "flagship" || view === "new-books" || view === "apps") {
      list = collections[view].map(id => byId.get(id));
    }
    list = list.filter(p => {
      if (!matches(p, query)) return false;
      if (filter === "any") return true;
      const bundle = !p.app && /bundle|all-access pass/i.test(p.title);
      if (filter === "bundle") return bundle;
      if (filter === "single") return !bundle;
      return p.categories.includes(filter);
    });
    const price = p => p.sortPrice || parseFloat(p.price.replace(/[^\d.]/g, "")) || 0;
    if (sort === "price-asc") list.sort((a, b) => price(a) - price(b));
    if (sort === "price-desc") list.sort((a, b) => price(b) - price(a));
    if (sort === "title") list.sort((a, b) => a.title.localeCompare(b.title));
    $("#grid").replaceChildren(...list.map(card));
    $("#result-count").textContent = list.length + (list.length === 1 ? " product" : " products");
    $("#empty").hidden = list.length !== 0;
  }
  function render() {
    if (!ready) return;
    const home = view === "home";
    $("#home-view").hidden = !home;
    $("#catalog-view").hidden = home;
    const active = views[view].parent || view;
    $$(".main-nav [data-view]").forEach(a => {
      const on = a.dataset.view === active;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    document.title = (home ? "" : views[view].title + " — ") + (home ? "Steady Pages Studio \u2014 Illustrated Engineering, Architecture & Persian Books, Fitness Guides & Pro Apps" : "Steady Pages Studio");
    if (!home) {
      $("#catalog-title").textContent = query && view === "all" ? "Search Results" : views[view].title;
      $("#catalog-description").textContent = query ? "Showing matches for “" + query + "”." : views[view].description;
      renderFilters();
      renderGrid();
    }
  }
  function navigate(next, replace = false) {
    view = next;
    const hash = "#" + next;
    if (location.hash !== hash) history[replace ? "replaceState" : "pushState"](null, "", hash);
    render();
  }
  document.addEventListener("click", e => {
    const skip = e.target.closest(".skip-link");
    if (skip) { e.preventDefault(); $("#main").focus(); return; }
    const a = e.target.closest("a[data-view]");
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    query = ""; search.value = ""; filter = "any"; sort = "featured"; $("#sort").value = sort;
    navigate(a.dataset.view);
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  function onHistory() {
    view = route();
    query = ""; search.value = ""; filter = "any";
    render();
  }
  window.addEventListener("popstate", onHistory);
  window.addEventListener("hashchange", onHistory);
  search.addEventListener("input", () => {
    query = search.value.trim();
    if (view === "home" && query) {
      filter = "any";
      navigate("all");
      window.scrollTo({ top: 0, behavior: "instant" });
    } else render();
  });
  $("#sort").addEventListener("change", e => { sort = e.target.value; renderGrid(); });
  $("#clear").addEventListener("click", () => {
    query = ""; search.value = ""; filter = "any";
    render();
    search.focus();
  });
  document.addEventListener("keydown", e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if (e.key === "/" && !typing) { e.preventDefault(); search.focus(); }
    if (e.key === "Escape" && document.activeElement === search && search.value) {
      search.value = ""; query = ""; render();
    }
  });
  $("#main").tabIndex = -1;
  $("#sliders").append(el("p", "loading", "Loading the collection…"));
  fetch("./data/catalog.json?v=20261231c", { cache: "no-cache" })
    .then(r => { if (!r.ok) throw new Error("Catalog request failed"); return r.json(); })
    .then(data => {
      products = data.products;
      collections = data.collections;
      byId = new Map(products.map(p => [p.id, p]));
      ready = true;
      view = route();
      if (query && view === "home") view = "all";
      buildHome();
      render();
    })
    .catch(() => {
      const box = el("div", "empty");
      box.append(el("h2", "", "The collection could not be loaded"));
      const p = el("p");
      const a = el("a", "", "Browse Steady Pages Studio on Payhip");
      a.href = "https://payhip.com/SteadyPagesStudio";
      a.target = "_blank"; a.rel = "noopener noreferrer";
      p.append(a); box.append(p);
      $("#home-view").hidden = false;
      $("#catalog-view").hidden = true;
      $("#sliders").replaceChildren(box);
    });
})();
