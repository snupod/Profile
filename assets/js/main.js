/* ==========================================================================
   Snupod Portfolio — main.js
   --------------------------------------------------------------------------
   Data proyek ada di assets/data/projects.json.
   Repositori GitHub diambil dari akun GITHUB_USER di bawah.
   Link kontak ada di array LINKS di bawah.
   ========================================================================== */

const LINKS = [
  { label: "Email", value: "hello@snupod.dev", url: "mailto:hello@snupod.dev" },
  // Isi url dengan tautan asli, mis. "https://github.com/username".
  // Baris tanpa url tidak akan ditampilkan (tidak ada placeholder "#").
  { label: "GitHub", value: "@snupod", url: "https://github.com/snupod" },
  { label: "LinkedIn", value: "in/snupod", url: "" },
  { label: "Instagram", value: "@snupod.build", url: "" },
];

// Repositori GitHub yang ikut ditampilkan di halaman Proyek.
const GITHUB_USER = "snupod";
// Infinity = tampilkan semua repo publik (API mengembalikan maks. 100 per halaman).
const GITHUB_REPO_LIMIT = Infinity;
// Hasil GitHub disimpan sebentar di browser supaya rate limit tidak cepat habis.
const GITHUB_CACHE_KEY = `snupod:github:${GITHUB_USER}:v2`;
const GITHUB_CACHE_TTL = 60 * 60 * 1000; // 1 jam

/* ==========================================================================
   Referensi DOM
   ========================================================================== */

const projectGrid = document.getElementById("project-grid");
const homeProjects = document.getElementById("home-projects");
const filterWrap = document.getElementById("project-filters");
const projectCount = document.getElementById("project-count");
const techMarquee = document.getElementById("tech-marquee");
const linkList = document.getElementById("link-list");
const yearEl = document.getElementById("year");

const modal = document.getElementById("project-modal");
const modalMeta = document.getElementById("modal-meta");
const modalTitle = document.getElementById("modal-title");
const modalDesc = document.getElementById("modal-desc");
const modalTags = document.getElementById("modal-tags");
const modalLangs = document.getElementById("modal-langs");
const modalLangsBar = document.getElementById("modal-langs-bar");
const modalLangsLegend = document.getElementById("modal-langs-legend");
const modalLink = document.getElementById("modal-link");
const modalLinkLabel = document.getElementById("modal-link-label");
const modalRepo = document.getElementById("modal-repo");
const modalNote = document.getElementById("modal-note");
const modalMono = document.getElementById("modal-mono");
const modalClose = modal ? modal.querySelector(".modal-close") : null;

/* ==========================================================================
   State & kemampuan perangkat
   ========================================================================== */

let projects = [];
let activeFilter = "Semua";

const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const pad = (value) => String(value).padStart(2, "0");
const isExternal = (url) => /^https?:\/\//.test(url || "");

/* ==========================================================================
   Link kontak
   ========================================================================== */

const visibleLinks = LINKS.filter((link) => link.url && link.url !== "#");

if (linkList) {
  linkList.innerHTML = visibleLinks
    .map((link) => {
      const external = isExternal(link.url);

      return `
        <a
          class="link-row reveal"
          href="${link.url}"
          ${external ? 'target="_blank" rel="noopener noreferrer"' : ""}
        >
          <span class="link-label">${link.label}</span>
          <span class="link-value">${link.value}</span>
          <span class="link-arrow" aria-hidden="true">&rarr;</span>
        </a>
      `;
    })
    .join("");

  linkList.hidden = visibleLinks.length === 0;
}

if (yearEl) yearEl.textContent = String(new Date().getFullYear());

/* ==========================================================================
   Proyek: muat data, filter, render
   ========================================================================== */

async function loadProjects() {
  if (!projectGrid && !homeProjects) return;

  try {
    const [response, githubProjects] = await Promise.all([
      fetch(new URL("../data/projects.json", import.meta.url)),
      loadGithubProjects(),
    ]);

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();

    projects = [...data, ...githubProjects].map((project, index) => ({
      ...project,
      number: index + 1,
    }));

    renderTechMarquee(projects);

    if (projectGrid) {
      renderFilters();
      renderProjects(projects);
      openProjectFromQuery();
    }

    if (homeProjects) renderHomeProjects(projects.slice(0, 4));
  } catch (error) {
    if (projectCount) projectCount.textContent = "00";
    if (projectGrid) {
      projectGrid.innerHTML = `<p class="project-empty">Data proyek tidak bisa dimuat. Jalankan lewat server lokal &mdash; lihat README.md.</p>`;
    }
    if (homeProjects) {
      homeProjects.innerHTML = `<p class="project-empty">Data proyek tidak bisa dimuat.</p>`;
    }
    console.error("Gagal memuat projects.json:", error);
  }
}

// Ambil repositori publik dari GitHub API dan ubah ke format proyek.
// Kalau API gagal (offline / kena rate limit), halaman tetap jalan dengan projects.json.
async function loadGithubProjects() {
  if (!projectGrid && !homeProjects) return [];

  // Pakai cache dulu kalau masih segar.
  const cached = readGithubCache();
  if (cached) return cached;

  try {
    const response = await fetch(
      `https://api.github.com/users/${GITHUB_USER}/repos?sort=pushed&per_page=100`
    );
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const repos = await response.json();

    const selected = repos
      // Repo privat tidak boleh tampil / punya tautan.
      .filter((repo) => !repo.private && repo.visibility !== "private")
      .filter((repo) => !repo.fork && !repo.archived)
      // Repo profil (nama = username) hanya berisi README profil, bukan proyek.
      .filter((repo) => repo.name.toLowerCase() !== GITHUB_USER.toLowerCase())
      .slice(0, GITHUB_REPO_LIMIT);

    const withLanguages = await Promise.all(
      selected.map(async (repo) => ({ repo, langs: await fetchRepoLanguages(repo) }))
    );

    const mapped = withLanguages.map(({ repo, langs }) => {
      const year = repo.pushed_at ? String(new Date(repo.pushed_at).getFullYear()) : "";
      const langTags = langs.slice(0, 3).map((lang) => `${lang.name} ${lang.percent}%`);
      const tags = [...new Set([...langTags, ...(repo.topics || [])])].slice(0, 5);
      const isPublic = !repo.private;

      return {
        id: `github-${repo.name.toLowerCase()}`,
        title: repo.name,
        year,
        category: "GitHub",
        monogram: repo.name.charAt(0).toUpperCase(),
        featured: false,
        description: repo.description || "",
        details: repo.description || "Repositori publik di GitHub.",
        tags,
        topics: repo.topics || [],
        tech: [...new Set([...langs.map((lang) => lang.name), ...(repo.topics || [])])],
        langs,
        stars: repo.stargazers_count || 0,
        url: isPublic ? repo.homepage || repo.html_url : "",
        linkLabel: repo.homepage ? "Buka Aplikasi" : "Buka Repositori",
        repo: isPublic ? repo.html_url : "",
      };
    });

    writeGithubCache(mapped);
    return mapped;
  } catch (error) {
    console.warn("Gagal memuat repositori GitHub:", error);
    return [];
  }
}

// Rincian bahasa sebuah repo (bytes per bahasa) → persentase.
async function fetchRepoLanguages(repo) {
  try {
    const response = await fetch(repo.languages_url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const total = Object.values(data).reduce((sum, bytes) => sum + bytes, 0);
    if (!total) return [];

    const langs = Object.entries(data)
      .map(([name, bytes]) => ({ name, percent: Math.round((bytes / total) * 100) }))
      .filter((lang) => lang.percent > 0)
      .sort((a, b) => b.percent - a.percent);

    // Rapikan pembulatan supaya totalnya tetap 100%.
    const diff = 100 - langs.reduce((sum, lang) => sum + lang.percent, 0);
    if (langs.length && diff) langs[0].percent += diff;

    return langs;
  } catch (error) {
    console.warn(`Gagal memuat bahasa ${repo.name}:`, error);
    return [];
  }
}

// Cache kecil di localStorage supaya GitHub API tidak dipanggil tiap buka halaman.
function readGithubCache() {
  try {
    const raw = localStorage.getItem(GITHUB_CACHE_KEY);
    if (!raw) return null;

    const cached = JSON.parse(raw);
    const stale = !cached || Date.now() - cached.time > GITHUB_CACHE_TTL;

    if (stale || !Array.isArray(cached.projects)) {
      localStorage.removeItem(GITHUB_CACHE_KEY);
      return null;
    }

    return cached.projects;
  } catch (error) {
    return null;
  }
}

function writeGithubCache(list) {
  try {
    localStorage.setItem(GITHUB_CACHE_KEY, JSON.stringify({ time: Date.now(), projects: list }));
  } catch (error) {
    // localStorage penuh atau diblokir: abaikan, data tetap tampil.
  }
}

// Isi marquee teknologi dari tag unik projects.json.
function renderTechMarquee(list) {
  if (!techMarquee) return;

  const techs = [...new Set(list.flatMap((project) => project.tech || project.tags || []))];
  if (techs.length < 2) return;

  // Ulangi daftar kalau masih pendek, supaya marquee tidak bolong di layar lebar.
  const sequence = techs.length < 12 ? [...techs, ...techs] : techs;

  const group = sequence
    .map(
      (tech, index) =>
        `<span${index % 2 ? ' class="is-outline"' : ""}>${tech}</span><span class="star" aria-hidden="true">&#10022;</span>`
    )
    .join("");

  techMarquee.innerHTML = `
    <div class="marquee-group">${group}</div>
    <div class="marquee-group" aria-hidden="true">${group}</div>
  `;
}

function renderHomeProjects(list) {
  if (!homeProjects) return;

  if (!list.length) {
    homeProjects.innerHTML = `<p class="project-empty">Belum ada proyek untuk ditampilkan.</p>`;
    return;
  }

  homeProjects.innerHTML = list
    .map(
      (project, index) => `
        <article class="project-card reveal ${index === 0 ? "is-featured" : ""}" style="--delay: ${index % 3}">
          <div class="project-inner tilt">
            <span class="project-glow" aria-hidden="true"></span>
            ${coverTemplate(project)}

            <div class="project-body">
              <div class="project-top">
                <span class="project-index">${pad(project.number)}</span>
                <span class="project-year">${project.year || ""}</span>
                <span class="project-arrow" aria-hidden="true">&nearr;</span>
              </div>
              <h3 class="project-title">${project.title}</h3>
              <p class="project-desc">${project.description || ""}</p>
              <ul class="project-tags" aria-label="Teknologi yang dipakai">
                ${(project.tags || []).map((tag) => `<li>${tag}</li>`).join("")}
              </ul>
              ${languageBarTemplate(project)}
            </div>

            <a
              class="project-open"
              href="proyek?project=${encodeURIComponent(project.id)}"
              aria-label="Lihat detail ${project.title}"
            ></a>
          </div>
        </article>
      `
    )
    .join("");

  initTilt(homeProjects);
  observeReveals(homeProjects);
}

function openProjectFromQuery() {
  const id = new URLSearchParams(window.location.search).get("project");
  if (!id) return;

  const project = projects.find((item) => item.id === id);
  if (!project) return;

  window.setTimeout(() => openModal(project), 400);
}

function renderFilters() {
  if (!filterWrap) return;

  const categories = ["Semua", ...new Set(projects.map((project) => project.category).filter(Boolean))];

  filterWrap.innerHTML = categories
    .map((category) => {
      const active = category === activeFilter;
      return `
        <button
          type="button"
          class="filter-chip ${active ? "is-active" : ""}"
          data-filter="${category}"
          aria-pressed="${active}"
        >${category}</button>
      `;
    })
    .join("");
}

function coverTemplate(project) {
  const cover = (project.number - 1) % 4;

  return `
    <span class="project-cover cover-${cover}" aria-hidden="true">
      <span class="cover-orb"></span>
      <span class="cover-ring"></span>
      <span class="cover-mono">${project.monogram || project.title.charAt(0)}</span>
      <span class="cover-meta">${project.category || "Web Application"}${project.stars ? ` &middot; &#9733; ${project.stars}` : ""}</span>
    </span>
  `;
}

// Bar komposisi bahasa (mirip GitHub) untuk kartu proyek.
function languageBarTemplate(project) {
  const all = project.langs || [];
  const langs = all.slice(0, 5);
  if (!langs.length) return "";

  const label = all.map((lang) => `${lang.name} ${lang.percent}%`).join(", ");
  const rest = all.length - langs.length;

  return `
    <div class="project-langs" aria-label="Komposisi bahasa: ${label}">
      <span class="project-langs-bar" aria-hidden="true">
        ${langs.map((lang) => `<span style="width: ${lang.percent}%"></span>`).join("")}
      </span>
      <span class="project-langs-label" aria-hidden="true">${rest ? `+${rest} lainnya` : `${all.length} bahasa`}</span>
    </div>
  `;
}

function renderProjects(list, animate = false) {
  if (!projectGrid) return;

  if (!list.length) {
    projectGrid.innerHTML = `<p class="project-empty">Belum ada proyek untuk ditampilkan.</p>`;
    if (projectCount) projectCount.textContent = "00";
    return;
  }

  projectGrid.innerHTML = list
    .map((project, index) => {
      const cardClass = animate ? "project-card card-pop" : "project-card reveal";
      const cardStyle = animate ? `--i: ${index}` : `--delay: ${index % 2}`;

      return `
        <article class="${cardClass} ${project.featured ? "is-featured" : ""}" style="${cardStyle}">
          <div class="project-inner tilt">
            <span class="project-glow" aria-hidden="true"></span>
            ${coverTemplate(project)}

            <div class="project-body">
              <div class="project-top">
                <span class="project-index">${pad(project.number)}</span>
                <span class="project-year">${project.year || ""}</span>
                <span class="project-arrow" aria-hidden="true">&nearr;</span>
              </div>
              <h3 class="project-title">${project.title}</h3>
              <p class="project-desc">${project.description || ""}</p>
              <ul class="project-tags" aria-label="Teknologi yang dipakai">
                ${(project.tags || []).map((tag) => `<li>${tag}</li>`).join("")}
              </ul>
              ${languageBarTemplate(project)}
            </div>
            <button
              type="button"
              class="project-open"
              data-project-id="${project.id}"
              aria-label="Lihat detail ${project.title}"
            ></button>
          </div>
        </article>
      `;
    })
    .join("");

  if (projectCount) projectCount.textContent = pad(list.length);

  initTilt(projectGrid);

  if (!animate) observeReveals(projectGrid);
}

if (filterWrap) {
  filterWrap.addEventListener("click", (event) => {
    const chip = event.target.closest(".filter-chip");
    if (!chip) return;

    activeFilter = chip.dataset.filter;

    filterWrap.querySelectorAll(".filter-chip").forEach((button) => {
      const active = button === chip;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    const filtered =
      activeFilter === "Semua"
        ? projects
        : projects.filter((project) => project.category === activeFilter);

    renderProjects(filtered, true);
  });
}

/* ==========================================================================
   Efek 3D: kartu miring mengikuti kursor
   ========================================================================== */

function initTilt(root = document) {
  if (!canHover || reducedMotion) return;

  const MAX_TILT = 6; // derajat

  root.querySelectorAll(".tilt").forEach((el) => {
    if (el.dataset.tiltReady) return;
    el.dataset.tiltReady = "true";

    el.addEventListener("pointermove", (event) => {
      const rect = el.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;

      el.style.setProperty("--ry", `${(px - 0.5) * MAX_TILT * 2}deg`);
      el.style.setProperty("--rx", `${(0.5 - py) * MAX_TILT * 2}deg`);
      el.style.setProperty("--mx", `${px * 100}%`);
      el.style.setProperty("--my", `${py * 100}%`);
      el.classList.add("is-tilting");
    });

    el.addEventListener("pointerleave", () => {
      el.classList.remove("is-tilting");
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
    });
  });
}

/* ==========================================================================
   Reveal saat masuk viewport
   ========================================================================== */

let revealObserver = null;

function observeReveals(root = document) {
  const elements = root.querySelectorAll(".reveal:not(.in-view)");
  if (!elements.length) return;

  if (!("IntersectionObserver" in window) || reducedMotion) {
    elements.forEach((element) => element.classList.add("in-view"));
    return;
  }

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in-view");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );
  }

  elements.forEach((element) => revealObserver.observe(element));
}

/* ==========================================================================
   Modal detail proyek
   ========================================================================== */

let lastFocused = null;
let closeTimer = null;

function renderModalLanguages(langs) {
  if (!modalLangs || !modalLangsBar || !modalLangsLegend) return;

  if (!langs.length) {
    modalLangs.hidden = true;
    return;
  }

  modalLangs.hidden = false;

  modalLangsBar.innerHTML = langs
    .map((lang) => `<span style="width: ${lang.percent}%"></span>`)
    .join("");

  const shown = langs.slice(0, 5);
  const rest = langs.length - shown.length;

  modalLangsLegend.innerHTML =
    shown
      .map(
        (lang) =>
          `<li><span class="lang-dot" aria-hidden="true"></span>${lang.name} <em>${lang.percent}%</em></li>`
      )
      .join("") + (rest ? `<li class="lang-more">+${rest} lainnya</li>` : "");
}

function openModal(project) {
  if (!modal) return;

  clearTimeout(closeTimer);
  lastFocused = document.activeElement;

  modalMeta.textContent = `${project.category || "Proyek"} · ${project.year || ""}${project.stars ? ` · ★ ${project.stars}` : ""}`;
  modalTitle.textContent = project.title;
  modalDesc.textContent = project.details || project.description || "";

  // Untuk proyek GitHub, bahasa tampil sebagai bar + legend; tag hanya topics.
  const tagList = project.langs ? project.topics || [] : project.tags || [];
  modalTags.innerHTML = tagList.map((tag) => `<li>${tag}</li>`).join("");
  modalTags.hidden = tagList.length === 0;

  renderModalLanguages(project.langs || []);
  modalMono.textContent = project.monogram || project.title.charAt(0);

  const hasLink = Boolean(project.url && project.url !== "#");
  const hasRepo = Boolean(project.repo && project.repo !== project.url);

  modalLink.hidden = !hasLink;
  if (modalRepo) modalRepo.hidden = !hasRepo;
  modalNote.hidden = hasLink || hasRepo;

  if (hasLink) {
    if (modalLinkLabel) modalLinkLabel.textContent = project.linkLabel || "Buka Aplikasi";
    modalLink.href = project.url;
    modalLink.target = isExternal(project.url) ? "_blank" : "_self";
  }

  if (hasRepo) modalRepo.href = project.repo;

  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  document.body.style.paddingRight = scrollbar > 0 ? `${scrollbar}px` : "";
  document.body.classList.add("modal-open");

  modal.hidden = false;

  requestAnimationFrame(() => {
    modal.classList.add("is-open");
    if (modalClose) modalClose.focus();
  });
}

function closeModal() {
  if (!modal || modal.hidden) return;

  modal.classList.remove("is-open");
  document.body.classList.remove("modal-open");
  document.body.style.paddingRight = "";

  closeTimer = setTimeout(() => {
    modal.hidden = true;
    if (lastFocused instanceof HTMLElement) lastFocused.focus();
  }, 650);
}

if (projectGrid) {
  projectGrid.addEventListener("click", (event) => {
    const trigger = event.target.closest(".project-open");
    if (!trigger) return;

    const project = projects.find((item) => item.id === trigger.dataset.projectId);
    if (project) openModal(project);
  });
}

if (modal) {
  modal.addEventListener("click", (event) => {
    if (event.target.closest("[data-close]")) closeModal();
  });

  document.addEventListener("keydown", (event) => {
    if (modal.hidden) return;

    if (event.key === "Escape") {
      closeModal();
      return;
    }

    if (event.key !== "Tab") return;

    const focusables = [...modal.querySelectorAll('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(
      (element) => element.offsetParent !== null
    );

    if (!focusables.length) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
}

/* ==========================================================================
   Headline rotator
   ========================================================================== */

const rotator = document.getElementById("hero-rotator");

if (rotator && !reducedMotion) {
  const words = ["hidup.", "cepat.", "presisi.", "manusiawi."];
  let wordIndex = 0;

  setInterval(() => {
    wordIndex = (wordIndex + 1) % words.length;
    rotator.classList.remove("is-in");
    rotator.textContent = words[wordIndex];
    void rotator.offsetWidth;
    rotator.classList.add("is-in");
  }, 3200);
}

/* ==========================================================================
   Jam WIB live
   ========================================================================== */

const clockEl = document.getElementById("live-clock");

if (clockEl) {
  const formatter = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const updateClock = () => {
    clockEl.textContent = `${formatter.format(new Date())} WIB`;
  };

  updateClock();
  setInterval(updateClock, 15000);
}

/* ==========================================================================
   Angka statistik berjalan
   ========================================================================== */

function animateCounter(el) {
  const target = Number(el.dataset.count);
  if (!Number.isFinite(target)) return;

  const suffix = el.dataset.suffix || "";
  const duration = 1300;
  const start = performance.now();

  const frame = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = Math.round(target * eased);
    el.textContent = (target < 10 ? pad(value) : String(value)) + suffix;
    if (progress < 1) requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
}

const counters = document.querySelectorAll("[data-count]");

if (counters.length && !reducedMotion && "IntersectionObserver" in window) {
  const counterObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.5 }
  );

  counters.forEach((counter) => counterObserver.observe(counter));
}

/* ==========================================================================
   Navigasi, progress scroll, parallax
   ========================================================================== */

const nav = document.getElementById("nav");
const progressBar = document.querySelector(".scroll-progress");
const heroWord = document.querySelector(".hero-word");
const heroVisual = document.querySelector(".hero-visual");

function onScroll() {
  const y = window.scrollY;

  if (nav) nav.classList.toggle("is-scrolled", y > 24);

  if (progressBar) {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
  }

  if (!reducedMotion && y < window.innerHeight * 1.2) {
    if (heroWord) heroWord.style.transform = `translate3d(0, ${y * 0.08}px, 0)`;
    if (heroVisual) heroVisual.style.transform = `translate3d(0, ${y * 0.14}px, 0)`;
  }
}

onScroll();
window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);

/* ==========================================================================
   Cursor: cahaya + ring
   ========================================================================== */

const glow = document.querySelector(".cursor-glow");
const ring = document.querySelector(".cursor-ring");

if (canHover && !reducedMotion) {
  if (glow) {
    window.addEventListener(
      "pointermove",
      (event) => {
        glow.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      },
      { passive: true }
    );
  }

  if (ring) {
    // Langsung sembunyikan cursor bawaan (juga setelah pindah halaman),
    // ring akan mengikuti pointer pada gerakan pertama.
    document.documentElement.classList.add("has-custom-cursor");

    window.addEventListener(
      "pointermove",
      (event) => {
        ring.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
        ring.classList.add("is-visible");
        document.documentElement.classList.add("has-custom-cursor");
      },
      { passive: true }
    );

    window.addEventListener("pageshow", () => {
      document.documentElement.classList.add("has-custom-cursor");
    });

    document.addEventListener("pointerover", (event) => {
      const interactive = event.target.closest("a, button, [role='button']");
      ring.classList.toggle("is-active", Boolean(interactive));
    });

    document.addEventListener("mouseleave", () => ring.classList.remove("is-visible"));
    document.addEventListener("mouseenter", () => ring.classList.add("is-visible"));
  }
} else {
  if (glow) glow.remove();
  if (ring) ring.remove();
}

/* ==========================================================================
   Tombol magnetik
   ========================================================================== */

function initMagnetic() {
  if (!canHover || reducedMotion) return;

  document.querySelectorAll(".btn").forEach((button) => {
    button.addEventListener("pointerenter", () => button.classList.add("is-magnetic"));

    button.addEventListener("pointermove", (event) => {
      const rect = button.getBoundingClientRect();
      const x = (event.clientX - rect.left - rect.width / 2) * 0.15;
      const y = (event.clientY - rect.top - rect.height / 2) * 0.22;
      button.style.transform = `translate(${x}px, ${y}px)`;
    });

    button.addEventListener("pointerleave", () => {
      button.classList.remove("is-magnetic");
      button.style.transform = "";
    });
  });
}

/* ==========================================================================
   Navigasi antar-section tanpa hash di URL
   ========================================================================== */

document.querySelectorAll("[data-scroll]").forEach((trigger) => {
  trigger.addEventListener("click", () => {
    const id = trigger.dataset.scroll;
    const target = document.getElementById(id);
    if (!target) return;

    if (window.location.hash) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }

    const behavior = reducedMotion ? "auto" : "smooth";

    if (id === "top") {
      window.scrollTo({ top: 0, behavior });
    } else {
      target.scrollIntoView({ behavior, block: "start" });
    }

    const focusTarget = target.querySelector("h1, h2, h3") || target;
    focusTarget.setAttribute("tabindex", "-1");
    focusTarget.focus({ preventScroll: true });
    focusTarget.addEventListener("blur", () => focusTarget.removeAttribute("tabindex"), { once: true });
  });
});

// Bersihkan hash yang mungkin tertinggal di URL.
if (window.location.hash) {
  history.replaceState(null, "", window.location.pathname + window.location.search);
}

/* ==========================================================================
   Init
   ========================================================================== */

initMagnetic();
observeReveals();
loadProjects();
