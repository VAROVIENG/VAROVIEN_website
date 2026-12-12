const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector(".primary-nav");
const currentYear = document.querySelector("#current-year");
const heroSlides = Array.from(document.querySelectorAll(".hero-slide"));
const heroPhotoTrigger = document.querySelector(".hero-photo-trigger");
const previousSlideButton = document.querySelector(".slide-previous");
const nextSlideButton = document.querySelector(".slide-next");
const fieldCarousels = Array.from(document.querySelectorAll(".field-carousel"));
const fieldCarouselAutoplayInterval = 4000;
const pageScrollbarTrack = document.querySelector(".page-scrollbar-track");
const pageScrollbarLine = pageScrollbarTrack?.querySelector(".page-scrollbar-line");
const photoDialog = document.querySelector(".photo-dialog");
const photoDialogClose = document.querySelector(".photo-dialog-close");
const photoDialogImage = document.querySelector("#photo-dialog-image");
const photoDialogCaption = document.querySelector("#photo-dialog-caption");
const photoDialogViewport = photoDialog?.querySelector(".photo-dialog-viewport");
const photoZoomLevel = photoDialog?.querySelector(".photo-zoom-level");
const photoZoomOut = photoDialog?.querySelector(".photo-zoom-out");
const photoZoomIn = photoDialog?.querySelector(".photo-zoom-in");
const photoPrevious = photoDialog?.querySelector(".photo-previous");
const photoNext = photoDialog?.querySelector(".photo-next");
const photoNavigationStatus = photoDialog?.querySelector(".photo-navigation-status");
const projectMapTrigger = document.querySelector(".project-map-trigger");
const pageTransitionOverlay = document.querySelector(".page-transition-overlay");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let activeSlideIndex = 0;
let photoZoom = 1;
let photoPanX = 0;
let photoPanY = 0;
let photoPinchState = null;
let photoPointerMoved = false;
let photoIgnoreNextClick = false;
let pagePhotos = [];
let currentPhotoIndex = 0;
let photoTransitionDirection = 0;
let photoTransitionAnimation = null;
const photoPointers = new Map();

if (document.body && !prefersReducedMotion) {
  window.requestAnimationFrame(() => {
    document.body.classList.add("is-ready");
  });
} else if (document.body) {
  document.body.classList.add("is-ready");
}

if (pageTransitionOverlay && !prefersReducedMotion) {
  const triggerPageTransition = (targetUrl) => {
    if (!targetUrl) {
      return;
    }

    document.body.classList.add("is-page-transitioning");
    pageTransitionOverlay.classList.add("is-visible");
    window.setTimeout(() => {
      window.location.assign(targetUrl);
    }, 220);
  };

  document.querySelectorAll('a[href]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href") || "";
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        href === "" ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:") ||
        link.target === "_blank"
      ) {
        return;
      }

      const targetHref = new URL(href, window.location.href).href;
      if (targetHref === window.location.href) {
        return;
      }

      event.preventDefault();
      triggerPageTransition(targetHref);
    });
  });
}

let menuOpenedByHover = false;
let menuHoverOpenTimer;
let menuHoverCloseTimer;

function setMenuOpen(isOpen, openedByHover = false) {
  if (!menuToggle || !primaryNav) {
    return;
  }

  clearTimeout(menuHoverOpenTimer);
  clearTimeout(menuHoverCloseTimer);
  menuOpenedByHover = isOpen && openedByHover;
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute(
    "aria-label",
    menuOpenedByHover ? "Keep navigation menu open" : isOpen ? "Close navigation menu" : "Open navigation menu",
  );
  menuToggle.toggleAttribute("data-hover-open", menuOpenedByHover);
  primaryNav.classList.toggle("is-open", isOpen);
  document.body.classList.toggle("menu-open", isOpen && !menuOpenedByHover);
}

if (menuToggle) {
  menuToggle.addEventListener("click", () => {
    clearTimeout(menuHoverOpenTimer);
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    setMenuOpen(menuOpenedByHover || !isOpen);
  });
}

const siteHeader = document.querySelector(".site-header");
if (menuToggle && primaryNav && siteHeader) {
  const scheduleHoverClose = (event) => {
    if (event.pointerType === "touch" || !menuOpenedByHover) {
      return;
    }

    clearTimeout(menuHoverCloseTimer);
    menuHoverCloseTimer = setTimeout(() => {
      if (!primaryNav.contains(document.activeElement) && !menuToggle.matches(":focus-visible")) {
        setMenuOpen(false);
      }
    }, 300);
  };

  menuToggle.addEventListener("pointerenter", (event) => {
    clearTimeout(menuHoverCloseTimer);
    if (
      event.pointerType === "touch" ||
      !window.matchMedia("(hover: hover) and (max-width: 1400px)").matches ||
      menuToggle.getAttribute("aria-expanded") === "true"
    ) {
      return;
    }

    menuHoverOpenTimer = setTimeout(() => {
      setMenuOpen(true, true);
    }, 150);
  });

  menuToggle.addEventListener("pointerleave", (event) => {
    clearTimeout(menuHoverOpenTimer);
    scheduleHoverClose(event);
  });

  primaryNav.addEventListener("pointerenter", () => {
    clearTimeout(menuHoverCloseTimer);
  });
  primaryNav.addEventListener("pointerleave", scheduleHoverClose);

  siteHeader.addEventListener("focusout", (event) => {
    if (
      menuOpenedByHover &&
      !siteHeader.contains(event.relatedTarget) &&
      !menuToggle.matches(":hover") &&
      !primaryNav.matches(":hover")
    ) {
      setMenuOpen(false);
    }
  });

  document.addEventListener("pointerdown", (event) => {
    if (menuToggle.getAttribute("aria-expanded") === "true" && !siteHeader.contains(event.target)) {
      setMenuOpen(false);
    }
  });
}

window.addEventListener("resize", () => {
  if (window.matchMedia("(min-width: 1401px)").matches) {
    clearTimeout(menuHoverOpenTimer);
    if (menuToggle?.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false);
      if (document.activeElement === menuToggle) {
        primaryNav?.querySelector("a")?.focus();
      }
    }
  }
});

if (primaryNav) {
  primaryNav.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) {
      setMenuOpen(false);
    }
  });
}

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && photoDialog?.open) {
    event.preventDefault();
    photoDialog.close();
    return;
  }

  if (photoDialog?.open && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showPagePhoto(currentPhotoIndex + (event.key === "ArrowRight" ? 1 : -1));
      return;
    }
  }

  if (event.key === "Escape" && menuToggle?.getAttribute("aria-expanded") === "true") {
    setMenuOpen(false);
    menuToggle.focus();
  }
});

if (currentYear) {
  currentYear.textContent = new Date().getFullYear();
}

function getPagePhotos(pageDocument, baseUrl) {
  const photos = [];
  const sources = new Set();
  pageDocument.querySelectorAll(
    ".brand-logo-trigger, .hero-slide, .project-map-trigger, img.field-carousel-slide, .field-photo-trigger",
  ).forEach((element) => {
    let source;
    let caption;
    if (element.matches(".brand-logo-trigger")) {
      source = element.querySelector(".brand-logo")?.getAttribute("src");
      caption = "V.A ROVIENG CO.,LTD logo";
    } else if (element.matches(".project-map-trigger")) {
      const map = element.querySelector(".project-map");
      source = map?.getAttribute("src");
      caption = map?.alt;
    } else if (element instanceof HTMLImageElement) {
      source = element.getAttribute("src");
      caption = element.classList.contains("hero-slide")
        ? element.dataset.caption || "Project photo"
        : element.alt || "Carousel photo";
    } else {
      source = element.dataset.photoSrc;
      caption = element.dataset.photoCaption;
    }

    if (source && caption) {
      const url = new URL(source, baseUrl).href;
      if (!sources.has(url)) {
        sources.add(url);
        photos.push({ source: url, caption });
      }
    }
  });
  return photos;
}

function updatePhotoNavigation() {
  if (photoPrevious) {
    photoPrevious.disabled = currentPhotoIndex === 0;
  }
  if (photoNext) {
    photoNext.disabled = currentPhotoIndex === pagePhotos.length - 1;
  }
  if (photoNavigationStatus) {
    photoNavigationStatus.textContent = `Image ${currentPhotoIndex + 1} of ${pagePhotos.length}`;
  }
}

function showPagePhoto(index) {
  if (index < 0 || index >= pagePhotos.length || !photoDialogImage || !photoDialogCaption) {
    return;
  }

  photoTransitionDirection = photoDialog?.open ? Math.sign(index - currentPhotoIndex) : 0;
  photoTransitionAnimation?.cancel();
  photoTransitionAnimation = null;
  currentPhotoIndex = index;
  const { source, caption } = pagePhotos[index];
  resetPhotoZoom();
  photoDialogImage.src = source;
  photoDialogImage.alt = caption;
  photoDialogCaption.textContent = caption;
  updatePhotoNavigation();
  fitPhotoViewport();
}

function openPhotoViewer(source, caption, group) {
  if (!photoDialog || !photoDialogImage || !photoDialogCaption) {
    return;
  }

  const url = new URL(source, window.location.href).href;
  pagePhotos = group ? getPagePhotos(group, window.location.href) : [];
  let index = pagePhotos.findIndex((photo) => photo.source === url);
  if (index === -1) {
    index = pagePhotos.push({ source: url, caption }) - 1;
  }
  showPagePhoto(index);
  if (!photoDialog.open) {
    photoDialog.showModal();
  }
}

photoPrevious?.addEventListener("click", () => showPagePhoto(currentPhotoIndex - 1));
photoNext?.addEventListener("click", () => showPagePhoto(currentPhotoIndex + 1));

function fitPhotoViewport() {
  if (!photoDialogViewport || !photoDialogImage?.naturalWidth) {
    return;
  }

  const aspectRatio = photoDialogImage.naturalWidth / photoDialogImage.naturalHeight;
  const isMobileViewer = window.matchMedia("(max-width: 560px)").matches;
  const maximumWidth = Math.max(1, Math.min(window.innerWidth - (isMobileViewer ? 72 : 176), 1200));
  const maximumHeight = Math.max(
    1,
    Math.min(window.innerHeight * 0.78, window.innerHeight - (isMobileViewer ? 292 : 240), 1100),
  );
  let width = maximumWidth;
  let height = width / aspectRatio;

  if (height > maximumHeight) {
    height = maximumHeight;
    width = height * aspectRatio;
  }

  photoDialogViewport.style.width = `${width}px`;
  photoDialogViewport.style.height = `${height}px`;
  updatePhotoZoom();
}

function clampPhotoPan() {
  if (!photoDialogViewport || !photoDialogImage) {
    photoPanX = 0;
    photoPanY = 0;
    return;
  }

  const maximumX = Math.max(
    0,
    (photoDialogImage.clientWidth * photoZoom - photoDialogViewport.clientWidth) / 2,
  );
  const maximumY = Math.max(
    0,
    (photoDialogImage.clientHeight * photoZoom - photoDialogViewport.clientHeight) / 2,
  );
  photoPanX = Math.max(-maximumX, Math.min(maximumX, photoPanX));
  photoPanY = Math.max(-maximumY, Math.min(maximumY, photoPanY));
}

function updatePhotoZoom() {
  if (!photoDialogImage || !photoDialogViewport) {
    return;
  }

  clampPhotoPan();
  photoDialogImage.style.transform =
    `translate(${photoPanX}px, ${photoPanY}px) scale(${photoZoom})`;
  photoDialogViewport.classList.toggle("is-zoomed", photoZoom > 1);
  photoDialogViewport.classList.toggle("is-panning", photoPointers.size > 0 && photoZoom > 1);
  photoDialogViewport.setAttribute(
    "aria-label",
    `Image viewer, zoom ${Math.round(photoZoom * 100)} percent. Scroll or pinch to zoom; drag to move.`,
  );
  if (photoZoomLevel) {
    photoZoomLevel.value = `${Math.round(photoZoom * 100)}%`;
  }
}

function resetPhotoZoom() {
  photoZoom = 1;
  photoPanX = 0;
  photoPanY = 0;
  photoPinchState = null;
  photoPointerMoved = false;
  photoIgnoreNextClick = false;
  photoPointers.clear();
  updatePhotoZoom();
}

function setPhotoZoom(nextZoom, anchorX, anchorY) {
  if (!photoDialogViewport) {
    return;
  }

  const boundedZoom = Math.max(1, Math.min(5, nextZoom));
  const bounds = photoDialogViewport.getBoundingClientRect();
  const centerX = bounds.left + bounds.width / 2;
  const centerY = bounds.top + bounds.height / 2;
  const relativeX = (anchorX ?? centerX) - centerX;
  const relativeY = (anchorY ?? centerY) - centerY;
  const zoomRatio = boundedZoom / photoZoom;
  photoPanX = relativeX - (relativeX - photoPanX) * zoomRatio;
  photoPanY = relativeY - (relativeY - photoPanY) * zoomRatio;
  photoZoom = boundedZoom;
  updatePhotoZoom();
}

photoZoomOut?.addEventListener("click", () => setPhotoZoom(photoZoom - 0.25));
photoZoomIn?.addEventListener("click", () => setPhotoZoom(photoZoom + 0.25));

if (photoDialogViewport) {
  photoDialogImage?.addEventListener("load", () => {
    fitPhotoViewport();
    if (photoDialog.open && photoTransitionDirection !== 0 && !prefersReducedMotion) {
      photoTransitionAnimation = photoDialogImage.animate(
        [
          { opacity: 0, translate: `${photoTransitionDirection * 12}px 0` },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: 260, easing: "ease-out" },
      );
    }
    photoTransitionDirection = 0;
  });

  photoDialogViewport.addEventListener("click", (event) => {
    if (photoIgnoreNextClick) {
      photoIgnoreNextClick = false;
      return;
    }

    if (photoZoom > 1) {
      resetPhotoZoom();
    } else {
      setPhotoZoom(2, event.clientX, event.clientY);
    }
  });

  window.addEventListener("resize", () => {
    if (photoDialog?.open) {
      fitPhotoViewport();
    }
  });

  photoDialogViewport.addEventListener(
    "wheel",
    (event) => {
      if (!photoDialog?.open) {
        return;
      }

      event.preventDefault();
      setPhotoZoom(photoZoom * Math.exp(-event.deltaY * 0.0015), event.clientX, event.clientY);
    },
    { passive: false },
  );

  photoDialogViewport.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch" && photoZoom <= 1) {
      return;
    }
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    if (photoPointers.size === 0) {
      photoPointerMoved = false;
    }
    photoPointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
    });
    photoDialogViewport.setPointerCapture(event.pointerId);
    if (photoPointers.size === 2) {
      const [first, second] = Array.from(photoPointers.values());
      photoPinchState = {
        distance: Math.hypot(second.x - first.x, second.y - first.y),
        x: (first.x + second.x) / 2,
        y: (first.y + second.y) / 2,
      };
    }
    updatePhotoZoom();
  });

  photoDialogViewport.addEventListener("pointermove", (event) => {
    const pointer = photoPointers.get(event.pointerId);
    if (!pointer) {
      return;
    }

    event.preventDefault();
    const previousX = pointer.x;
    const previousY = pointer.y;
    if (Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY) > 5) {
      photoPointerMoved = true;
    }
    pointer.x = event.clientX;
    pointer.y = event.clientY;

    if (photoPointers.size >= 2) {
      const [first, second] = Array.from(photoPointers.values());
      const distance = Math.hypot(second.x - first.x, second.y - first.y);
      const midpointX = (first.x + second.x) / 2;
      const midpointY = (first.y + second.y) / 2;
      if (photoPinchState && photoPinchState.distance > 0) {
        setPhotoZoom(
          photoZoom * (distance / photoPinchState.distance),
          photoPinchState.x,
          photoPinchState.y,
        );
        photoPanX += midpointX - photoPinchState.x;
        photoPanY += midpointY - photoPinchState.y;
        updatePhotoZoom();
      }
      photoPinchState = { distance, x: midpointX, y: midpointY };
    } else if (photoZoom > 1) {
      photoPanX += event.clientX - previousX;
      photoPanY += event.clientY - previousY;
      updatePhotoZoom();
    }
  });

  const finishPhotoPointer = (event) => {
    photoPointers.delete(event.pointerId);
    if (photoPointerMoved) {
      photoIgnoreNextClick = true;
      window.setTimeout(() => {
        photoIgnoreNextClick = false;
      }, 0);
    }
    if (photoPointers.size < 2) {
      photoPinchState = null;
    }
    updatePhotoZoom();
  };
  photoDialogViewport.addEventListener("pointerup", finishPhotoPointer);
  photoDialogViewport.addEventListener("pointercancel", finishPhotoPointer);
}

function getMaximumPageScroll() {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

function updatePageScrollbar() {
  if (!pageScrollbarTrack || !pageScrollbarLine) {
    return;
  }

  const maximumScroll = getMaximumPageScroll();
  const progress = maximumScroll > 0 ? window.scrollY / maximumScroll : 0;
  pageScrollbarTrack.style.setProperty(
    "--scroll-offset",
    `${progress * pageScrollbarLine.clientHeight}px`,
  );
  pageScrollbarTrack.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
}

function scrollToPagePosition(clientY) {
  if (!pageScrollbarLine) {
    return;
  }

  const lineBounds = pageScrollbarLine.getBoundingClientRect();
  if (lineBounds.height === 0) {
    return;
  }

  const progress = Math.max(0, Math.min(1, (clientY - lineBounds.top) / lineBounds.height));
  window.scrollTo({ top: progress * getMaximumPageScroll(), behavior: "auto" });
}

function showSlide(index) {
  if (heroSlides.length === 0) {
    return;
  }

  activeSlideIndex = (index + heroSlides.length) % heroSlides.length;
  const activeSlide = heroSlides[activeSlideIndex];
  const caption = activeSlide.dataset.caption || "Project photo";

  heroSlides.forEach((slide, slideIndex) => {
    slide.classList.toggle("is-active", slideIndex === activeSlideIndex);
  });

  if (heroPhotoTrigger) {
    heroPhotoTrigger.setAttribute("aria-label", `View photo: ${caption}`);
  }
}

fieldCarousels.forEach((carousel) => {
  const frame = carousel.querySelector(".field-carousel-frame");
  const slides = Array.from(carousel.querySelectorAll(".field-carousel-slide"));
  const counter = carousel.querySelector(".field-carousel-counter");
  const previousButton = carousel.querySelector(".field-carousel-previous");
  const nextButton = carousel.querySelector(".field-carousel-next");
  const paginationButtons = Array.from(
    carousel.querySelectorAll(".field-carousel-pagination button"),
  );
  const configuredInterval = Number.parseInt(carousel.dataset.interval || "", 10);
  const autoplayInterval =
    Number.isFinite(configuredInterval) && configuredInterval > 0
      ? configuredInterval
      : fieldCarouselAutoplayInterval;
  if (!frame || slides.length === 0) {
    return;
  }

  let isDragging = false;
  let isInteracting = false;
  let didDrag = false;
  let activeIndex = 0;
  let dragStartX = 0;
  let dragStartScrollLeft = 0;

  const updateCounterAnnouncement = () => {
    if (!counter) {
      return;
    }

    const otherElementFocused = carousel.contains(document.activeElement);
    counter.setAttribute(
      "aria-live",
      prefersReducedMotion || otherElementFocused ? "polite" : "off",
    );
  };

  const shouldPauseAutoplay = () => {
    const bounds = carousel.getBoundingClientRect();
    const otherElementFocused = carousel.contains(document.activeElement);
    const mouseHoveringCarousel =
      window.matchMedia("(hover: hover)").matches && carousel.matches(":hover");

    return (
      isInteracting ||
      mouseHoveringCarousel ||
      otherElementFocused ||
      document.hidden ||
      photoDialog?.open === true ||
      bounds.bottom <= 0 ||
      bounds.top >= window.innerHeight
    );
  };

  const updateSlide = (index) => {
    activeIndex = Math.max(0, Math.min(index, slides.length - 1));
    slides.forEach((slide, slideIndex) => {
      const isActive = slideIndex === activeIndex;
      slide.classList.toggle("is-active", isActive);
      slide.setAttribute("aria-hidden", String(!isActive));
      slide.tabIndex = isActive ? 0 : -1;
    });

    paginationButtons.forEach((button, buttonIndex) => {
      if (buttonIndex === activeIndex) {
        button.setAttribute("aria-current", "true");
      } else {
        button.removeAttribute("aria-current");
      }
    });

    if (counter) {
      counter.textContent = `${activeIndex + 1} / ${slides.length}`;
    }
    updateCounterAnnouncement();
  };

  const goToSlide = (index) => {
    frame.scrollTo({
      left: index * frame.clientWidth,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  previousButton?.addEventListener("click", () => {
    goToSlide((activeIndex - 1 + slides.length) % slides.length);
  });
  nextButton?.addEventListener("click", () => {
    goToSlide((activeIndex + 1) % slides.length);
  });
  paginationButtons.forEach((button, index) => {
    button.addEventListener("click", () => goToSlide(index));
  });

  carousel.addEventListener("focusin", updateCounterAnnouncement);
  carousel.addEventListener("focusout", () => {
    window.requestAnimationFrame(updateCounterAnnouncement);
  });

  slides.forEach((slide, slideIndex) => {
    if (slide instanceof HTMLImageElement) {
      const caption = slide.alt || "Carousel photo";
      slide.setAttribute("role", "button");
      slide.setAttribute("aria-label", `View full-size photo: ${caption}`);
      slide.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") {
          return;
        }

        event.preventDefault();
        openPhotoViewer(slide.currentSrc || slide.src, caption, carousel);
      });
      return;
    }

    const title = slide.dataset.title || "Carousel information";
    slide.setAttribute("role", "group");
    slide.setAttribute("aria-label", `Slide ${slideIndex + 1} of ${slides.length}: ${title}`);
  });

  frame.addEventListener("click", (event) => {
    if (didDrag) {
      didDrag = false;
      return;
    }

    if (event.detail === 0) {
      return;
    }

    const clickedSlide =
      slides.find((slide) => slide.contains(event.target)) ?? slides[activeIndex];
    if (!(clickedSlide instanceof HTMLImageElement)) {
      return;
    }
    openPhotoViewer(clickedSlide.currentSrc || clickedSlide.src, clickedSlide.alt || "Carousel photo", carousel);
  });

  frame.addEventListener("scroll", () => {
    const slideWidth = frame.clientWidth;
    if (slideWidth > 0) {
      updateSlide(Math.round(frame.scrollLeft / slideWidth));
    }
  });

  frame.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }

    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const nextIndex = Math.max(
      0,
      Math.min(activeIndex + direction, slides.length - 1),
    );
    goToSlide(nextIndex);
  });

  frame.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    isInteracting = true;
    if (event.pointerType !== "mouse") {
      return;
    }

    isDragging = true;
    didDrag = false;
    dragStartX = event.clientX;
    dragStartScrollLeft = frame.scrollLeft;
    frame.classList.add("is-dragging");
    frame.setPointerCapture(event.pointerId);
  });

  frame.addEventListener("pointermove", (event) => {
    if (isDragging) {
      if (Math.abs(event.clientX - dragStartX) > 4) {
        didDrag = true;
      }
      frame.scrollLeft = dragStartScrollLeft - (event.clientX - dragStartX);
    }
  });

  const stopDrag = () => {
    isDragging = false;
    isInteracting = false;
    frame.classList.remove("is-dragging");
  };

  frame.addEventListener("pointerup", stopDrag);
  frame.addEventListener("pointercancel", stopDrag);
  frame.addEventListener("dragstart", (event) => event.preventDefault());
  updateSlide(0);

  if (carousel.dataset.autoplay !== "false" && !prefersReducedMotion && slides.length > 1) {
    window.setInterval(() => {
      if (shouldPauseAutoplay()) {
        return;
      }

      const nextIndex = (activeIndex + 1) % slides.length;
      frame.scrollTo({
        left: nextIndex * frame.clientWidth,
        behavior: nextIndex === 0 ? "auto" : "smooth",
      });
    }, autoplayInterval);
  }
});

if (pageScrollbarTrack && pageScrollbarLine) {
  let isDraggingScrollbar = false;
  let pendingPageScrollbarFrame = null;

  const schedulePageScrollbarUpdate = () => {
    if (pendingPageScrollbarFrame !== null) {
      return;
    }

    pendingPageScrollbarFrame = window.requestAnimationFrame(() => {
      pendingPageScrollbarFrame = null;
      updatePageScrollbar();
    });
  };

  pageScrollbarTrack.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    isDraggingScrollbar = true;
    pageScrollbarTrack.classList.add("is-dragging");
    pageScrollbarTrack.classList.add("is-pointer-focused");
    pageScrollbarTrack.setPointerCapture(event.pointerId);
    pageScrollbarTrack.focus({ preventScroll: true });
    scrollToPagePosition(event.clientY);
    event.preventDefault();
  });

  pageScrollbarTrack.addEventListener("pointermove", (event) => {
    if (isDraggingScrollbar) {
      scrollToPagePosition(event.clientY);
    }
  });

  const stopScrollbarDrag = () => {
    isDraggingScrollbar = false;
    pageScrollbarTrack.classList.remove("is-dragging");
  };

  pageScrollbarTrack.addEventListener("pointerup", stopScrollbarDrag);
  pageScrollbarTrack.addEventListener("pointercancel", stopScrollbarDrag);
  pageScrollbarTrack.addEventListener("blur", () => {
    pageScrollbarTrack.classList.remove("is-pointer-focused");
  });
  pageScrollbarTrack.addEventListener("keydown", (event) => {
    pageScrollbarTrack.classList.remove("is-pointer-focused");
    const currentScroll = window.scrollY;
    const maximumScroll = getMaximumPageScroll();
    const arrowStep = Math.max(40, window.innerHeight * 0.1);
    let targetScroll;

    switch (event.key) {
      case "ArrowUp":
        targetScroll = currentScroll - arrowStep;
        break;
      case "ArrowDown":
        targetScroll = currentScroll + arrowStep;
        break;
      case "PageUp":
        targetScroll = currentScroll - window.innerHeight * 0.9;
        break;
      case "PageDown":
        targetScroll = currentScroll + window.innerHeight * 0.9;
        break;
      case "Home":
        targetScroll = 0;
        break;
      case "End":
        targetScroll = maximumScroll;
        break;
      default:
        return;
    }

    event.preventDefault();
    window.scrollTo({
      top: Math.max(0, Math.min(targetScroll, maximumScroll)),
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  });

  window.addEventListener("scroll", schedulePageScrollbarUpdate, { passive: true });
  window.addEventListener("resize", schedulePageScrollbarUpdate);
  window.addEventListener("load", schedulePageScrollbarUpdate);
  updatePageScrollbar();
}

if (!prefersReducedMotion && "IntersectionObserver" in window) {
  const revealTargets = document.querySelectorAll(
    ".field-update-inner, .focus-heading, .metal-card, .closing-content, .presentation-heading, .presentation-outline, .strip-item, .overview-copy, .overview-visual",
  );
  revealTargets.forEach((target) => {
    const siblings = Array.from(target.parentElement.children).filter((child) =>
      child.matches(".strip-item, .metal-card"),
    );
    const index = siblings.indexOf(target);
    if (index > 0) {
      target.style.setProperty("--reveal-delay", `${index * 110}ms`);
    }
  });
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -6% 0px", threshold: 0.12 },
  );

  revealTargets.forEach((target) => {
    target.classList.add("motion-reveal");
    revealObserver.observe(target);
  });
}

if (!prefersReducedMotion) {
  const progressBar = document.createElement("div");
  progressBar.className = "scroll-progress";
  progressBar.setAttribute("aria-hidden", "true");
  document.body.prepend(progressBar);

  let progressFrame = 0;
  const updateProgress = () => {
    progressFrame = 0;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progressBar.style.transform = `scaleX(${ratio})`;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!progressFrame) progressFrame = requestAnimationFrame(updateProgress);
    },
    { passive: true },
  );
  window.addEventListener("resize", updateProgress);
  updateProgress();
}

if (heroPhotoTrigger) {
  heroPhotoTrigger.addEventListener("click", () => {
    const activeSlide = heroSlides[activeSlideIndex];
    if (activeSlide) {
      openPhotoViewer(activeSlide.src, activeSlide.dataset.caption || "Project photo", heroPhotoTrigger);
    }
  });
}

previousSlideButton?.addEventListener("click", () => {
  showSlide(activeSlideIndex - 1);
});

nextSlideButton?.addEventListener("click", () => {
  showSlide(activeSlideIndex + 1);
});

document.querySelectorAll(".field-photo-trigger").forEach((trigger) => {
  trigger.addEventListener("click", () => {
    const source = trigger.dataset.photoSrc;
    const caption = trigger.dataset.photoCaption;
    if (source && caption) {
      openPhotoViewer(source, caption, trigger.closest(".certifications"));
    }
  });
});

document.querySelectorAll(".brand-logo-trigger").forEach((trigger) => {
  trigger.addEventListener("click", () => {
    const logo = trigger.querySelector(".brand-logo");
    if (logo) {
      openPhotoViewer(logo.src, "V.A ROVIENG CO.,LTD logo");
    }
  });
});

projectMapTrigger?.addEventListener("click", () => {
  const map = projectMapTrigger.querySelector(".project-map");
  if (map) {
    openPhotoViewer(map.currentSrc || map.src, map.alt);
  }
});

if (photoDialogClose && photoDialog) {
  photoDialogClose.addEventListener("click", () => {
    photoDialog.close();
  });
}

if (photoDialog) {
  photoDialog.addEventListener("click", (event) => {
    if (event.target === photoDialog) {
      photoDialog.close();
    }
  });
}

showSlide(activeSlideIndex);

if (heroSlides.length > 1 && !prefersReducedMotion) {
  window.setInterval(() => {
    if (!document.hidden) {
      showSlide(activeSlideIndex + 1);
    }
  }, 5000);
}

if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch((error) => {
      console.error("Service worker registration failed:", error);
    });
  });
}

/* Cinematic motion layer */
(() => {
  if (prefersReducedMotion) return;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const splitWords = (root) => {
    let index = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const fragment = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              fragment.append(document.createTextNode(" "));
              return;
            }
            const outer = document.createElement("span");
            outer.className = "word";
            const inner = document.createElement("span");
            inner.className = "word-inner";
            inner.style.setProperty("--i", index++);
            inner.textContent = part;
            outer.append(inner);
            fragment.append(outer);
          });
          child.replaceWith(fragment);
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== "BR") {
          walk(child);
        }
      });
    };
    walk(root);
  };

  const headings = document.querySelectorAll(".hero h1, main h2");
  headings.forEach((heading) => {
    heading.setAttribute(
      "aria-label",
      Array.from(heading.childNodes)
        .map((node) => (node.tagName === "BR" ? " " : node.textContent))
        .join("")
        .replace(/\s+/g, " ")
        .trim(),
    );
    splitWords(heading);
    heading.classList.add("split-heading");
  });

  const heroHeading = document.querySelector(".hero h1");
  if (heroHeading) requestAnimationFrame(() => heroHeading.classList.add("is-inview"));

  const watch = (selector, onEnter, options = { threshold: 0.2 }) => {
    const targets = document.querySelectorAll(selector);
    if (!targets.length || !("IntersectionObserver" in window)) {
      targets.forEach(onEnter);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          onEnter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, options);
    targets.forEach((target) => observer.observe(target));
  };

  watch("main h2.split-heading", (el) => el.classList.add("is-inview"), {
    threshold: 0.4,
    rootMargin: "0px 0px -8% 0px",
  });

  const revealImages = new Map();
  document.querySelectorAll(".overview-visual, .metal-photo-trigger").forEach((el) => {
    el.classList.add("img-reveal");
    revealImages.set(el.parentElement, el);
  });
  const imageObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        revealImages.get(entry.target).classList.add("is-revealed");
        imageObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.2 },
  );
  revealImages.forEach((_, parent) => imageObserver.observe(parent));

  Array.from(document.querySelectorAll("strong"))
    .filter((el) => /^\d[\d.,]*\s*\S*$/.test(el.textContent.trim()) && /\d\.\d/.test(el.textContent))
    .forEach((el) => {
      const match = el.textContent.trim().match(/^([\d.,]+)(.*)$/);
      if (!match) return;
      const target = parseFloat(match[1].replace(/,/g, ""));
      const decimals = (match[1].split(".")[1] || "").length;
      const suffix = match[2];
      const finalText = el.textContent;
      el.textContent = `${(0).toFixed(decimals)}${suffix}`;
      const observer = new IntersectionObserver(
        (entries) => {
          if (!entries[0].isIntersecting) return;
          observer.disconnect();
          const start = performance.now();
          const duration = 2200;
          const tick = (now) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(2, -10 * t);
            el.textContent = `${(target * eased).toFixed(decimals)}${suffix}`;
            if (t < 1) requestAnimationFrame(tick);
            else el.textContent = finalText;
          };
          requestAnimationFrame(tick);
        },
        { threshold: 0.6 },
      );
      observer.observe(el);
    });

  const hero = document.querySelector(".hero");
  if (hero) {
    let pointerX = 0;
    let pointerY = 0;
    let frame = 0;
    const apply = () => {
      frame = 0;
      const rect = hero.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
      hero.style.setProperty("--sy", (progress * 100).toFixed(2));
      hero.style.setProperty("--px", pointerX.toFixed(3));
      hero.style.setProperty("--py", pointerY.toFixed(3));
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(apply);
    };
    window.addEventListener("scroll", request, { passive: true });
    if (finePointer) {
      hero.addEventListener("pointermove", (event) => {
        const rect = hero.getBoundingClientRect();
        pointerX = (event.clientX - rect.left) / rect.width - 0.5;
        pointerY = (event.clientY - rect.top) / rect.height - 0.5;
        request();
      });
    }
    apply();
  }

  if (finePointer) {
    document.querySelectorAll(".metal-card, .strip-item").forEach((card) => {
      const glow = document.createElement("span");
      glow.className = "card-glow";
      glow.setAttribute("aria-hidden", "true");
      card.prepend(glow);
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        card.style.setProperty("--my", `${event.clientY - rect.top}px`);
      });
    });

    document.querySelectorAll(".button").forEach((button) => {
      button.addEventListener("pointermove", (event) => {
        const rect = button.getBoundingClientRect();
        const dx = (event.clientX - (rect.left + rect.width / 2)) * 0.25;
        const dy = (event.clientY - (rect.top + rect.height / 2)) * 0.35;
        button.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      });
      button.addEventListener("pointerleave", () => {
        button.style.transform = "";
      });
    });
  }
})();
