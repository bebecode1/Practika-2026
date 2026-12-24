(() => {
  const TRANSITION_TIME = 650;

  const initSlider = (root) => {
    const track = root.querySelector('[data-slider-track]');
    if (!track) return;

    const slides = Array.from(track.querySelectorAll('[data-slider-slide]'))
      .filter((slide) => slide.parentElement === track);
    if (!slides.length) return;

    const viewport = track.parentElement;
    const dotsHost = root.querySelector('[data-slider-dots]');
    const prevBtn = root.querySelector('[data-slider-prev]');
    const nextBtn = root.querySelector('[data-slider-next]');

    const count = slides.length;
    const isCyclic = root.hasAttribute('data-slider-clone');
    const staticWidth = root.dataset.sliderStatic === 'mobile' ? 576 : 0;
    const autoplayDelay = Number.parseInt(root.dataset.sliderAutoplay, 10) || 0;

    const dots = [];
    let clones = [];
    let perView = 1;
    let index = 0;
    let isStatic = false;
    let timer = null;
    let wrapTimer = null;
    let rafId = null;

    if (dotsHost) {
      dotsHost.textContent = '';
      for (let i = 0; i < count; i += 1) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'slider__dot';
        dot.setAttribute('aria-label', `Слайд ${i + 1}`);
        dot.addEventListener('click', () => {
          if (isStatic) return;
          userNavigate(() => goTo(i));
        });
        dotsHost.append(dot);
        dots.push(dot);
      }
    }

    const getGap = () => {
      const styles = window.getComputedStyle(track);
      const gap = Number.parseFloat(styles.columnGap || styles.gap);
      return Number.isFinite(gap) ? gap : 0;
    };

    const isStaticViewport = () => staticWidth > 0 && window.innerWidth <= staticWidth;

    const measurePerView = () => {
      if (!slides[0]) return 1;
      const slideWidth = slides[0].getBoundingClientRect().width;
      if (!slideWidth) return 1;
      const gap = getGap();
      const width = viewport.clientWidth;
      return Math.max(1, Math.min(count, Math.round((width + gap) / (slideWidth + gap))));
    };

    const updateDots = () => {
      const active = ((index % count) + count) % count;
      dots.forEach((dot, i) => {
        const isActive = i === active;
        dot.classList.toggle('slider__dot--active', isActive);
        if (isActive) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });
    };

    const removeClones = () => {
      clones.forEach((clone) => clone.remove());
      clones = [];
    };

    const addClones = (amount) => {
      for (let i = 0; i < amount; i += 1) {
        const clone = slides[i % count].cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        clone.removeAttribute('data-slider-slide');
        clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
        track.append(clone);
        clones.push(clone);
      }
    };

    const getStep = () => {
      if (!slides[0]) return 0;
      return slides[0].getBoundingClientRect().width + getGap();
    };

    function onWrapEnd(event) {
      if (event.target === track && event.propertyName === 'transform') finishWrap();
    }

    function finishWrap() {
      if (wrapTimer) {
        clearTimeout(wrapTimer);
        wrapTimer = null;
      }
      track.removeEventListener('transitionend', onWrapEnd);
      if (index !== count) return;
      track.style.transition = 'none';
      track.style.transform = 'translate3d(0, 0, 0)';
      index = 0;
      updateDots();
      void track.offsetWidth;
      track.style.transition = '';
    }

    function goTo(nextIndex, animate = true) {
      if (isStatic) return;
      if (index === count) finishWrap();

      const maxIndex = isCyclic ? count : Math.max(0, count - perView);
      index = Math.min(Math.max(nextIndex, 0), maxIndex);

      track.style.transition = animate ? '' : 'none';
      track.style.transform = `translate3d(-${index * getStep()}px, 0, 0)`;
      updateDots();

      if (isCyclic && index === count) {
        track.removeEventListener('transitionend', onWrapEnd);
        if (animate) {
          track.addEventListener('transitionend', onWrapEnd);
          wrapTimer = setTimeout(finishWrap, TRANSITION_TIME + 120);
        } else {
          finishWrap();
        }
      } else if (!animate) {
        void track.offsetWidth;
        track.style.transition = '';
      }
    }

    const next = () => {
      if (isStatic) return;
      if (index === count) finishWrap();

      if (isCyclic) {
        goTo(index >= count - 1 ? count : index + 1, true);
      } else {
        const maxIndex = Math.max(0, count - perView);
        goTo(index >= maxIndex ? 0 : index + 1, true);
      }
    };

    const prev = () => {
      if (isStatic) return;
      if (index === count) finishWrap();

      if (isCyclic) {
        if (index <= 0) {
          if (wrapTimer) {
            clearTimeout(wrapTimer);
            wrapTimer = null;
          }
          track.removeEventListener('transitionend', onWrapEnd);
          track.style.transition = 'none';
          index = count;
          track.style.transform = `translate3d(-${index * getStep()}px, 0, 0)`;
          updateDots();
          void track.offsetWidth;
          goTo(count - 1, true);
        } else {
          goTo(index - 1, true);
        }
      } else {
        const maxIndex = Math.max(0, count - perView);
        goTo(index <= 0 ? maxIndex : index - 1, true);
      }
    };

    const stopAutoplay = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    const startAutoplay = () => {
      stopAutoplay();
      if (!autoplayDelay || isStatic || count <= 1) return;
      timer = setInterval(() => {
        if (!document.hidden) next();
      }, autoplayDelay);
    };

    const userNavigate = (fn) => {
      fn();
      startAutoplay();
    };

    const enterStatic = () => {
      isStatic = true;
      stopAutoplay();
      if (index === count) finishWrap();
      removeClones();
      track.style.transition = 'none';
      track.style.transform = '';
      index = 0;
      updateDots();
      void track.offsetWidth;
      track.style.transition = '';
    };

    const leaveStatic = () => {
      isStatic = false;
      perView = measurePerView();
      removeClones();
      if (isCyclic) addClones(perView);
      index = 0;
      goTo(0, false);
      startAutoplay();
    };

    prevBtn?.addEventListener('click', () => userNavigate(prev));
    nextBtn?.addEventListener('click', () => userNavigate(next));

    if (isStaticViewport()) {
      isStatic = true;
      updateDots();
    } else {
      perView = measurePerView();
      if (isCyclic) addClones(perView);
      goTo(0, false);
      startAutoplay();
    }

    const onResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        const shouldBeStatic = isStaticViewport();

        if (shouldBeStatic) {
          if (!isStatic) enterStatic();
          return;
        }

        if (isStatic) {
          leaveStatic();
          return;
        }

        const newPerView = measurePerView();
        if (newPerView !== perView) {
          perView = newPerView;
          removeClones();
          if (isCyclic) addClones(perView);
          if (index === count) finishWrap();
          index = isCyclic ? Math.min(index, count - 1) : Math.min(index, Math.max(0, count - perView));
          goTo(index, false);
          startAutoplay();
        } else {
          goTo(index, false);
        }
      });
    };

    window.addEventListener('resize', onResize);
  };

  document.querySelectorAll('[data-slider]').forEach(initSlider);
})();
