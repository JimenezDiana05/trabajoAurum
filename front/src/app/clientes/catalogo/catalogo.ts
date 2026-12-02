import { Component, AfterViewInit, OnDestroy, ViewEncapsulation, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, ProductoCliente, mensajeErrorApi } from '../../core/api.service';
import { map, timeout } from 'rxjs';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

@Component({
  selector: 'app-catalogo',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './catalogo.html',
  styleUrl: './catalogo.css',
  encapsulation: ViewEncapsulation.None
})
export class Catalogo implements AfterViewInit, OnDestroy {
  private toastTimer?: number;
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  ngAfterViewInit(): void {
    if (typeof document === 'undefined') return;

    const accountToggle = document.querySelector<HTMLButtonElement>('.account-link');
    const accountDropdown = document.querySelector<HTMLElement>('.account-dropdown');
    const setAccountMenu = (open: boolean) => {
      if (!accountToggle || !accountDropdown) return;
      accountDropdown.hidden = !open;
      accountToggle.setAttribute('aria-expanded', String(open));
    };
    accountToggle?.addEventListener('click', event => {
      event.stopPropagation();
      setAccountMenu(accountDropdown?.hidden !== false);
    });
    accountDropdown?.querySelectorAll('a').forEach(link =>
      link.addEventListener('click', () => setAccountMenu(false))
    );
    document.addEventListener('click', event => {
      if (!accountDropdown?.contains(event.target as Node) &&
          !accountToggle?.contains(event.target as Node)) setAccountMenu(false);
    });

    const menu = document.querySelector<HTMLElement>('.site-menu');
    const menuBackdrop = document.querySelector<HTMLElement>('.menu-backdrop');
    const menuToggle = document.querySelector<HTMLElement>('.menu-toggle');
    const cart = document.querySelector<HTMLElement>('.cart-panel');
    const cartBackdrop = document.querySelector<HTMLElement>('.cart-backdrop');
    const cartItemsElement = document.querySelector<HTMLElement>('.cart-items');
    const cartEmpty = document.querySelector<HTMLElement>('.cart-empty');
    const cartSummary = document.querySelector<HTMLElement>('.cart-summary');
    const toast = document.querySelector<HTMLElement>('.toast');
    const orderDialog = document.querySelector<HTMLDialogElement>('.order-dialog');
    let products = [...document.querySelectorAll<HTMLElement>('.catalog-card')];
    const productGrid = document.querySelector<HTMLElement>('.catalog-grid');
    const productTemplate = products[0]?.cloneNode(true) as HTMLElement | undefined;
    const catalogStatus = document.querySelector<HTMLElement>('.catalog-status');
    const tabs = [...document.querySelectorAll<HTMLButtonElement>('.category-tab')];
    const count = document.querySelector<HTMLElement>('.result-count');
    const noResults = document.querySelector<HTMLElement>('.no-results');
    const retryButton = document.querySelector<HTMLButtonElement>('.catalog-retry');

    if (!menu || !cart || !menuToggle || !cartItemsElement || products.length === 0) {
      if (catalogStatus) catalogStatus.textContent = 'No se pudo inicializar la vista del catálogo.';
      return;
    }

    const money = new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0
    });
    const cartKey = 'aurum-cart';
    const favoritesKey = 'aurum-favorites';

    const readStoredArray = (key: string): any[] => {
      try {
        const value = JSON.parse(localStorage.getItem(key) || '[]');
        return Array.isArray(value) ? value : [];
      } catch (error) {
        console.error(`No se pudo leer ${key}.`, error);
        return [];
      }
    };

    let items: CartItem[] = readStoredArray(cartKey).filter(
      (item: any): item is CartItem =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        Number.isFinite(item.price) &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0
    );

    let favorites: string[] = readStoredArray(favoritesKey).filter(
      (id: any): id is string => typeof id === 'string'
    );

    const categorySlug = (category: string) => category.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
    const materialSlug = (material: string) => {
      const normalized = material.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');
      if (normalized.includes('plata')) return 'plata';
      if (normalized.includes('rosado')) return 'oro-rosado';
      if (normalized.includes('diamante')) return 'oro-diamantes';
      return 'oro-18k';
    };
    const createCard = (product: ProductoCliente): HTMLElement => {
      if (!productTemplate) throw new Error('No se encontró la plantilla de productos del catálogo.');
      const card = productTemplate.cloneNode(true) as HTMLElement;
      card.dataset['id'] = product.id;
      card.dataset['category'] = categorySlug(product.categoria);
      card.dataset['name'] = product.nombre;
      card.dataset['price'] = String(product.precio);
      card.dataset['brand'] = 'aurum';
      card.dataset['material'] = materialSlug(product.material);
      card.dataset['stock'] = String(product.stock);

      const image = card.querySelector<HTMLImageElement>('.product-image img');
      if (image) {
        image.src = product.imagen;
        image.alt = product.nombre;
      }
      const titleLink = card.querySelector<HTMLAnchorElement>('.product-copy h2 a');
      if (titleLink) titleLink.textContent = product.nombre;
      const productLink = card.querySelector<HTMLAnchorElement>('.product-image a');
      const returnUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      const detailUrl = `/producto?id=${encodeURIComponent(product.id)}&back=${encodeURIComponent(returnUrl)}`;
      const openProduct = (event: MouseEvent) => {
        if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        window.history.replaceState(
          { ...window.history.state, productReturnScrollY: window.scrollY },
          '',
          window.location.href
        );
        void this.router.navigate(['/producto'], {
          queryParams: { id: product.id, back: returnUrl },
          state: {
            product,
            returnUrl
          }
        });
      };
      if (productLink) {
        productLink.href = detailUrl;
        productLink.setAttribute('aria-label', `Ver ${product.nombre}`);
        productLink.addEventListener('click', openProduct);
      }
      if (titleLink) {
        titleLink.href = detailUrl;
        titleLink.addEventListener('click', openProduct);
      }
      const description = card.querySelector<HTMLElement>('.product-copy p');
      if (description) description.textContent = product.material || product.categoria;
      const price = card.querySelector<HTMLElement>('.product-copy strong');
      if (price) price.textContent = new Intl.NumberFormat('es-MX', {
        style: 'currency', currency: 'MXN', maximumFractionDigits: 0
      }).format(product.precio);
      const favorite = card.querySelector<HTMLButtonElement>('.favorite-button');
      if (favorite) {
        const isFavorite = favorites.includes(product.id);
        favorite.setAttribute('aria-pressed', String(isFavorite));
        favorite.textContent = isFavorite ? '♥' : '♡';
        favorite.setAttribute('aria-label', `${isFavorite ? 'Quitar' : 'Añadir'} ${product.nombre} a favoritos`);
      }
      const addButton = card.querySelector<HTMLButtonElement>('.add-to-cart');
      if (addButton) {
        addButton.textContent = product.stock > 0 ? 'Agregar' : 'Agotado';
        addButton.disabled = product.stock <= 0;
        addButton.setAttribute('aria-label', `Agregar ${product.nombre} a la bolsa`);
      }
      return card;
    };

    let activeCategory = new URLSearchParams(window.location.search).get('categoria') || 'todos';
    if (!tabs.some(tab => tab.dataset['category'] === activeCategory)) {
      activeCategory = 'todos';
    }

    const showToast = (message: string) => {
      if (!toast) return;
      toast.textContent = message;
      toast.classList.add('is-visible');
      window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2600);
    };

    const save = (key: string, value: unknown) => {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch (error) {
        console.error(`No se pudo guardar ${key}.`, error);
        showToast('No se pudo guardar el cambio en este dispositivo.');
      }
    };

    const setScrollLock = (locked: boolean) => {
      document.body.classList.toggle('no-scroll', locked);
    };

    const closeMenu = () => {
      menu.classList.remove('is-open');
      menu.setAttribute('aria-hidden', 'true');
      menuToggle.setAttribute('aria-expanded', 'false');
      if (menuBackdrop) menuBackdrop.hidden = true;
      setScrollLock(cart.classList.contains('is-open'));
    };

    const closeCart = () => {
      cart.classList.remove('is-open');
      cart.setAttribute('aria-hidden', 'true');
      if (cartBackdrop) cartBackdrop.hidden = true;
      setScrollLock(menu.classList.contains('is-open'));
    };

    const openMenu = () => {
      closeCart();
      menu.classList.add('is-open');
      menu.setAttribute('aria-hidden', 'false');
      menuToggle.setAttribute('aria-expanded', 'true');
      if (menuBackdrop) menuBackdrop.hidden = false;
      setScrollLock(true);
      document.querySelector<HTMLElement>('.menu-close')?.focus();
    };

    const openCart = (event?: Event) => {
      if (event) event.preventDefault();
      closeMenu();
      cart.classList.add('is-open');
      cart.setAttribute('aria-hidden', 'false');
      if (cartBackdrop) cartBackdrop.hidden = false;
      setScrollLock(true);
      document.querySelector<HTMLElement>('.cart-close')?.focus();
    };

    const renderCart = () => {
      const quantity = items.reduce((total, item) => total + item.quantity, 0);
      const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0);

      const cartCount = document.querySelector('.cart-count');
      const menuCartCount = document.querySelector('.menu-cart-count');
      const cartPanelCount = document.querySelector('.cart-panel-count');
      const cartSubtotal = document.querySelector('.cart-subtotal');

      if (cartCount) cartCount.textContent = String(quantity);
      if (menuCartCount) menuCartCount.textContent = String(quantity);
      if (cartPanelCount) cartPanelCount.textContent = `(${quantity})`;
      if (cartSubtotal) cartSubtotal.textContent = money.format(subtotal);
      if (cartEmpty) cartEmpty.hidden = items.length > 0;
      if (cartSummary) cartSummary.hidden = items.length === 0;
      cartItemsElement.replaceChildren();

      document.querySelectorAll<HTMLButtonElement>('.catalog-card .add-to-cart').forEach(button => {
        const product = button.closest<HTMLElement>('.catalog-card');
        if (!product) return;
        const inCart = items.some(item => item.id === product.dataset['id']);
        button.textContent = inCart ? 'En la bolsa' : 'Agregar';
        button.setAttribute(
          'aria-label',
          `${inCart ? 'Añadir otra unidad de' : 'Agregar'} ${product.dataset['name']} a la bolsa`
        );
      });

      items.forEach(item => {
        const row = document.createElement('article');
        row.className = 'cart-item';
        const description = document.createElement('div');
        const name = document.createElement('h3');
        name.textContent = item.name;
        const price = document.createElement('p');
        price.textContent = money.format(item.price);
        const actions = document.createElement('div');
        actions.className = 'cart-item-actions';

        const controls: Array<[string, string, string]> = [
          ['decrease', `Quitar una unidad de ${item.name}`, '−'],
          ['increase', `Añadir una unidad de ${item.name}`, '+']
        ];

        for (const [action, label, text] of controls) {
          const button = document.createElement('button');
          button.className = 'quantity-button';
          button.type = 'button';
          button.dataset['action'] = action;
          button.dataset['id'] = item.id;
          button.setAttribute('aria-label', label);
          button.textContent = text;
          if (action === 'decrease') {
            actions.append(button);
          } else {
            const amount = document.createElement('span');
            amount.textContent = String(item.quantity);
            actions.append(amount, button);
          }
        }

        const remove = document.createElement('button');
        remove.className = 'remove-item';
        remove.type = 'button';
        remove.dataset['action'] = 'remove';
        remove.dataset['id'] = item.id;
        remove.textContent = 'Eliminar';
        actions.append(remove);
        description.append(name, price, actions);

        const total = document.createElement('strong');
        total.className = 'cart-item-total';
        total.textContent = money.format(item.price * item.quantity);
        row.append(description, total);
        cartItemsElement.append(row);
      });
    };

    const applyFilters = () => {
      const searchInput = document.querySelector<HTMLInputElement>('.search-input');
      const priceFilter = document.querySelector<HTMLSelectElement>('.price-filter');
      const brandFilter = document.querySelector<HTMLSelectElement>('.brand-filter');
      const materialFilter = document.querySelector<HTMLSelectElement>('.material-filter');

      const searchTerm = (searchInput?.value || '').trim().toLocaleLowerCase('es');
      const selectedPrice = priceFilter?.value || 'all';
      const selectedBrand = brandFilter?.value || 'all';
      const selectedMaterial = materialFilter?.value || 'all';
      let visibleCount = 0;

      products.forEach(product => {
        const price = Number(product.dataset['price'] || 0);
        const matchesCategory = activeCategory === 'todos' || product.dataset['category'] === activeCategory;
        const matchesSearch = `${product.dataset['name']} ${product.dataset['brand']} ${product.dataset['material']}`
          .toLocaleLowerCase('es')
          .includes(searchTerm);
        const matchesBrand = selectedBrand === 'all' || product.dataset['brand'] === selectedBrand;
        const matchesMaterial = selectedMaterial === 'all' || product.dataset['material'] === selectedMaterial;
        const matchesPrice =
          selectedPrice === 'all' ||
          (selectedPrice === 'under-10000' && price < 10000) ||
          (selectedPrice === '10000-25000' && price >= 10000 && price <= 25000) ||
          (selectedPrice === 'over-25000' && price > 25000);

        const isVisible = matchesCategory && matchesSearch && matchesBrand && matchesMaterial && matchesPrice;
        product.hidden = !isVisible;
        if (isVisible) visibleCount += 1;
      });

      if (count) count.textContent = `${visibleCount} ${visibleCount === 1 ? 'pieza' : 'piezas'}`;
      if (noResults) noResults.hidden = visibleCount > 0;

      const url = new URL(window.location.href);
      const queryValues: Record<string, string> = {
        categoria: activeCategory,
        buscar: searchTerm,
        precio: selectedPrice,
        marca: selectedBrand,
        material: selectedMaterial
      };
      Object.entries(queryValues).forEach(([key, value]) => {
        if (!value || value === 'todos' || value === 'all') url.searchParams.delete(key);
        else url.searchParams.set(key, value);
      });
      window.history.replaceState(window.history.state, '', url);
    };

    const setCategory = (category: string, updateAddress = true) => {
      activeCategory = category;
      tabs.forEach(tab => {
        const isActive = tab.dataset['category'] === category;
        tab.classList.toggle('is-active', isActive);
        tab.setAttribute('aria-pressed', String(isActive));
      });
      if (updateAddress) {
        const url = new URL(window.location.href);
        if (category === 'todos') url.searchParams.delete('categoria');
        else url.searchParams.set('categoria', category);
        window.history.replaceState(window.history.state, '', url);
      }
      applyFilters();
    };

    const initialUrl = new URLSearchParams(window.location.search);
    const searchInput = document.querySelector<HTMLInputElement>('.search-input');
    const priceFilter = document.querySelector<HTMLSelectElement>('.price-filter');
    const brandFilter = document.querySelector<HTMLSelectElement>('.brand-filter');
    const materialFilter = document.querySelector<HTMLSelectElement>('.material-filter');
    if (searchInput) searchInput.value = initialUrl.get('buscar') || '';
    if (priceFilter) priceFilter.value = initialUrl.get('precio') || 'all';
    if (brandFilter) brandFilter.value = initialUrl.get('marca') || 'all';
    if (materialFilter) materialFilter.value = initialUrl.get('material') || 'all';

    menuToggle.addEventListener('click', openMenu);
    document.querySelector('.menu-close')?.addEventListener('click', closeMenu);
    menuBackdrop?.addEventListener('click', closeMenu);
    document.querySelectorAll('.menu-links a').forEach(link => link.addEventListener('click', closeMenu));
    document.querySelector('.cart-close')?.addEventListener('click', closeCart);
    cartBackdrop?.addEventListener('click', closeCart);
    document.querySelector('.order-close')?.addEventListener('click', () => orderDialog?.close());
    orderDialog?.addEventListener('click', event => {
      if (event.target === orderDialog) orderDialog.close();
    });

    tabs.forEach(tab =>
      tab.addEventListener('click', () => {
        setCategory(tab.dataset['category'] || 'todos');
        document.querySelector('#productos')?.scrollIntoView({ behavior: 'smooth' });
      })
    );
    document.querySelector('.search-input')?.addEventListener('input', applyFilters);
    document.querySelector('.price-filter')?.addEventListener('change', applyFilters);
    document.querySelector('.brand-filter')?.addEventListener('change', applyFilters);
    document.querySelector('.material-filter')?.addEventListener('change', applyFilters);

    document.querySelectorAll<HTMLButtonElement>('.favorite-button').forEach(button => {
      const productId = button.closest<HTMLElement>('.catalog-card')?.dataset['id'] || '';
      const isFavorite = favorites.includes(productId);
      button.setAttribute('aria-pressed', String(isFavorite));
      button.textContent = isFavorite ? '♥' : '♡';
      button.addEventListener('click', () => {
        const favorite = button.getAttribute('aria-pressed') !== 'true';
        button.setAttribute('aria-pressed', String(favorite));
        button.textContent = favorite ? '♥' : '♡';
        favorites = favorite
          ? [...new Set([...favorites, productId])]
          : favorites.filter(id => id !== productId);
        save(favoritesKey, favorites);
        showToast(favorite ? 'Añadido a tus favoritos.' : 'Eliminado de tus favoritos.');
      });
    });

    productGrid?.addEventListener('click', event => {
      const target = event.target as HTMLElement;
      const favoriteButton = target.closest<HTMLButtonElement>('.favorite-button');
      const card = target.closest<HTMLElement>('.catalog-card');
      if (!card) return;

      if (favoriteButton) {
        const productId = card.dataset['id'] || '';
        const isFavorite = !favorites.includes(productId);
        favorites = isFavorite
          ? [...favorites, productId]
          : favorites.filter(id => id !== productId);
        favoriteButton.setAttribute('aria-pressed', String(isFavorite));
        favoriteButton.textContent = isFavorite ? '♥' : '♡';
        save(favoritesKey, favorites);
        showToast(isFavorite ? 'Añadido a tus favoritos.' : 'Eliminado de tus favoritos.');
        return;
      }

      const addButton = target.closest<HTMLButtonElement>('.add-to-cart');
      if (!addButton || addButton.disabled) return;
      const id = card.dataset['id'] || '';
      const name = card.dataset['name'] || '';
      const price = Number(card.dataset['price'] || 0);
      const existing = items.find(item => item.id === id);
      const stock = Number(card.dataset['stock'] || 0);
      if ((existing?.quantity || 0) >= stock) {
        showToast('No hay existencias suficientes.');
        return;
      }
      if (existing) existing.quantity += 1;
      else items.push({ id, name, price, quantity: 1 });
      save(cartKey, items);
      renderCart();
      showToast(`${name} se añadió a tu bolsa.`);
    });

    cartItemsElement.addEventListener('click', event => {
      const target = event.target as HTMLElement;
      const button = target.closest<HTMLButtonElement>('button[data-action]');
      if (!button) return;
      const item = items.find(entry => entry.id === button.dataset['id']);
      if (!item) return;
      const action = button.dataset['action'];
      if (action === 'remove' || (action === 'decrease' && item.quantity === 1)) {
        items = items.filter(entry => entry.id !== item.id);
      } else if (action === 'decrease') {
        item.quantity -= 1;
      } else if (action === 'increase') {
        item.quantity += 1;
      }
      save(cartKey, items);
      renderCart();
    });

    document.querySelector('.checkout-button')?.addEventListener('click', () => {
      if (items.length === 0) return;
      closeCart();
      void this.router.navigateByUrl('/detalle-pedido');
    });

    document.querySelector('.order-form')?.addEventListener('submit', event => {
      event.preventDefault();
      const input = document.querySelector<HTMLInputElement>('#order-number');
      const message = document.querySelector('.order-message');
      if (!input || !message) return;
      const number = input.value.trim();
      if (!number) {
        input.focus();
        return;
      }
      this.api.misPedidos().subscribe({
        next: orders => {
          const order = orders.find(item => String(item.id_pedido) === number);
          message.textContent = order
            ? `Pedido ${order.id_pedido}: registrado por un total de ${money.format(order.total)}.`
            : 'No encontramos ese pedido en tu cuenta.';
        },
        error: error => {
          message.textContent = mensajeErrorApi(error, 'No se pudo consultar el pedido.');
        }
      });
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        closeMenu();
        closeCart();
      }
    });

    document.querySelector('.back-to-top')?.addEventListener('click', () => {
      closeMenu();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    renderCart();
    setCategory(activeCategory, false);
    const loadCatalog = () => {
      if (!productGrid || !productTemplate) {
        if (catalogStatus) catalogStatus.textContent = 'No se encontró el espacio para mostrar el catálogo.';
        return;
      }

      productGrid.replaceChildren();
      products = [];
      if (catalogStatus) catalogStatus.textContent = 'Cargando catálogo…';
      if (count) count.textContent = 'Cargando catálogo…';
      if (noResults) noResults.hidden = true;
      if (retryButton) retryButton.hidden = true;

      this.api.catalogoCliente().pipe(
        timeout({ first: 45000 }),
        map(catalog => catalog.map(createCard))
      ).subscribe({
        next: cards => {
          products = cards;
          productGrid.replaceChildren(...products);
          if (catalogStatus) catalogStatus.textContent = products.length ? '' : 'No hay productos disponibles.';
          applyFilters();
          renderCart();
          this.restoreProductReturnScroll();
        },
        error: error => {
          productGrid.replaceChildren();
          products = [];
          if (catalogStatus) catalogStatus.textContent =
            mensajeErrorApi(error, 'No se pudo cargar el catálogo. Comprueba tu conexión e intenta de nuevo.');
          if (retryButton) retryButton.hidden = false;
          applyFilters();
          if (noResults) noResults.hidden = true;
        }
      });
    };
    retryButton?.addEventListener('click', loadCatalog);
    loadCatalog();
  }

  ngOnDestroy(): void {
    if (typeof window === 'undefined') return;

    window.clearTimeout(this.toastTimer);
  }

  private restoreProductReturnScroll(): void {
    const scrollY = window.history.state?.productReturnScrollY;
    if (typeof scrollY !== 'number' || !Number.isFinite(scrollY) || scrollY < 0) return;

    window.requestAnimationFrame(() => {
      window.scrollTo({ top: scrollY });
      const state = { ...window.history.state };
      delete state.productReturnScrollY;
      window.history.replaceState(state, '', window.location.href);
    });
  }
}