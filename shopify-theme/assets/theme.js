/* minhaprotese.com.br — theme.js
   Comportamentos globais leves (sem framework).
*/
(function () {
  'use strict';

  // -------- Menu mobile -------- //
  var toggle = document.querySelector('[data-mobile-menu-toggle]');
  var mobile = document.querySelector('[data-mobile-menu]');
  if (toggle && mobile) {
    toggle.addEventListener('click', function () {
      var hidden = mobile.hasAttribute('hidden');
      if (hidden) mobile.removeAttribute('hidden'); else mobile.setAttribute('hidden', '');
      toggle.setAttribute('aria-expanded', hidden ? 'true' : 'false');
    });
  }

  // -------- Ajax cart count -------- //
  function refreshCartCount () {
    fetch('/cart.js', { headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (cart) {
        var el = document.querySelector('[data-cart-count]');
        if (!el) return;
        el.textContent = cart.item_count;
        el.style.display = cart.item_count > 0 ? 'inline-flex' : 'none';
      })
      .catch(function () {});
  }

  // Adicionar ao carrinho via fetch para evitar reload
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form.matches('[data-product-form]')) return;
    e.preventDefault();
    var btn = form.querySelector('[data-add-to-cart]');
    var originalLabel = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = 'Adicionando…'; }

    var fd = new FormData(form);
    fetch('/cart/add.js', { method: 'POST', body: fd, headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json().then(function (data) { return { ok: r.ok, data: data }; }); })
      .then(function (res) {
        if (!res.ok) throw res.data;
        if (btn) btn.textContent = 'Adicionado ✓';
        refreshCartCount();
        setTimeout(function () {
          if (btn) { btn.disabled = false; btn.textContent = originalLabel; }
        }, 1600);
      })
      .catch(function (err) {
        if (btn) { btn.disabled = false; btn.textContent = originalLabel; }
        alert((err && err.description) || 'Não foi possível adicionar agora. Tente novamente em instantes.');
      });
  });

  // -------- Filtros de coleção -------- //
  var sortSelect = document.querySelector('[data-sort]');
  if (sortSelect) {
    sortSelect.addEventListener('change', function () {
      var url = new URL(window.location.href);
      url.searchParams.set('sort_by', sortSelect.value);
      window.location.href = url.toString();
    });
  }

  document.querySelectorAll('[data-filter]').forEach(function (input) {
    input.addEventListener('change', function () {
      var url = new URL(window.location.href);
      var key = 'filter.v.' + input.getAttribute('data-filter') + '.' + input.value;
      if (input.checked) url.searchParams.append(key, '1');
      else url.searchParams.delete(key);
      window.location.href = url.toString();
    });
  });

  // -------- Carrossel de banners (v2) -------- //
  // Portado de docs/app/app.js › initCarousel: auto-play, setas, dots, swipe,
  // pausa no hover e quando a aba fica oculta. Reinicia ao editar no editor de tema.
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initCarousel (root) {
    if (!root || root.__mpCarousel) return;
    var slides = root.querySelectorAll('.hero-carousel__slide');
    var dots = root.querySelectorAll('.hero-carousel__dot');
    var total = slides.length;
    if (total === 0) return;
    var current = 0;
    var timer = null;
    var interval = parseInt(root.getAttribute('data-interval'), 10) || 6000;

    function go (idx) {
      current = (idx + total) % total;
      for (var i = 0; i < total; i++) {
        var active = i === current;
        slides[i].classList.toggle('is-active', active);
        slides[i].setAttribute('aria-hidden', active ? 'false' : 'true');
        slides[i].querySelectorAll('a').forEach(function (a) { a.tabIndex = active ? 0 : -1; });
      }
      dots.forEach(function (d, i) {
        d.classList.toggle('is-active', i === current);
        d.setAttribute('aria-selected', i === current ? 'true' : 'false');
      });
    }
    function stop () { if (timer) { clearInterval(timer); timer = null; } }
    function play () {
      stop();
      if (total < 2 || reduceMotion) return;
      timer = setInterval(function () { go(current + 1); }, interval);
    }

    var prevBtn = root.querySelector('[data-prev]');
    var nextBtn = root.querySelector('[data-next]');
    if (prevBtn) prevBtn.addEventListener('click', function () { go(current - 1); play(); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(current + 1); play(); });
    dots.forEach(function (d) {
      d.addEventListener('click', function () { go(parseInt(d.getAttribute('data-goto'), 10)); play(); });
    });

    root.addEventListener('mouseenter', stop);
    root.addEventListener('mouseleave', play);
    root.addEventListener('focusin', stop);
    root.addEventListener('focusout', play);

    var startX = 0, startY = 0;
    root.addEventListener('touchstart', function (e) {
      startX = e.touches[0].clientX; startY = e.touches[0].clientY; stop();
    }, { passive: true });
    root.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - startX;
      var dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? current + 1 : current - 1);
      play();
    }, { passive: true });

    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else play(); });

    root.__mpCarousel = { go: go, stop: stop, play: play };
    go(0);
    play();
  }

  document.querySelectorAll('[data-carousel]').forEach(initCarousel);

  // Editor de tema: reinicia ao recarregar a seção e mostra o slide selecionado
  document.addEventListener('shopify:section:load', function (e) {
    e.target.querySelectorAll('[data-carousel]').forEach(initCarousel);
  });
  document.addEventListener('shopify:block:select', function (e) {
    var root = e.target.closest('[data-carousel]');
    if (!root || !root.__mpCarousel) return;
    root.__mpCarousel.stop();
    root.__mpCarousel.go(parseInt(e.target.getAttribute('data-slide'), 10) || 0);
  });
  document.addEventListener('shopify:block:deselect', function (e) {
    var root = e.target.closest('[data-carousel]');
    if (root && root.__mpCarousel) root.__mpCarousel.play();
  });

  refreshCartCount();
})();
