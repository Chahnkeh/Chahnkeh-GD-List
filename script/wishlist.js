const STORAGE_KEY = "chahnkeh-wishlist-beaten";

function loadBeaten() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
        return {};
    }
}

function saveBeaten(map) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

function escapeHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

document.addEventListener("DOMContentLoaded", () => {
    if (document.body.getAttribute("data-page") !== "wishlist") return;
    initWishlist();
});

async function initWishlist() {
    const listEl = document.getElementById("ranking-list");
    const preview = document.getElementById("preview-content");
    const searchInput = document.getElementById("level-search");
    const status = document.getElementById("results-status");

    const res = await fetch("../data/_wishlist.json");
    if (!res.ok) {
        preview.innerHTML = `<p class="preview-empty">Could not load wishlist index.</p>`;
        return;
    }
    const categories = await res.json();

    let activeId = null;
    let activeLevels = [];
    let query = "";

    function renderCategories() {
        listEl.innerHTML = "";
        categories.forEach((cat) => {
            const li = document.createElement("li");
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "ranking-item";
            if (cat.id === activeId) btn.setAttribute("aria-current", "true");
            btn.innerHTML = `<span class="level-name">${escapeHTML(cat.name)}</span>`;
            btn.addEventListener("click", () => selectCategory(cat, btn));
            li.appendChild(btn);
            listEl.appendChild(li);
        });
    }

    async function selectCategory(cat, btn) {
        activeId = cat.id;
        listEl.querySelectorAll("[aria-current]").forEach((el) => el.removeAttribute("aria-current"));
        btn.setAttribute("aria-current", "true");

        const r = await fetch(`../data/${cat.file}`);
        activeLevels = r.ok ? await r.json() : [];
        renderChecklist(cat.name);
    }

    function renderChecklist(title) {
        const beaten = loadBeaten();
        const needle = query.trim().toLowerCase();
        const filtered = activeLevels.filter((lv) => {
            if (!needle) return true;
            return String(lv.name).toLowerCase().includes(needle)
                || String(lv.id).includes(needle);
        });

        const doneCount = activeLevels.filter((lv) => beaten[String(lv.id)]).length;

        const items = filtered.map((lv) => {
            const id = String(lv.id);
            const done = !!beaten[id];
            const href = lv.video
                ? escapeHTML(lv.video)
                : `https://aredl.net/list/${encodeURIComponent(id)}`;
            return `
              <li class="wishlist-item${done ? " is-done" : ""}">
                <input class="wishlist-check" type="checkbox" data-id="${escapeHTML(id)}"
                       ${done ? "checked" : ""} aria-label="Beaten ${escapeHTML(lv.name)}">
                <div class="wishlist-text">
                  <a class="wishlist-name" href="${href}" target="_blank" rel="noopener noreferrer">
                    ${escapeHTML(lv.name)}
                  </a>
                  <span class="wishlist-id">${escapeHTML(id)}</span>
                </div>
              </li>`;
        }).join("");

        preview.innerHTML = `
          <div class="wishlist-panel">
            <div class="wishlist-header">
              <h2>${escapeHTML(title)}</h2>
              <span class="wishlist-progress">${doneCount} / ${activeLevels.length} beaten</span>
            </div>
            <ul class="wishlist-items">${items || `<li class="list-empty">No levels match.</li>`}</ul>
          </div>`;

        preview.querySelectorAll(".wishlist-check").forEach((box) => {
            box.addEventListener("change", () => {
                const map = loadBeaten();
                if (box.checked) map[box.dataset.id] = true;
                else delete map[box.dataset.id];
                saveBeaten(map);
                renderChecklist(title);
            });
        });

        if (status) {
            status.textContent = needle
                ? `Showing ${filtered.length} of ${activeLevels.length}`
                : "";
        }
    }

    if (searchInput) {
        searchInput.addEventListener("input", (e) => {
            query = e.target.value;
            if (activeId) {
                const cat = categories.find((c) => c.id === activeId);
                if (cat) renderChecklist(cat.name);
            }
        });
    }

    renderCategories();
}