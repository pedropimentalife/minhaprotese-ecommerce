/* minhaprotese.com.br — SPA v3 com brand pack oficial
 * Navy/Blue/Orange · Manrope/Inter · Categorias por tipo de produto
 * Mantém: catálogo consolidado (parent + variants), carrinho via WhatsApp, chat IA
 */
(function () {
  'use strict';

  const WHATSAPP = '5511971707515';
  const CART_KEY = 'mp_cart_v3';

  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));
  const money = v => v ? `R$ ${parseFloat(v).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}` : '';
  // Parcelas: fora da tela até a loja definir quantas são sem juros (ver revisão de textos).
  const installment = v => v && parseFloat(v) > 100 ? `ou 12x de R$ ${(parseFloat(v) / 12).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')}` : '';
  const slug = s => (s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w-]+/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'');
  const esc = s => (s||'').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const titlecaseSmart = s => {
    if (!s) return s;
    if (s === s.toUpperCase() && s.length > 4) {
      return s.toLowerCase().split(' ').map(w => {
        if (w.match(/^\d/) || w.length <= 2 || w.match(/^[a-z]\d/i)) return w;
        return w[0].toUpperCase() + w.slice(1);
      }).join(' ');
    }
    return s;
  };

  // Mapeamento de categorias por keywords no título
  const CATEGORIES = {
    'proteses': {
      title: 'Próteses',
      subtitle: 'Pés, joelhos, liners e encaixes',
      keywords: ['liner', 'pé ', 'pe ', 'joelho', 'encaixe', 'soquete', 'adaptador', 'pino', 'shuttle', 'taleo', 'triton', 'sach', 'pro-flex', 'proflex', 'iceross', 'alpha', 'aspire', 'meta core', 'meta arc', 'meta flow', 'tubo', 'pirâmide', 'piramide'],
      icon: 'M12 2v6m0 8v6M2 12h6m8 0h6'
    },
    'orteses': {
      title: 'Órteses',
      subtitle: 'Joelheiras, tornozeleiras e órteses AFO',
      keywords: ['joelheira', 'tornozeleira', 'órtese', 'ortese', 'afo', 'xtern', 'palmilha', 'cinta', 'imobilizador', 'munhequeira', 'tornozelo madeira'],
      icon: 'M9 3h6l-1 4h-4z M7 7h10l-2 14H9z'
    },
    'mobilidade': {
      title: 'Mobilidade',
      subtitle: 'Cadeiras, andadores e muletas',
      keywords: ['cadeira', 'scooter', 'andador', 'muleta', 'bengala', 'cadeirante'],
      icon: 'M6 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 7h10l2 10h-14z'
    },
    'acessorios': {
      title: 'Acessórios',
      subtitle: 'Meias, capas e cuidados com o coto',
      keywords: ['capa', 'meia', 'cobertura', 'cosmetic', 'cosmétic', 'creme', 'spray', 'fita', 'bandagem', 'gel para', 'óleo', 'oleo', 'limpa', 'higiene', 'reposição', 'reposicao'],
      icon: 'M4 7h16v13H4z M9 4h6v3H9z'
    },
  };

  // Atalhos por tipo de peça (a categoria Próteses concentra a maior parte do catálogo)
  const TYPES = {
    'pes':         { title: 'Pés',             re: /\bpes?\b/ },
    'joelhos':     { title: 'Joelhos',         re: /\bjoelhos?\b/ },
    'liners':      { title: 'Liners',          re: /\bliners?\b/ },
    'encaixes':    { title: 'Encaixes',        re: /\b(encaixes?|soquetes?)\b/ },
    'adaptadores': { title: 'Adaptadores',     re: /\badaptador(es)?\b/ },
    'meias':       { title: 'Meias para coto', re: /\bmeias?\b/ },
  };
  const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  function categorize(product) {
    const hay = (product.title + ' ' + (product.variants?.[0]?.original_name || '')).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
    for (const [key, cat] of Object.entries(CATEGORIES)) {
      if (cat.keywords.some(kw => hay.includes(kw.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'')))) {
        return key;
      }
    }
    return 'proteses'; // default
  }

  const VENDOR_META = {
    'Össur':        { origin: 'Islândia',  desc: 'Pés Pro-Flex, joelhos Aspire, liners Iceross.' },
    'Ottobock':     { origin: 'Alemanha',  desc: 'Joelhos 3R80, C-Leg, pés SACH e Taleo.' },
    'WillowWood':   { origin: 'EUA',       desc: 'Liners Alpha e pés META em fibra de carbono.' },
    'ALPS':         { origin: 'EUA',       desc: 'Liners em gel e silicone para nível K2-K4.' },
    'Polior':       { origin: 'Brasil',    desc: 'Componentes modulares e adaptadores.' },
    'ProKinetics':  { origin: 'Brasil',    desc: 'Articulações, liners SUPREME e VACUUM.' },
    'Ortho Pauher': { origin: 'Brasil',    desc: 'Meias para coto, órteses e acessórios.' },
    'Ethnos':       { origin: 'Brasil',    desc: 'Sistema VIP de válvulas e kits RevoFit.' },
    'Circleg':      { origin: 'Suíça',     desc: 'Joelho e pé dinâmico modulares.' },
    'TuboMed':      { origin: 'Canadá',    desc: 'Órteses AFO externas XTERN.' },
  };

  let CATALOG = [];
  let CART = JSON.parse(localStorage.getItem(CART_KEY) || '[]');

  async function init() {
    const res = await fetch('../data/catalog.json');
    CATALOG = (await res.json()).map(p => ({
      ...p,
      title: titlecaseSmart(p.title),
      category: categorize(p),
    }));
    updateCartBadge();
    window.addEventListener('hashchange', route);
    route();
  }

  function route() {
    const h = (location.hash || '#').slice(1);
    const [section, param] = h.split('?')[0].split('/').filter(Boolean);
    markActiveTab(section);
    if (section === 't') return renderType(param);
    if (section === 'categorias') return renderCategoriesHub();
    if (section === 'p') return renderProduct(param);
    if (section === 'cat') return renderCategory(param);
    if (section === 'c') return renderCollection(param);
    if (section === 'cart') return renderCart();
    if (section === 'brands') return renderBrandsHub();
    if (section === 'como-comprar') { renderHome(); document.getElementById('como-comprar')?.scrollIntoView(); return; }
    if (section === 'search') return renderSearch(new URLSearchParams(location.hash.split('?')[1] || '').get('q'));
    renderHome();
  }

  function updateCartBadge() {
    const total = CART.reduce((a, b) => a + (b.qty || 1), 0);
    $$('[data-cart-count]').forEach(el => {
      el.textContent = total;
      el.style.display = total > 0 ? 'inline-flex' : 'none';
    });
  }

  function addToCart(p, v, q) {
    const lineKey = `${p.handle}::${v.sku}`;
    const existing = CART.find(c => c.key === lineKey);
    if (existing) existing.qty += q;
    else CART.push({
      key: lineKey,
      handle: p.handle,
      title: p.title,
      variantLabel: v.value,
      variantAxis: p.variant_axis,
      sku: v.sku,
      price: v.price || p.price_min,
      image: p.image,
      qty: q,
    });
    localStorage.setItem(CART_KEY, JSON.stringify(CART));
    updateCartBadge();
  }

  function markActiveTab(section) {
    const tab = !section ? 'home' : section;
    $$('.tabbar [data-tab]').forEach(a => a.classList.toggle('is-active', a.dataset.tab === tab));
  }

  // ============================================================
  //  HOME
  // ============================================================
  const ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>';
  const WPP_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l1.65-4.94A8 8 0 1 1 8 19.55L3 21z"/></svg>';
  const wppLink = msg => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;

  // Mensagens prontas: o cliente só envia, e o vendedor já recebe o contexto.
  const MSG = {
    geral: 'Olá! Vim pelo site minhaprotese.com.br e quero ajuda para escolher um produto.',
    foto: 'Olá! Vim pelo site e não sei qual peça serve na minha prótese. Posso mandar uma foto?',
    modelo: 'Olá! Não achei no site o modelo que procuro. Vocês podem verificar para mim?',
  };
  function productMsg(p, v, qty) {
    const hasVariants = p.variants && p.variants.length > 1;
    const opt = hasVariants && v.value && v.value !== v.sku && v.value !== 'Único'
      ? `, ${(p.variant_axis || 'opção').toLowerCase()} ${v.value}` : '';
    const price = v.price || p.price_min;
    const units = qty > 1 ? ` Preciso de ${qty} unidades.` : '';
    if (!price) return `Olá! Quero um orçamento do ${p.title}${opt} (código ${v.sku}).${units}\n${location.href}`;
    return `Olá! Vi no site o ${p.title}${opt} (código ${v.sku}), por ${money(price)}.${units} Quero confirmar se serve para o meu caso e qual é o prazo de entrega.\n${location.href}`;
  }

  function categoryCards() {
    return `
      <div class="categories categories--main">
        ${Object.entries(CATEGORIES).map(([key, cat]) => {
          const count = CATALOG.filter(p => p.category === key).length;
          if (count === 0) return '';
          return `
            <a href="#cat/${key}" class="category-card">
              <img src="assets/cat-${key}.png" alt="" class="category-card__illustration" width="84" height="110" loading="lazy">
              <div class="category-card__body">
                <h3 class="category-card__title">${cat.title}</h3>
                <span class="category-card__subtitle">${cat.subtitle}</span>
                <span class="category-card__count">${count} produtos</span>
              </div>
              <span class="category-card__arrow">${ARROW}</span>
            </a>
          `;
        }).join('')}
      </div>
    `;
  }

  function typeChips() {
    return Object.entries(TYPES).map(([k, t]) => `<a class="chip" href="#t/${k}">${t.title}</a>`).join('');
  }

  function renderHome() {
    const featured = CATALOG.filter(p => p.image && p.price_min).slice(0, 8);

    $('#main').innerHTML = `
      <!-- HERO -->
      <section class="hero">
        <div class="container hero__grid">
          <div>
            <h1>Tecnologia e cuidado para <em>cada passo</em> da sua jornada.</h1>
            <p class="lead">Pés, joelhos, liners, encaixes e acessórios de marcas como Ottobock, Össur e Polior. Você tira as dúvidas, confirma se a peça serve e fecha o pedido pelo WhatsApp.</p>
            <div class="hero__cta">
              <a href="${wppLink(MSG.geral)}" target="_blank" rel="noopener" class="btn btn--whatsapp btn--lg">${WPP_ICON} Falar com um especialista</a>
              <a href="#cat/proteses" class="btn btn--secondary btn--lg">Ver catálogo</a>
            </div>
            <div class="hero__shortcuts">
              <span class="hero__shortcuts-label">Ir direto para</span>
              ${typeChips()}
            </div>
          </div>
          <div class="hero__visual">
            <img src="assets/hero-jornada.jpg" alt="Pessoa caminhando ao ar livre com prótese transtibial" width="775" height="556">
          </div>
        </div>
      </section>

      <!-- FAIXA DE CONFIANÇA -->
      <div class="container">
        <div class="trust-strip">
          <div class="trust-strip__item">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="m9 12 2 2 4-4"/></svg>
            <span><strong>Você só paga depois da conversa</strong>A equipe confirma tudo antes</span>
          </div>
          <div class="trust-strip__item">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M2 10h20"/></svg>
            <span><strong>Pix ou cartão</strong>Link de pagamento enviado pelo WhatsApp</span>
          </div>
          <div class="trust-strip__item">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h12v9H3z"/><path d="M15 10h4l2 3v3h-6"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>
            <span><strong>Entrega para todo o Brasil</strong>Com nota fiscal</span>
          </div>
          <div class="trust-strip__item">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-7a9 9 0 0 1 18 0v7"/><path d="M3 15h3v6H4a1 1 0 0 1-1-1v-5z"/><path d="M21 15h-3v6h2a1 1 0 0 0 1-1v-5z"/></svg>
            <span><strong>Atendimento humano</strong>Quem responde entende de prótese</span>
          </div>
        </div>
      </div>

      <!-- CATEGORIAS -->
      <section class="section">
        <div class="container">
          <div class="section-head section-head--row">
            <h2>Compre por categoria</h2>
            <a href="#brands">Ver todas as marcas</a>
          </div>
          ${categoryCards()}
        </div>
      </section>

      <!-- PRODUTOS EM DESTAQUE -->
      <section class="section section--soft">
        <div class="container">
          <div class="section-head section-head--row">
            <h2>Destaques do catálogo</h2>
            <a href="#c/todos">Ver todos</a>
          </div>
          <div class="products">
            ${featured.map(productCard).join('')}
          </div>
        </div>
      </section>

      <!-- COMO FUNCIONA A COMPRA -->
      <section class="section" id="como-comprar">
        <div class="container">
          <div class="section-head section-head--row">
            <h2>Como funciona a compra</h2>
          </div>
          <ol class="steps">
            <li><strong>Escolha o produto</strong>Ou mande uma foto da peça que você usa hoje.</li>
            <li><strong>Fale com um especialista</strong>Ele confirma compatibilidade, prazo e frete pelo WhatsApp.</li>
            <li><strong>Pague e acompanhe</strong>Você recebe o link de pagamento e, depois, o código de rastreio.</li>
          </ol>
        </div>
      </section>

      <!-- AJUDA -->
      <section class="help-band">
        <div class="container help-band__inner">
          <div>
            <h2>Não sabe qual peça serve na sua prótese?</h2>
            <p>Mande uma foto ou o modelo da peça que você usa hoje. Um especialista indica as opções compatíveis.</p>
          </div>
          <a href="${wppLink(MSG.foto)}" target="_blank" rel="noopener" class="btn btn--whatsapp btn--lg">${WPP_ICON} Falar com um especialista</a>
        </div>
      </section>
    `;
    window.scrollTo(0, 0);
  }

  // ============================================================
  //  CATEGORIAS (atalho do menu inferior) e TIPOS DE PEÇA
  // ============================================================
  function renderCategoriesHub() {
    $('#main').innerHTML = `
      <section class="section">
        <div class="container">
          <div class="section-head">
            <span class="eyebrow">Catálogo</span>
            <h1 style="font-size: clamp(30px, 5vw, 48px);">Categorias</h1>
          </div>
          ${categoryCards()}
          <h2 style="font-size: 20px; margin: 40px 0 16px;">Por tipo de peça</h2>
          <div style="display: flex; flex-wrap: wrap; gap: 10px;">${typeChips()}</div>
        </div>
      </section>
    `;
    window.scrollTo(0, 0);
  }

  function renderType(key) {
    const t = TYPES[key];
    if (!t) return renderHome();
    return renderProductGrid({
      title: t.title,
      subtitle: '',
      eyebrow: 'Tipo de peça',
      products: CATALOG.filter(p => t.re.test(norm(p.title))),
      breadcrumb: t.title,
    });
  }

  // ============================================================
  //  HUB DE MARCAS
  // ============================================================
  function renderBrandsHub() {
    const vendors = Object.keys(VENDOR_META);
    $('#main').innerHTML = `
      <div class="container">
        <nav class="breadcrumb">
          <a href="#">Início</a>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><polyline points="9 6 15 12 9 18"/></svg>
          <span>Marcas</span>
        </nav>

        <header style="padding-bottom: 32px; margin-bottom: 40px;">
          <span class="eyebrow">Catálogo por fabricante</span>
          <h1 style="font-size: clamp(36px, 5vw, 52px); margin-top: 8px;">Todas as marcas</h1>
          <p class="lead" style="margin-top: 12px;">Produtos originais, com nota fiscal e garantia do fabricante.</p>
        </header>

        <div class="categories">
          ${vendors.map(v => {
            const count = CATALOG.filter(p => p.vendor === v).length;
            if (count === 0) return '';
            const meta = VENDOR_META[v];
            return `
              <a href="#c/vendor-${slug(v)}" class="category-card">
                <div>
                  <span style="font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-muted);">${esc(meta.origin)}</span>
                  <h3 class="category-card__title" style="margin-top: 6px;">${esc(v)}</h3>
                  <span class="category-card__subtitle">${esc(meta.desc)}</span>
                </div>
                <span class="category-card__count">${count} produtos</span>
                <span class="category-card__arrow">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                </span>
              </a>
            `;
          }).join('')}
        </div>
      </div>
    `;
    window.scrollTo(0, 0);
  }

  // ============================================================
  //  CATEGORIA (Próteses/Órteses/Mobilidade/Acessórios/Ofertas)
  // ============================================================
  function renderCategory(key) {
    let products, title, subtitle;

    if (key === 'ofertas') {
      products = CATALOG.filter(p => p.image && p.price_min);
      title = 'Destaques do catálogo';
      subtitle = 'Produtos com foto e preço publicados no site.';
    } else if (CATEGORIES[key]) {
      products = CATALOG.filter(p => p.category === key);
      title = CATEGORIES[key].title;
      subtitle = CATEGORIES[key].subtitle;
    } else {
      return renderHome();
    }

    return renderProductGrid({
      title, subtitle,
      eyebrow: 'Categoria',
      products,
      breadcrumb: title,
    });
  }

  function renderCollection(param) {
    let products = CATALOG;
    let title = 'Todo o catálogo';
    let eyebrow = 'Catálogo';

    if (param && param.startsWith('vendor-')) {
      const v = decodeURIComponent(param.slice(7));
      products = CATALOG.filter(p => slug(p.vendor) === v);
      title = products[0]?.vendor || v;
      eyebrow = 'Marca';
    }

    return renderProductGrid({ title, subtitle: '', eyebrow, products, breadcrumb: title });
  }

  function renderProductGrid({ title, subtitle, eyebrow, products, breadcrumb }) {
    products = [...products].sort((a, b) => {
      const sa = (a.image ? 4 : 0) + (a.status === 'active' ? 2 : 0) + (a.price_min ? 1 : 0);
      const sb = (b.image ? 4 : 0) + (b.status === 'active' ? 2 : 0) + (b.price_min ? 1 : 0);
      if (sa !== sb) return sb - sa;
      return a.title.localeCompare(b.title, 'pt-BR');
    });

    const vendors = uniqBy(products, p => p.vendor).map(p => p.vendor).filter(Boolean);

    $('#main').innerHTML = `
      <div class="container">
        <nav class="breadcrumb">
          <a href="#">Início</a>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><polyline points="9 6 15 12 9 18"/></svg>
          <span>${esc(breadcrumb)}</span>
        </nav>

        <header style="padding-bottom: 32px; border-bottom: 1px solid var(--border); margin-bottom: 40px;">
          <span class="eyebrow">${esc(eyebrow)}</span>
          <h1 style="font-size: clamp(36px, 5vw, 52px); margin-top: 8px;">${esc(title)}</h1>
          ${subtitle ? `<p class="lead" style="margin-top: 8px;">${esc(subtitle)}</p>` : ''}
          <p class="meta" style="margin-top: 12px;">${products.length} produtos</p>
        </header>

        <div class="collection-layout">
          <aside class="facets" aria-label="Filtros">
            ${vendors.length > 1 ? `
              <h4>Marca</h4>
              <ul>
                ${vendors.slice(0, 12).map(v => `<li><a href="#c/vendor-${slug(v)}">${esc(v)} <span>${products.filter(p => p.vendor===v).length}</span></a></li>`).join('')}
              </ul>
            ` : ''}
            <h4>Categorias</h4>
            <ul>
              ${Object.entries(CATEGORIES).map(([k, c]) => `<li><a href="#cat/${k}">${c.title}</a></li>`).join('')}
            </ul>
          </aside>

          <div>
            <div class="products">
              ${products.slice(0, 60).map(productCard).join('')}
            </div>
            ${products.length > 60 ? `
              <div class="text-center" style="margin-top: 40px;">
                <a href="#search?q=${encodeURIComponent(title)}" class="btn btn--secondary">Ver mais (${products.length - 60} restantes)</a>
              </div>
            ` : ''}
            <p class="listing-help">Não achou o modelo? Nem tudo está no site. <a href="${wppLink(MSG.modelo)}" target="_blank" rel="noopener">Mande o nome ou o código da peça no WhatsApp.</a></p>
          </div>
        </div>
      </div>
    `;
    window.scrollTo(0, 0);
  }

  // ============================================================
  //  PRODUTO
  // ============================================================
  function renderProduct(handle) {
    const p = CATALOG.find(x => x.handle === handle);
    if (!p) {
      $('#main').innerHTML = `<section class="section"><div class="container">
        <h1 style="font-size: clamp(28px, 4vw, 40px);">Não encontramos este produto</h1>
        <p class="lead" style="margin: 12px 0 24px;">Ele pode ter saído do site. Pergunte no WhatsApp se ainda temos.</p>
        <div style="display: flex; gap: 12px; flex-wrap: wrap;">
          <a href="${wppLink(`Olá! Abri um link de produto que não está mais no site. Vocês ainda têm?\n${location.href}`)}" target="_blank" rel="noopener" class="btn btn--whatsapp">${WPP_ICON} Perguntar no WhatsApp</a>
          <a href="#categorias" class="btn btn--secondary">Ver catálogo</a>
        </div>
      </div></section>`;
      return;
    }
    const hasVariants = p.variants && p.variants.length > 1;
    const related = CATALOG.filter(x => x.vendor === p.vendor && x.handle !== p.handle && x.image && x.price_min).slice(0, 4);

    $('#main').innerHTML = `
      <div class="container">
        <nav class="breadcrumb">
          <a href="#">Início</a>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><polyline points="9 6 15 12 9 18"/></svg>
          <a href="#c/vendor-${slug(p.vendor)}">${esc(p.vendor)}</a>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><polyline points="9 6 15 12 9 18"/></svg>
          <span>${esc(p.title.slice(0, 50))}${p.title.length > 50 ? '…' : ''}</span>
        </nav>

        <div class="product-page">
          <div class="product-gallery">
            <div class="product-gallery__main">
              ${p.image ? `<img src="${p.image}" alt="${esc(p.title)}">` : `<span class="meta" style="text-align: center; padding: 0 24px;">Ainda sem foto no site.<br><a href="${wppLink(`Olá! Vocês podem me mandar fotos do ${p.title} (código ${p.variants[0].sku})?`)}" target="_blank" rel="noopener">Peça fotos pelo WhatsApp</a></span>`}
            </div>
          </div>

          <div class="product-info">
            <span class="product-info__vendor">${esc(p.vendor)}</span>
            <h1 class="product-info__title">${esc(p.title)}</h1>
            ${hasVariants
              ? `<span class="product-info__sku"><strong style="color: var(--navy-900); margin-right: 4px;">${p.cluster_size}</strong> opções · Produto original ${esc(p.vendor)}</span>`
              : `<span class="product-info__sku">Código ${esc(p.variants[0].sku)} · Produto original ${esc(p.vendor)}</span>`
            }

            ${p.price_min ? `
              <div class="product-info__price-wrap">
                <div class="product-info__price" data-price>${money(p.price_min)}${hasVariants && p.price_min !== p.price_max && p.price_max ? ` – ${money(p.price_max)}` : ''}</div>
                ${parseFloat(p.price_min) > 100 ? `<div class="product-info__installment">Parcelamento no cartão: consulte no WhatsApp</div>` : ''}
              </div>
            ` : `
              <div style="margin: 28px 0 24px; padding: 20px; background: var(--bg-soft); border-radius: var(--radius-md); border-left: 3px solid var(--blue-700);">
                <strong style="color: var(--navy-900); display: block; margin-bottom: 4px;">Preço sob consulta</strong>
                <span style="font-size: 14px; color: var(--text-secondary);">Peça o orçamento pelo WhatsApp e receba a resposta em até 1 dia útil.</span>
              </div>
            `}

            ${p.status === 'active' ? `
              <div class="product-info__badges">
                <span class="badge badge--neutral">Disponibilidade e prazo confirmados no WhatsApp</span>
                <span class="badge badge--neutral">Nota fiscal incluída</span>
              </div>
            ` : `
              <div class="product-info__badges">
                <span class="badge badge--neutral">Sob consulta</span>
              </div>
            `}

            ${hasVariants ? variantSelector(p) : ''}

            <div class="product-info__actions" style="margin-top: 24px;">
              <div class="qty">
                <button type="button" data-qty-minus aria-label="Diminuir">−</button>
                <input type="number" id="qty" value="1" min="1" inputmode="numeric" aria-label="Quantidade">
                <button type="button" data-qty-plus aria-label="Aumentar">+</button>
              </div>
              <a href="${wppLink(productMsg(p, p.variants[0], 1))}" target="_blank" rel="noopener" class="btn btn--whatsapp btn--lg" data-buy-wpp style="flex: 1 1 250px;">${WPP_ICON} ${p.price_min ? 'Comprar pelo WhatsApp' : 'Pedir orçamento pelo WhatsApp'}</a>
            </div>
            ${p.price_min ? `
              <button type="button" class="btn btn--secondary btn--block" data-add-cart>Adicionar ao carrinho</button>
              <p class="product-info__reassure" data-added hidden>Adicionado ao pedido. <a href="#cart">Ver pedido</a></p>
            ` : ''}
            <p class="product-info__reassure">${p.price_min
              ? 'Você fala com um especialista, confirma se a peça serve e combina frete e pagamento. Não paga nada agora.'
              : 'Sem compromisso. Você fala com um especialista e confirma se a peça serve antes de decidir.'}</p>

            <div class="product-info__description">
              <p>Não tem certeza se serve na sua prótese? Mande o modelo ou uma foto da peça atual no WhatsApp e um especialista confirma antes de você comprar. A escolha e a montagem devem ter orientação do seu protesista.</p>
            </div>

            <div class="product-specs">
              <h3>Especificações</h3>
              <dl>
                <dt>Marca</dt><dd>${esc(p.vendor)}</dd>
                ${hasVariants ? `<dt>Variantes</dt><dd>${p.cluster_size} opções de ${p.variant_axis || 'modelo'}</dd>` : `<dt>Código</dt><dd>${esc(p.variants[0].sku)}</dd>`}
                <dt>Procedência</dt><dd>Produto original, com nota fiscal</dd>
                <dt>Vendido por</dt><dd>Unidade</dd>
                <dt>Garantia</dt><dd>Conforme o fabricante, informada no atendimento</dd>
              </dl>
            </div>
          </div>
        </div>

        ${related.length ? `
          <section class="section section--soft" style="margin: 56px calc(-1 * var(--page-x)) 0; padding-inline: var(--page-x); border-radius: 0;">
            <div style="max-width: var(--max-w); margin: 0 auto;">
              <div class="section-head">
                <span class="eyebrow">Da mesma marca</span>
                <h2 style="font-size: clamp(24px, 3vw, 32px);">Mais de ${esc(p.vendor)}</h2>
              </div>
              <div class="products">${related.map(productCard).join('')}</div>
            </div>
          </section>
        ` : ''}
      </div>
    `;
    bindProductActions(p);
    window.scrollTo(0, 0);
  }

  function variantSelector(p) {
    const axis = p.variant_axis || 'Modelo';
    return `
      <div class="variant-selector" data-variant-selector>
        <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 12px;">
          <span style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-muted); font-weight: 800;">${esc(axis)}</span>
          <span class="meta" id="variant-info" style="font-size: 12px;">Escolha uma opção</span>
        </div>
        <div class="variant-pills" id="variant-pills">
          ${p.variants.map((v, i) => `
            <button type="button" class="variant-pill ${i === 0 ? 'is-active' : ''}" data-variant-idx="${i}">
              <span class="variant-pill__value">${esc(v.value)}</span>
              ${v.sku !== v.value ? `<span class="variant-pill__sku">${esc(v.sku)}</span>` : ''}
            </button>
          `).join('')}
        </div>
      </div>
    `;
  }

  function bindProductActions(p) {
    let selectedVariantIdx = 0;
    const qty = $('#qty');

    function updateSelectedVariant(idx) {
      selectedVariantIdx = idx;
      const v = p.variants[idx];
      $$('.variant-pill').forEach((el, i) => el.classList.toggle('is-active', i === idx));
      if (v.price) {
        const priceEl = $('[data-price]');
        if (priceEl) priceEl.textContent = money(v.price);
      }
      const info = $('#variant-info');
      if (info) info.innerHTML = `Código <strong style="color: var(--navy-900);">${esc(v.sku)}</strong>`;
      refreshWpp();
    }

    // O botão de WhatsApp leva sempre a opção e a quantidade escolhidas.
    function refreshWpp() {
      const a = $('[data-buy-wpp]');
      if (a) a.href = wppLink(productMsg(p, p.variants[selectedVariantIdx], Math.max(1, parseInt(qty?.value) || 1)));
    }

    $$('.variant-pill').forEach(btn => {
      btn.addEventListener('click', () => updateSelectedVariant(parseInt(btn.dataset.variantIdx)));
    });
    if ($('#variant-info')) updateSelectedVariant(0);

    if (qty) {
      $('[data-qty-minus]')?.addEventListener('click', () => { qty.value = Math.max(1, parseInt(qty.value)-1); refreshWpp(); });
      $('[data-qty-plus]')?.addEventListener('click', () => { qty.value = parseInt(qty.value)+1; refreshWpp(); });
      qty.addEventListener('change', refreshWpp);
    }
    refreshWpp();

    $('[data-add-cart]')?.addEventListener('click', () => {
      if (!p.price_min) return;
      addToCart(p, p.variants[selectedVariantIdx], parseInt(qty.value) || 1);
      const btn = $('[data-add-cart]');
      const orig = btn.textContent;
      btn.textContent = 'Adicionado ✓';
      btn.disabled = true;
      const added = $('[data-added]');
      if (added) added.hidden = false;
      setTimeout(() => { btn.textContent = orig; btn.disabled = false; }, 1800);
    });
  }

  // ============================================================
  //  CART
  // ============================================================
  function renderCart() {
    const total = CART.reduce((a, c) => a + (parseFloat(c.price)||0) * (c.qty||1), 0);
    $('#main').innerHTML = `
      <section class="section">
        <div class="container">
          <nav class="breadcrumb"><a href="#">Início</a>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><polyline points="9 6 15 12 9 18"/></svg>
            <span>Seu pedido</span>
          </nav>
          <div class="section-head">
            <span class="eyebrow">Carrinho</span>
            <h1>Seu pedido</h1>
          </div>

          ${CART.length === 0 ? `
            <div style="text-align: center; padding: 56px 24px; background: var(--bg-soft); border-radius: var(--radius-md);">
              <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="margin: 0 auto 20px;"><path d="M6 7h12l-1 14H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>
              <h3 style="margin-bottom: 8px;">Seu pedido está vazio</h3>
              <p class="lead" style="margin: 0 auto 24px;">Escolha os produtos no catálogo ou peça ajuda a um especialista.</p>
              <div style="display: flex; gap: 12px; justify-content: center; flex-wrap: wrap;">
                <a href="#cat/proteses" class="btn btn--primary">Ver catálogo</a>
                <a href="${wppLink(MSG.geral)}" target="_blank" rel="noopener" class="btn btn--whatsapp">${WPP_ICON} Falar com um especialista</a>
              </div>
            </div>
          ` : `
            <div class="cart-layout">
              <div>
                ${CART.map((c, i) => `
                  <div class="cart-line">
                    <div class="cart-line__image">${c.image?`<img src="${c.image}" alt="">`:''}</div>
                    <div>
                      <p style="margin:0 0 4px; font-weight:700; line-height: 1.3; font-family: var(--font-title);"><a href="#p/${c.handle}" style="color:var(--navy-900);">${esc(c.title)}</a></p>
                      ${c.variantLabel && c.variantLabel !== 'Único' && c.variantLabel !== c.sku ? `<span class="meta" style="display: block; margin-bottom: 2px;">${esc(c.variantAxis || 'Variante')}: <strong style="color: var(--navy-900);">${esc(c.variantLabel)}</strong></span>` : ''}
                      <span class="meta">Código ${esc(c.sku)}</span>
                    </div>
                    <div>
                      <input type="number" value="${c.qty}" min="1" data-cart-qty="${i}" style="width:64px; height:38px; padding:0 8px; border:1px solid var(--border); border-radius:var(--radius-pill); text-align:center; font: inherit; font-weight: 600;">
                    </div>
                    <div style="text-align:right;">
                      <div style="font-weight:800; color:var(--navy-900); font-family: var(--font-title);">${money((parseFloat(c.price)||0)*c.qty)}</div>
                      <button data-cart-remove="${i}" style="background:none; border:0; color:var(--text-muted); font-size:12px; cursor:pointer; margin-top:4px; text-decoration:underline; font-family: inherit;">remover</button>
                    </div>
                  </div>
                `).join('')}
              </div>
              <aside class="cart-summary">
                <h3 style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-muted); margin: 0 0 20px; font-weight: 800;">Resumo</h3>
                <div class="cart-summary__row"><span>Subtotal</span><span style="font-weight: 700;">${money(total)}</span></div>
                <div class="cart-summary__row"><span>Frete</span><span style="color: var(--text-muted);">Pelo seu CEP, no WhatsApp</span></div>
                <div class="cart-summary__row" style="border-top:1px solid var(--gray-300); padding-top:14px; margin-top: 14px;">
                  <strong class="cart-summary__total">Total sem frete</strong>
                  <strong class="cart-summary__total">${money(total)}</strong>
                </div>
                <button class="btn btn--whatsapp btn--block btn--lg" data-checkout-wpp style="margin-top: 16px;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l1.65-4.94A8 8 0 1 1 8 19.55L3 21z"/></svg>
                  Fechar pedido pelo WhatsApp
                </button>
                <p style="font-size: 12px; color: var(--text-muted); margin-top: 14px; text-align: center;">Você não paga nada agora. Um especialista confirma o estoque e o frete e envia o link de pagamento.</p>
              </aside>
            </div>
          `}
        </div>
      </section>
    `;
    $$('[data-cart-qty]').forEach(input => input.addEventListener('change', e => {
      CART[+e.target.dataset.cartQty].qty = Math.max(1, parseInt(e.target.value));
      localStorage.setItem(CART_KEY, JSON.stringify(CART));
      renderCart();
    }));
    $$('[data-cart-remove]').forEach(btn => btn.addEventListener('click', e => {
      CART.splice(+e.target.dataset.cartRemove, 1);
      localStorage.setItem(CART_KEY, JSON.stringify(CART));
      updateCartBadge();
      renderCart();
    }));
    $('[data-checkout-wpp]')?.addEventListener('click', () => {
      const msg = 'Olá! Quero fechar este pedido feito no site:\n\n' + CART.map(c => {
        let line = `${c.qty}x ${c.title}`;
        if (c.variantLabel && c.variantLabel !== 'Único' && c.variantLabel !== c.sku) line += ` (${[c.variantAxis, c.variantLabel].filter(Boolean).join(' ')})`;
        line += `\nCódigo ${c.sku} · ${money((parseFloat(c.price)||0)*c.qty)}`;
        return line;
      }).join('\n\n') + `\n\n*Total sem frete: ${money(total)}*\n\nMeu CEP para o frete é: `;
      window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank');
    });
    window.scrollTo(0, 0);
    updateCartBadge();
  }

  // ============================================================
  //  BUSCA
  // ============================================================
  function renderSearch(q) {
    q = (q || '').trim();
    let results = [];
    if (q.length >= 2) {
      const qn = q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
      results = CATALOG.filter(p => {
        const skus = (p.variants || []).map(v => v.sku).join(' ');
        const hay = `${p.title} ${p.vendor} ${skus}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
        return hay.includes(qn);
      }).sort((a, b) => {
        const sa = (a.image ? 2 : 0) + (a.status === 'active' ? 1 : 0);
        const sb = (b.image ? 2 : 0) + (b.status === 'active' ? 1 : 0);
        return sb - sa;
      });
    }
    $('#main').innerHTML = `
      <section class="section">
        <div class="container">
          <div class="section-head">
            <span class="eyebrow">Busca</span>
            <h1>${q ? `${results.length} resultados para "<em style="font-style:normal; color: var(--blue-700);">${esc(q)}</em>"` : 'O que você procura?'}</h1>
          </div>
          <form class="search-input-wrap" onsubmit="event.preventDefault(); location.hash='#search?q='+encodeURIComponent(this.q.value);">
            <input class="input" type="search" name="q" value="${esc(q)}" placeholder="Buscar por produto, marca ou código…" autofocus>
            <button class="btn btn--primary" type="submit">Buscar</button>
          </form>
          ${q && results.length === 0 ? `
            <div style="text-align: center; padding: 56px 24px; background: var(--bg-soft); border-radius: var(--radius-md);">
              <h3>Não encontramos "${esc(q)}" no site</h3>
              <p class="lead" style="margin: 12px auto 24px;">Nem tudo o que vendemos está publicado. Mande o nome ou o código da peça e a equipe verifica para você.</p>
              <a href="${wppLink(`Olá! Procurei por "${q}" no site e não encontrei. Vocês têm?`)}" target="_blank" rel="noopener" class="btn btn--whatsapp">${WPP_ICON} Perguntar no WhatsApp</a>
            </div>
          ` : `
            <div class="products">
              ${results.slice(0, 60).map(productCard).join('')}
            </div>
          `}
        </div>
      </section>
    `;
    window.scrollTo(0, 0);
  }

  // ============================================================
  //  Product card
  // ============================================================
  function productCard(p) {
    const hasPrice = !!p.price_min;
    const isRange = hasPrice && p.price_min !== p.price_max && p.price_max;
    const priceBlock = hasPrice
      ? `${isRange ? '<span class="product-card__price-from">a partir de</span>' : ''}${money(p.price_min)}`
      : '<span class="product-card__price--no">sob consulta</span>';

    const canQuickAdd = hasPrice && p.variants && p.variants.length === 1;
    const initials = esc((p.vendor || 'mp').slice(0, 14));

    return `
      <article class="product-card">
        <div class="product-card__image">
          ${p.image ? `<img src="${p.image}" alt="" loading="lazy" onerror="this.remove()">` : ''}
          <span class="product-card__placeholder"><span>${initials}<small>fotos pelo WhatsApp</small></span></span>
        </div>
        <div class="product-card__body">
          <span class="product-card__vendor">${esc(p.vendor)}</span>
          <a href="#p/${p.handle}" class="product-card__link"><p class="product-card__title">${esc(p.title)}</p></a>
          ${p.cluster_size > 1 ? `<span class="product-card__variants">${p.cluster_size} ${p.variant_axis ? p.variant_axis.toLowerCase() + 's' : 'opções'}</span>` : ''}
          <div class="product-card__foot">
            <div class="product-card__price">${priceBlock}</div>
            ${canQuickAdd ? `<button type="button" class="product-card__add" data-quick-add="${p.handle}" aria-label="Adicionar ${esc(p.title)} ao carrinho"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg></button>` : ''}
          </div>
        </div>
      </article>
    `;
  }

  // Botão de adicionar direto no card (produtos com uma única opção)
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-quick-add]');
    if (!btn) return;
    const p = CATALOG.find(x => x.handle === btn.dataset.quickAdd);
    if (!p) return;
    addToCart(p, p.variants[0], 1);
    btn.classList.add('is-added');
    setTimeout(() => btn.classList.remove('is-added'), 1600);
  });

  function uniqBy(arr, fn) { const s = new Set(); return arr.filter(x => { const k = fn(x); if (s.has(k)) return false; s.add(k); return true; }); }

  init();
})();

// ============================================================
//  Chat IA — respostas canned
// ============================================================
(function () {
  const RESPOSTAS = [
    { match: ['liner', 'liners'], reply: 'Temos liners das principais marcas: <em>Össur</em> (Iceross Comfort Locking), <em>WillowWood</em> (Alpha Element), <em>ALPS</em> (Smart Seal) e <em>ProKinetics</em> (SUPREME). Cada liner tem versões em diferentes espessuras (3mm, 6mm, 9mm) — escolhidas na própria página do produto.' },
    { match: ['joelho', 'joelhos'], reply: 'Joelhos disponíveis: hidráulicos rotativos (3R80 Ottobock), policêntricos, microprocessados. Para escolher o modelo, toque em <em>Falar com um especialista</em> aqui embaixo.' },
    { match: ['pé', 'pe ', 'pes ', 'fibra de carbono'], reply: 'Temos pés desde os SACH tradicionais até linha de fibra de carbono (Pro-Flex Össur, Taleo Ottobock, META WillowWood). Para saber qual combina com o seu nível de atividade, toque em <em>Falar com um especialista</em> aqui embaixo.' },
    { match: ['preço', 'preco', 'valor', 'custo', 'orçamento', 'orcamento', 'parcela'], reply: 'O preço está em cada produto. Formas de pagamento e parcelamento são combinados no WhatsApp. Para itens "sob consulta", o orçamento sai em até 1 dia útil.' },
    { match: ['entrega', 'frete', 'envio', 'prazo'], reply: 'Entregamos para todo o Brasil. O prazo depende do produto e do seu CEP, e a equipe confirma no WhatsApp antes de você pagar.' },
    { match: ['variante', 'variantes', 'tamanho', 'tamanhos', 'opções', 'opcoes'], reply: 'Cada produto agrupa todas as variantes disponíveis. Na página, você seleciona <em>tamanho</em>, <em>lado</em>, <em>espessura</em> ou <em>conexão</em> nos botões abaixo do preço.' },
    { match: ['oi', 'olá', 'ola', 'bom dia', 'boa tarde'], reply: 'Oi! Sou o assistente virtual da <em>minhaprotese.com.br</em> e ajudo a encontrar produtos no catálogo. Para falar com um especialista, toque no botão verde abaixo.' },
    { match: ['dor', 'inflamado', 'machucou', 'cirurgia'], reply: 'Isso é melhor ver direto com a equipe e com o seu protesista ou médico. Toque em <em>Falar com um especialista</em> aqui embaixo que continuamos pelo WhatsApp.', handoff: true },
    { match: ['humano', 'pessoa', 'atendente'], reply: 'Claro. Toque em <em>Falar com um especialista</em> aqui embaixo para conversar com a equipe no WhatsApp.', handoff: true },
  ];
  const fallback = 'Essa eu não sei responder. Toque em <em>Falar com um especialista</em> aqui embaixo e a equipe continua com você no WhatsApp.';

  window.mpChatHandler = function (text, addMsg) {
    const k = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
    let reply = fallback;
    for (const r of RESPOSTAS) {
      if (r.match.some(m => k.includes(m.normalize('NFD').replace(/[̀-ͯ]/g,'')))) {
        reply = r.reply;
        break;
      }
    }
    setTimeout(() => addMsg(reply, 'in'), 600 + Math.random() * 400);
  };
})();
