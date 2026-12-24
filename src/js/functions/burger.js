import { disableScroll } from '../functions/disable-scroll.js';
import { enableScroll } from '../functions/enable-scroll.js';

(() => {
  const burger = document.querySelector('[data-burger]');
  const menu = document.querySelector('[data-menu]');
  const closeBtn = document.querySelector('[data-menu-close]');
  const menuItems = document.querySelectorAll('[data-menu-item]');

  if (!burger || !menu) return;

  const tabletMedia = window.matchMedia('(max-width: 1024px)');
  let isOpen = false;

  const setState = (open) => {
    if (isOpen === open) return;
    isOpen = open;

    burger.classList.toggle('burger--active', open);
    menu.classList.toggle('menu--active', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menu.setAttribute('aria-hidden', String(!open));

    if (open) {
      disableScroll();
      closeBtn?.focus({ preventScroll: true });
    } else {
      enableScroll();
      burger.focus({ preventScroll: true });
    }
  };

  burger.addEventListener('click', () => {
    setState(!isOpen);
  });

  closeBtn?.addEventListener('click', () => {
    setState(false);
  });

  menuItems.forEach((item) => {
    item.addEventListener('click', () => {
      setState(false);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) {
      setState(false);
    }
  });

  // При возврате на десктоп закрываем меню без скачка скролла
  tabletMedia.addEventListener('change', (event) => {
    if (!event.matches && isOpen) {
      setState(false);
    }
  });
})();
