const boot = document.querySelector("#boot");
const bootStart = document.querySelector("#bootStart");
const os = document.querySelector("#os");
const windowsLayer = document.querySelector("#windows");
const clockEl = document.querySelector("#clock");

const lightbox = document.querySelector("#lightbox");
const lightboxImage = document.querySelector("#lightboxImage");
const lightboxClose = document.querySelector("#lightboxClose");

const templates = {
  about: document.querySelector("#tpl-about"),
  projects: document.querySelector("#tpl-projects"),
  growth: document.querySelector("#tpl-growth"),
  goal: document.querySelector("#tpl-goal"),
  contact: document.querySelector("#tpl-contact"),
};

let zTop = 10;
let hasStarted = false;

const pad2 = (n) => String(n).padStart(2, "0");
const tickClock = () => {
  if (!clockEl) return;
  const d = new Date();
  clockEl.textContent = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

tickClock();
setInterval(tickClock, 10000);

const startOS = () => {
  if (!boot || !os || hasStarted) return;
  hasStarted = true;
  boot.classList.add("hide");
  os.classList.add("ready");
  os.setAttribute("aria-hidden", "false");
  window.setTimeout(() => {
    boot.remove();
    openWindow("about");
  }, 650);
};

if (boot) {
  boot.addEventListener("click", startOS);
  boot.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      startOS();
    }
  });
}

if (bootStart) {
  bootStart.addEventListener("click", (e) => {
    e.stopPropagation();
    startOS();
  });
}

const openLightbox = (src, alt) => {
  if (!lightbox || !lightboxImage) return;
  lightboxImage.src = src;
  lightboxImage.alt = alt || "expanded";
  lightbox.classList.add("open");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
};

const closeLightbox = () => {
  if (!lightbox || !lightboxImage) return;
  lightbox.classList.remove("open");
  lightbox.setAttribute("aria-hidden", "true");
  lightboxImage.src = "";
  document.body.style.overflow = "";
};

if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
if (lightbox) {
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeLightbox();
});

const focusWindow = (win) => {
  if (!win) return;
  document.querySelectorAll(".window.focus").forEach((w) => w.classList.remove("focus"));
  win.classList.add("focus");
  zTop += 1;
  win.style.zIndex = String(zTop);
};

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

const makeDraggable = (win) => {
  const handle = win.querySelector("[data-drag]");
  if (!handle) return;

  let dragging = false;
  let startX = 0;
  let startY = 0;
  let origX = 0;
  let origY = 0;

  const onDown = (e) => {
    if (e.target && e.target.closest("button")) return;

    dragging = true;
    focusWindow(win);

    const rect = win.getBoundingClientRect();
    startX = e.clientX;
    startY = e.clientY;
    origX = rect.left;
    origY = rect.top;

    handle.setPointerCapture(e.pointerId);
  };

  const onMove = (e) => {
    if (!dragging) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const newLeft = origX + dx;
    const newTop = origY + dy;
    const maxLeft = window.innerWidth - 120;
    const maxTop = window.innerHeight - 120;

    win.style.left = `${clamp(newLeft, 8, maxLeft)}px`;
    win.style.top = `${clamp(newTop, 44, maxTop)}px`;
    win.style.removeProperty("--x");
    win.style.removeProperty("--y");
  };

  const onUp = () => {
    dragging = false;
  };

  handle.addEventListener("pointerdown", onDown);
  handle.addEventListener("pointermove", onMove);
  handle.addEventListener("pointerup", onUp);
  handle.addEventListener("pointercancel", onUp);
};

const wireWindowButtons = (win) => {
  win.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;

    const action = btn.dataset.action;
    if (action === "close") {
      win.remove();
    }

    if (action === "min") {
      win.classList.toggle("minimized");
      if (!win.classList.contains("minimized")) focusWindow(win);
    }

    if (action === "zoom") {
      win.classList.toggle("zoomed");
      if (win.classList.contains("zoomed")) {
        win.dataset.prev = JSON.stringify({
          left: win.style.left,
          top: win.style.top,
          width: win.style.width,
          height: win.style.height,
        });
        win.style.left = "14px";
        win.style.top = "52px";
        win.style.width = "calc(100vw - 28px)";
        win.style.height = "calc(100vh - 140px)";
      } else {
        const prev = win.dataset.prev ? JSON.parse(win.dataset.prev) : null;
        if (prev) {
          win.style.left = prev.left;
          win.style.top = prev.top;
          win.style.width = prev.width;
          win.style.height = prev.height;
        }
      }
      focusWindow(win);
    }
  });
};

const wireLightboxTriggers = (win) => {
  win.querySelectorAll("[data-full]").forEach((btn) => {
    btn.addEventListener("click", () => openLightbox(btn.dataset.full, btn.dataset.alt));
  });
};

const openWindow = (key) => {
  if (!windowsLayer || !templates[key]) return;

  const existing = windowsLayer.querySelector(`.window[data-win='${key}']`);
  if (existing) {
    existing.classList.remove("minimized");
    focusWindow(existing);
    return;
  }

  const node = templates[key].content.firstElementChild.cloneNode(true);
  node.style.zIndex = String(++zTop);

  const x = Number(node.style.getPropertyValue("--x") || 200);
  const y = Number(node.style.getPropertyValue("--y") || 120);
  node.style.left = `${x}px`;
  node.style.top = `${y}px`;
  node.style.width = `calc(${Number(node.style.getPropertyValue("--w") || 600)} * 1px)`;
  node.style.height = `calc(${Number(node.style.getPropertyValue("--h") || 420)} * 1px)`;

  windowsLayer.appendChild(node);
  focusWindow(node);
  makeDraggable(node);
  wireWindowButtons(node);
  wireLightboxTriggers(node);

  node.addEventListener("pointerdown", () => focusWindow(node));
};

const openButtons = document.querySelectorAll("[data-open]");
openButtons.forEach((btn) => {
  btn.addEventListener("click", () => openWindow(btn.dataset.open));
});

const desktop = document.querySelector("#desktop");
if (desktop) {
  desktop.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".window") || e.target.closest(".dock") || e.target.closest(".icon")) return;
    document.querySelectorAll(".window.focus").forEach((w) => w.classList.remove("focus"));
  });
}