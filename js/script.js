/* =========================================================
   D'FREDDY PARRILLADA — SCRIPT
   Vanilla JS · GSAP optional enhancement
   =========================================================

   ÍNDICE
   ─────────────────────────────────────────────
   01. Config + helpers
   02. Boot (js-ready, año, reduced-motion)
   03. Scroll progress bar
   04. Header scroll state
   05. Mobile nav + focus trap
   06. Theme toggle (modo B/N)
   07. Reveal system (IntersectionObserver)
   08. Stagger reveals
   09. Menu filters
   10. Carousels (menu + gallery)
   11. Order buttons → WhatsApp
   12. Status dot (abierto/cerrado RD)
   13. Image fallback
   14. Anchor smooth scroll
   15. Hero pointer depth (desktop)
   16. Magnetic buttons (desktop)
   17. GSAP enhancement
   18. Cleanup / observers
========================================================= */

(() => {
  "use strict";

  /* =========================================================
     01. CONFIG + HELPERS
  ========================================================= */

  const CONFIG = {
    whatsappNumber: "18098664933",
    timezone: "America/Santo_Domingo",
    // Horario semanal (0 = domingo … 6 = sábado)
    // Formato 24h. Edita aquí si cambia el horario real.
    schedule: {
      0: { open: 12, close: 23 }, // Dom
      1: { open: 12, close: 23 }, // Lun
      2: { open: 12, close: 23 }, // Mar
      3: { open: 12, close: 23 }, // Mié
      4: { open: 12, close: 23 }, // Jue
      5: { open: 12, close: 23 }, // Vie
      6: { open: 12, close: 23 }, // Sáb
    },
    reducedMotionQuery: "(prefers-reduced-motion: reduce)",
    desktopMotionQuery: "(min-width: 851px) and (hover: hover)",
  };

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  const doc = document;
  const win = window;
  const html = doc.documentElement;
  const body = doc.body;

  const mqReduced = win.matchMedia(CONFIG.reducedMotionQuery);
  const mqDesktop = win.matchMedia(CONFIG.desktopMotionQuery);

  let reducedMotion = mqReduced.matches;
  let desktopMotion = mqDesktop.matches;

  mqReduced.addEventListener?.("change", (e) => {
    reducedMotion = e.matches;
  });
  mqDesktop.addEventListener?.("change", (e) => {
    desktopMotion = e.matches;
  });

  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  const encode = (str) => encodeURIComponent(str);

  const prefersReducedTransparency = win.matchMedia(
    "(prefers-reduced-transparency: reduce)"
  ).matches;

  /* =========================================================
     02. BOOT
  ========================================================= */

  html.classList.remove("no-js");
  html.classList.add("js-ready");

  // Año dinámico
  const yearEl = $("#currentYear");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Restaurar preferencia B/N antes del primer paint (evita flash)
  try {
    const stored = localStorage.getItem("df-theme");
    if (stored === "mono") {
      html.classList.add("monochrome");
    }
  } catch (_) {
    /* localStorage no disponible */
  }

  /* =========================================================
     03. SCROLL PROGRESS BAR
  ========================================================= */

  const scrollProgressBar = $("[data-scroll-progress]");
  let progressTicking = false;

  function updateScrollProgress() {
    if (!scrollProgressBar) return;

    const docH = html.scrollHeight - win.innerHeight;
    const pct = docH > 0 ? (win.scrollY / docH) * 100 : 0;

    scrollProgressBar.style.width = `${clamp(pct, 0, 100)}%`;
    progressTicking = false;
  }

  function requestProgress() {
    if (progressTicking) return;
    progressTicking = true;
    win.requestAnimationFrame(updateScrollProgress);
  }

  win.addEventListener("scroll", requestProgress, { passive: true });
  win.addEventListener("resize", requestProgress, { passive: true });
  updateScrollProgress();

  /* =========================================================
     04. HEADER SCROLL STATE
  ========================================================= */

  const header = $("#header");
  let headerTicking = false;

  function updateHeader() {
    if (!header) return;
    header.classList.toggle("scrolled", win.scrollY > 35);
    headerTicking = false;
  }

  function requestHeader() {
    if (headerTicking) return;
    headerTicking = true;
    win.requestAnimationFrame(updateHeader);
  }

  win.addEventListener("scroll", requestHeader, { passive: true });
  updateHeader();

  /* =========================================================
     05. MOBILE NAV + FOCUS TRAP
  ========================================================= */

  const menuToggle = $("[data-menu-toggle]");
  const navigation = $("#navigation");
  let focusTrapHandler = null;

  function openNav() {
    if (!menuToggle || !navigation) return;

    menuToggle.classList.add("active");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Cerrar navegación");

    navigation.classList.add("open");
    body.classList.add("menu-open");

    // Focus trap
    const focusables = $$(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      navigation
    );

    if (focusables.length) {
      focusables[0].focus({ preventScroll: true });
    }

    focusTrapHandler = (e) => {
      if (e.key !== "Tab") return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && doc.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && doc.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    doc.addEventListener("keydown", focusTrapHandler);
  }

  function closeNav() {
    if (!menuToggle || !navigation) return;

    menuToggle.classList.remove("active");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Abrir navegación");

    navigation.classList.remove("open");
    body.classList.remove("menu-open");

    if (focusTrapHandler) {
      doc.removeEventListener("keydown", focusTrapHandler);
      focusTrapHandler = null;
    }
  }

  menuToggle?.addEventListener("click", () => {
    const isOpen = navigation?.classList.contains("open") ?? false;
    isOpen ? closeNav() : openNav();
  });

  $$("a", navigation).forEach((link) =>
    link.addEventListener("click", closeNav)
  );

  doc.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeNav();
  });

  win.addEventListener("resize", () => {
    if (win.innerWidth > 850) closeNav();
  });

  /* =========================================================
     06. THEME TOGGLE (MODO B/N)
  ========================================================= */

  const themeToggle = $("[data-theme-toggle]");

  function syncThemeButton() {
    if (!themeToggle) return;
    const isMono = html.classList.contains("monochrome");
    themeToggle.setAttribute("aria-pressed", String(isMono));
    themeToggle.setAttribute(
      "aria-label",
      isMono ? "Desactivar modo blanco y negro" : "Activar modo blanco y negro"
    );
  }

  themeToggle?.addEventListener("click", () => {
    const isMono = html.classList.toggle("monochrome");
    syncThemeButton();

    try {
      localStorage.setItem("df-theme", isMono ? "mono" : "color");
    } catch (_) {
      /* noop */
    }
  });

  syncThemeButton();

  /* =========================================================
     07. REVEAL SYSTEM
  ========================================================= */

  const revealEls = $$(".reveal");

  if (reducedMotion || !("IntersectionObserver" in win)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -35px 0px" }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* =========================================================
     08. STAGGER REVEALS
  ========================================================= */

  const staggerEls = $$("[data-reveal-stagger]");

  if (reducedMotion || !("IntersectionObserver" in win)) {
    staggerEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const staggerObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -20px 0px" }
    );

    staggerEls.forEach((el) => staggerObserver.observe(el));
  }

  /* =========================================================
     09. MENU FILTERS
  ========================================================= */

  const filters = $$("[data-menu-filter]");
  const menuCards = $$(".menu-card");
  const menuEmpty = $("[data-menu-empty]");
  const menuTrack = $('[data-carousel="menu"] [data-carousel-track]');

  function applyFilter(filter) {
    if (!menuCards.length) return;

    let visibleCount = 0;

    menuCards.forEach((card) => {
      const cat = card.dataset.menuCategory;
      const show = filter === "all" || cat === filter;

      card.classList.toggle("is-hidden", !show);
      if (show) visibleCount++;
    });

    if (menuEmpty) menuEmpty.hidden = visibleCount > 0;

    // Actualizar aria-pressed
    filters.forEach((btn) => {
      const active = btn.dataset.menuFilter === filter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    // Reset scroll del carrusel
    if (menuTrack) {
      menuTrack.scrollTo({ left: 0, behavior: reducedMotion ? "auto" : "smooth" });
    }

    // Recalcular progreso del carrusel
    updateCarouselProgress(menuTrack);

    // Refrescar ScrollTrigger si GSAP está activo
    win.ScrollTrigger?.refresh();
  }

  filters.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyFilter(btn.dataset.menuFilter || "all");
    });
  });

  /* =========================================================
     10. CAROUSELS (MENU + GALLERY)
  ========================================================= */

  const carousels = $$("[data-carousel]");

  /**
   * Actualiza el ancho de la barra de progreso y aria-valuenow.
   */
  function updateCarouselProgress(track) {
    if (!track) return;

    const wrapper = track.closest("[data-carousel]");
    if (!wrapper) return;

    const progress = $("[data-carousel-progress]", wrapper);
    if (!progress) return;

    const bar = $("span", progress);
    const maxScroll = track.scrollWidth - track.clientWidth;
    const pct =
      maxScroll > 0 ? (track.scrollLeft / maxScroll) * 100 : 0;

    if (bar) bar.style.width = `${clamp(pct, 0, 100)}%`;
    progress.setAttribute("aria-valuenow", String(Math.round(pct)));
  }

  /**
   * Avanza el carrusel un "page" (una card).
   */
  function scrollCarousel(track, direction) {
    if (!track) return;

    const firstCard = track.querySelector(
      ".menu-card:not(.is-hidden), .gallery-item"
    );
    if (!firstCard) return;

    const gap = parseFloat(getComputedStyle(track).gap) || 18;
    const step = firstCard.getBoundingClientRect().width + gap;

    track.scrollBy({
      left: step * direction,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }

  carousels.forEach((wrapper) => {
    const track = $("[data-carousel-track]", wrapper);
    if (!track) return;

    const prevBtn = $("[data-carousel-prev]", wrapper);
    const nextBtn = $("[data-carousel-next]", wrapper);
    const hint = $("[data-carousel-hint]", wrapper);

    // Flechas
    prevBtn?.addEventListener("click", () => scrollCarousel(track, -1));
    nextBtn?.addEventListener("click", () => scrollCarousel(track, 1));

    // Progreso
    let scrollRaf = null;
    track.addEventListener(
      "scroll",
      () => {
        if (scrollRaf) cancelAnimationFrame(scrollRaf);
        scrollRaf = requestAnimationFrame(() => {
          updateCarouselProgress(track);

          // Hint dinámico: "Desliza 01 → 05" o "Fin"
          if (hint) {
            const maxScroll = track.scrollWidth - track.clientWidth;
            const atEnd = maxScroll > 0 && track.scrollLeft >= maxScroll - 4;
            const atStart = track.scrollLeft <= 4;

            if (atEnd) {
              hint.textContent = "FIN · CONSULTA EL MENÚ COMPLETO →";
            } else if (atStart) {
              hint.textContent = "DESLIZA 01 → 05";
            } else {
              hint.textContent = "DESLIZA 01 → 05";
            }
          }
        });
      },
      { passive: true }
    );

    // Teclado
    track.setAttribute("tabindex", "0");
    track.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        scrollCarousel(track, 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        scrollCarousel(track, -1);
      }
    });

    // Drag (desktop + touch)
    let isDown = false;
    let startX = 0;
    let startScroll = 0;
    let moved = false;

    const onDown = (clientX) => {
      isDown = true;
      moved = false;
      startX = clientX;
      startScroll = track.scrollLeft;
      track.classList.add("is-dragging");
    };

    const onMove = (clientX) => {
      if (!isDown) return;
      const dx = clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      track.scrollLeft = startScroll - dx;
    };

    const onUp = () => {
      isDown = false;
      track.classList.remove("is-dragging");
    };

    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") {
        // Permitir drag solo con botón izquierdo
        if (e.button !== 0) return;
      }
      onDown(e.clientX);
    });

    track.addEventListener("pointermove", (e) => {
      if (!isDown) return;
      onMove(e.clientX);
    });

    track.addEventListener("pointerup", onUp);
    track.addEventListener("pointercancel", onUp);
    track.addEventListener("pointerleave", () => {
      if (isDown) onUp();
    });

    // Evitar click accidental al arrastrar
    track.addEventListener(
      "click",
      (e) => {
        if (moved) {
          e.preventDefault();
          e.stopPropagation();
          moved = false;
        }
      },
      true
    );

    // Init
    updateCarouselProgress(track);
  });

  /* =========================================================
     11. ORDER BUTTONS → WHATSAPP
  ========================================================= */

  const orderButtons = $$("[data-order-item]");

  orderButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();

      const item = btn.dataset.orderItem || "un plato";
      const ref = btn.dataset.orderRef || "";
      const refText = ref ? ` (ref. ${ref})` : "";

      const message =
        `Hola, quiero pedir *${item}*${refText}. ¿Está disponible?`;

      const url = `https://wa.me/${CONFIG.whatsappNumber}?text=${encode(message)}`;

      win.open(url, "_blank", "noopener,noreferrer");
    });
  });

  /* =========================================================
     12. STATUS DOT (ABIERTO/CERRADO RD)
  ========================================================= */

  function getDominicanTime() {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: CONFIG.timezone,
        hour: "2-digit",
        minute: "2-digit",
        weekday: "short",
        hour12: false,
      }).formatToParts(new Date());

      const get = (type) => parts.find((p) => p.type === type)?.value;

      const weekdayMap = {
        Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
      };

      return {
        hour: parseInt(get("hour") || "0", 10),
        minute: parseInt(get("minute") || "0", 10),
        day: weekdayMap[get("weekday") || "Mon"] ?? 1,
      };
    } catch (_) {
      const d = new Date();
      return {
        hour: d.getHours(),
        minute: d.getMinutes(),
        day: d.getDay(),
      };
    }
  }

  function updateStatus() {
    const statusText = $("[data-status-text]");
    const statusDot = $("[data-status-dot]");
    if (!statusText || !statusDot) return;

    const { hour, minute, day } = getDominicanTime();
    const today = CONFIG.schedule[day];
    const now = hour + minute / 60;

    let open = false;
    let label = "";

    if (today) {
      open = now >= today.open && now < today.close;
    }

    if (open) {
      label = `ABIERTO AHORA · ${pad(today.open)}:00–${pad(today.close)}:00`;
      statusDot.dataset.state = "open";
    } else {
      // Buscar próxima apertura
      let nextDay = day;
      let next = null;

      for (let i = 0; i < 7; i++) {
        const d = (day + i) % 7;
        const s = CONFIG.schedule[d];
        if (!s) continue;

        if (i === 0 && now < s.open) {
          next = { day: d, hour: s.open, label: "HOY" };
          break;
        }
        if (i > 0) {
          next = { day: d, hour: s.open, label: dayName(d) };
          break;
        }
      }

      if (next) {
        label = `CERRADO · ABRE ${next.label} ${pad(next.hour)}:00`;
      } else {
        label = "CERRADO";
      }

      statusDot.dataset.state = "closed";
    }

    statusText.textContent = label;
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function dayName(d) {
    return ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"][d];
  }

  updateStatus();
  // Actualizar cada 60s
  setInterval(updateStatus, 60_000);

  /* =========================================================
     13. IMAGE FALLBACK
  ========================================================= */

  $$("img").forEach((img) => {
    if (img.dataset.failed) return;

    img.addEventListener(
      "error",
      () => {
        img.classList.add("image-failed");
        img.dataset.failed = "true";
        img.alt = img.alt || "Imagen no disponible";
      },
      { once: true }
    );
  });

  /* =========================================================
     14. ANCHOR SMOOTH SCROLL
  ========================================================= */

  $$('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (e) => {
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;

      const target = $(href);
      if (!target) return;

      e.preventDefault();

      const headerH = header?.getBoundingClientRect().height ?? 0;
      const targetTop =
        target.getBoundingClientRect().top + win.scrollY - headerH - 16;

      win.scrollTo({
        top: targetTop,
        behavior: reducedMotion ? "auto" : "smooth",
      });

      closeNav();
    });
  });

  /* =========================================================
     15. HERO POINTER DEPTH (desktop, sin GSAP)
  ========================================================= */

  const hero = $(".hero");
  const heroImage = $(".hero-background img");

  if (hero && heroImage && desktopMotion && !reducedMotion) {
    let pointerRaf = null;

    const onMove = (e) => {
      if (pointerRaf) cancelAnimationFrame(pointerRaf);

      pointerRaf = requestAnimationFrame(() => {
        const rect = hero.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;

        // Solo si GSAP no está controlando el hero
        if (win.gsap) return;

        heroImage.style.transform =
          `scale(1.06) translate3d(${nx * -10}px, ${ny * -8}px, 0)`;
      });
    };

    const onLeave = () => {
      if (win.gsap) return;
      heroImage.style.transform = "scale(1.04)";
    };

    hero.addEventListener("pointermove", onMove);
    hero.addEventListener("pointerleave", onLeave);
  }

  /* =========================================================
     16. MAGNETIC BUTTONS (desktop)
  ========================================================= */

  if (desktopMotion && !reducedMotion) {
    $$(".hero-actions .glass-button, .final-cta .glass-button").forEach(
      (btn) => {
        btn.addEventListener("pointermove", (e) => {
          const rect = btn.getBoundingClientRect();
          const x = (e.clientX - rect.left - rect.width / 2) * 0.04;
          const y = (e.clientY - rect.top - rect.height / 2) * 0.04;
          btn.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        });

        btn.addEventListener("pointerleave", () => {
          btn.style.transform = "";
        });
      }
    );
  }

  /* =========================================================
     17. GSAP ENHANCEMENT (opcional)
  ========================================================= */

  function initGSAP() {
    if (reducedMotion || !win.gsap || !win.ScrollTrigger) return;

    const gsap = win.gsap;
    const ScrollTrigger = win.ScrollTrigger;

    gsap.registerPlugin(ScrollTrigger);

    // Parallax hero (solo desktop)
    if (heroImage && desktopMotion) {
      // Limpiar transform inline del pointer depth
      heroImage.style.transform = "";

      gsap.to(heroImage, {
        yPercent: 8,
        scale: 1.1,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero",
          start: "top top",
          end: "bottom top",
          scrub: 1.2,
        },
      });
    }

    // Parallax statement + final CTA
    if (desktopMotion) {
      $$(".statement-image img, .final-cta-bg").forEach((img) => {
        const trigger = img.closest("section");
        if (!trigger) return;

        gsap.fromTo(
          img,
          { yPercent: -4 },
          {
            yPercent: 5,
            ease: "none",
            scrollTrigger: {
              trigger,
              start: "top bottom",
              end: "bottom top",
              scrub: 1,
            },
          }
        );
      });
    }

    // Zoom-in suave en cards
    $$(".signature-card, .gallery-item").forEach((card) => {
      const img = card.querySelector("img");
      if (!img) return;

      gsap.fromTo(
        img,
        { scale: 1.08 },
        {
          scale: 1,
          duration: 1.2,
          ease: "power3.out",
          scrollTrigger: {
            trigger: card,
            start: "top 88%",
            once: true,
          },
        }
      );
    });

    ScrollTrigger.refresh();
  }

  // GSAP puede cargar tarde (CDN). Esperar a load si no está listo.
  if (win.gsap && win.ScrollTrigger) {
    initGSAP();
  } else {
    win.addEventListener("load", () => {
      // Pequeño delay para asegurar registro
      setTimeout(initGSAP, 50);
    });
  }

  /* =========================================================
     18. CLEANUP / OBSERVERS
  ========================================================= */

  // Recalcular progreso al cambiar tamaño (cards responsive)
  win.addEventListener(
    "resize",
    () => {
      carousels.forEach((wrapper) => {
        const track = $("[data-carousel-track]", wrapper);
        if (track) updateCarouselProgress(track);
      });
    },
    { passive: true }
  );

  // Si cambia prefers-reduced-motion, refrescar carruseles
  mqReduced.addEventListener?.("change", () => {
    carousels.forEach((wrapper) => {
      const track = $("[data-carousel-track]", wrapper);
      if (track) updateCarouselProgress(track);
    });
  });

})();
