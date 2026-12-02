import { Component, AfterViewInit, OnDestroy, ViewEncapsulation, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, ProductoCliente, mensajeErrorApi } from '../../core/api.service';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

@Component({
  selector: 'app-inicio',
  standalone: true,
  imports: [RouterLink], // <-- 2. Agrega esta línea aquí
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
  encapsulation: ViewEncapsulation.None
})
export class Inicio implements AfterViewInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private toastTimer?: number;
  private slideTimer?: number;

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
          !accountToggle?.contains(event.target as Node)) {
        setAccountMenu(false);
      }
    });

    const menu = document.querySelector<HTMLElement>('.site-menu');
    const menuBackdrop = document.querySelector<HTMLElement>('.menu-backdrop');
    const menuToggle = document.querySelector<HTMLElement>('.menu-toggle');
    const menuClose = document.querySelector<HTMLElement>('.menu-close');
    const cart = document.querySelector<HTMLElement>('.cart-panel');
    const cartBackdrop = document.querySelector<HTMLElement>('.cart-backdrop');
    const cartItemsElement = document.querySelector<HTMLElement>('.cart-items');
    const cartEmpty = document.querySelector<HTMLElement>('.cart-empty');
    const cartSummary = document.querySelector<HTMLElement>('.cart-summary');
    const toast = document.querySelector<HTMLElement>('.toast');
    const orderDialog = document.querySelector<HTMLDialogElement>('.order-dialog');
    const productGrid = document.querySelector<HTMLElement>('.product-grid');
    const productTemplate = productGrid?.querySelector<HTMLElement>('.product-card')?.cloneNode(true) as HTMLElement | undefined;
    const catalogStatus = document.querySelector<HTMLElement>('.catalog-status');

    if (!menu || !cart || !menuToggle || !cartItemsElement) return;

    const money = new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0
    });
    const storageKey = 'aurum-cart';

    const loadCart = (): CartItem[] => {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
        if (!Array.isArray(saved)) return [];
        return saved.filter(
          (item: any): item is CartItem =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            Number.isFinite(item.price) &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0
        );
      } catch (error) {
        console.error('No se pudo recuperar el carrito guardado.', error);
        return [];
      }
    };

    let items: CartItem[] = loadCart();
    let favorites = new Set<string>();
    try {
      const savedFavorites: unknown = JSON.parse(localStorage.getItem('aurum-favorites') || '[]');
      if (Array.isArray(savedFavorites)) {
        favorites = new Set(savedFavorites.filter((id): id is string => typeof id === 'string'));
      }
    } catch (error) {
      console.error('No se pudieron recuperar los favoritos.', error);
    }

    const showToast = (message: string) => {
      if (!toast) return;
      toast.textContent = message;
      toast.classList.add('is-visible');
      window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2600);
    };

    const saveCart = () => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(items));
      } catch (error) {
        console.error('No se pudo guardar el carrito.', error);
        showToast('No se pudo guardar el carrito en este dispositivo.');
      }
    };

    const setScrollLock = (isLocked: boolean) => {
      document.body.classList.toggle('no-scroll', isLocked);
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
      menuClose?.focus();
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

    const escapeHTML = (value: string) =>
      value.replace(/[&<>"']/g, character => {
        const map: Record<string, string> = {
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;'
        };
        return map[character] || character;
      });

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
      if (cartEmpty) cartEmpty.hidden = items.length > 0;
      if (cartSummary) cartSummary.hidden = items.length === 0;
      if (cartSubtotal) cartSubtotal.textContent = money.format(subtotal);

      document.querySelectorAll<HTMLButtonElement>('.add-to-cart').forEach(button => {
        const inCart = items.some(item => item.id === button.dataset['id']);
        button.textContent = inCart ? 'En la bolsa' : 'Agregar';
        button.setAttribute(
          'aria-label',
          `${inCart ? 'Añadir otra unidad de' : 'Agregar'} ${button.dataset['name']} a la bolsa`
        );
      });

      cartItemsElement.replaceChildren();

      items.forEach(item => {
        const row = document.createElement('article');
        row.className = 'cart-item';
        row.innerHTML = `
          <div>
            <h3>${escapeHTML(item.name)}</h3>
            <p>${money.format(item.price)}</p>
            <div class="cart-item-actions">
              <button class="quantity-button" type="button" data-action="decrease" data-id="${escapeHTML(item.id)}" aria-label="Quitar una unidad de ${escapeHTML(item.name)}">−</button>
              <span>${item.quantity}</span>
              <button class="quantity-button" type="button" data-action="increase" data-id="${escapeHTML(item.id)}" aria-label="Añadir una unidad de ${escapeHTML(item.name)}">+</button>
              <button class="remove-item" type="button" data-action="remove" data-id="${escapeHTML(item.id)}">Eliminar</button>
            </div>
          </div>
          <strong class="cart-item-total">${money.format(item.price * item.quantity)}</strong>
        `;
        cartItemsElement.append(row);
      });
    };

    menuToggle.addEventListener('click', openMenu);
    menuClose?.addEventListener('click', closeMenu);
    menuBackdrop?.addEventListener('click', closeMenu);
    document.querySelectorAll('.menu-links a').forEach(link => link.addEventListener('click', closeMenu));
    document.querySelector('.cart-close')?.addEventListener('click', closeCart);
    cartBackdrop?.addEventListener('click', closeCart);
    document.querySelector('.order-close')?.addEventListener('click', () => orderDialog?.close());
    orderDialog?.addEventListener('click', event => {
      if (event.target === orderDialog) orderDialog.close();
    });
    document.querySelector('.back-to-top')?.addEventListener('click', closeMenu);

    productGrid?.addEventListener('click', event => {
      const target = event.target as HTMLElement;
      const card = target.closest<HTMLElement>('.product-card');
      if (!card) return;

      const favoriteButton = target.closest<HTMLButtonElement>('.favorite-button');
      if (favoriteButton) {
        const id = card.dataset['id'] || '';
        const isFavorite = !favorites.has(id);
        if (isFavorite) favorites.add(id);
        else favorites.delete(id);
        favoriteButton.setAttribute('aria-pressed', String(isFavorite));
        favoriteButton.textContent = isFavorite ? '♥' : '♡';
        try {
          localStorage.setItem('aurum-favorites', JSON.stringify([...favorites]));
        } catch (error) {
          console.error('No se pudieron guardar los favoritos.', error);
          showToast('No se pudieron guardar los favoritos en este dispositivo.');
        }
        showToast(isFavorite ? 'Añadido a tus favoritos.' : 'Eliminado de tus favoritos.');
        return;
      }

      const button = target.closest<HTMLButtonElement>('.add-to-cart');
      if (!button || button.disabled) return;
      const product = {
        id: button.dataset['id'] || '',
        name: button.dataset['name'] || '',
        price: Number(button.dataset['price'] || 0)
      };
      const existing = items.find(item => item.id === product.id);
      const stock = Number(button.dataset['stock'] || 0);
      if ((existing?.quantity || 0) >= stock) {
        showToast('No hay existencias suficientes.');
        return;
      }
      if (existing) existing.quantity += 1;
      else items.push({ ...product, quantity: 1 });
      saveCart();
      renderCart();
      showToast(`${product.name} se añadió a tu bolsa.`);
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
      saveCart();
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
        message.textContent = 'Escribe un número de pedido para realizar la consulta.';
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

    const slides = [...document.querySelectorAll<HTMLElement>('.hero-slide')];
    const dots = [...document.querySelectorAll<HTMLElement>('.slide-dot')];
    const slideNumber = document.querySelector<HTMLElement>('.current-slide');
    let activeSlide = 0;

    const showSlide = (index: number) => {
      if (slides.length === 0) return;
      activeSlide = (index + slides.length) % slides.length;
      slides.forEach((slide, position) => {
        const isActive = position === activeSlide;
        slide.classList.toggle('is-active', isActive);
        slide.setAttribute('aria-hidden', String(!isActive));
        dots[position]?.classList.toggle('is-active', isActive);
        dots[position]?.setAttribute('aria-current', String(isActive));
      });
      if (slideNumber) {
        slideNumber.textContent = String(activeSlide + 1).padStart(2, '0');
      }
    };

    const restartSlideTimer = () => {
      window.clearInterval(this.slideTimer);
      this.slideTimer = window.setInterval(() => showSlide(activeSlide + 1), 6000);
    };

    document.querySelector('.previous-slide')?.addEventListener('click', () => {
      showSlide(activeSlide - 1);
      restartSlideTimer();
    });
    document.querySelector('.next-slide')?.addEventListener('click', () => {
      showSlide(activeSlide + 1);
      restartSlideTimer();
    });
    dots.forEach((dot, index) =>
      dot.addEventListener('click', () => {
        showSlide(index);
        restartSlideTimer();
      })
    );
    document.querySelector('.hero')?.addEventListener('mouseenter', () => window.clearInterval(this.slideTimer));
    document.querySelector('.hero')?.addEventListener('mouseleave', restartSlideTimer);

    this.api.catalogoCliente().subscribe({
      next: products => {
        if (!productGrid || !productTemplate) {
          if (catalogStatus) catalogStatus.textContent = 'No se encontró el espacio para mostrar los productos.';
          return;
        }
        const cards = products.map(product => this.createProductCard(product, productTemplate, favorites));
        productGrid.replaceChildren(...cards);
        if (catalogStatus) catalogStatus.textContent = products.length ? '' : 'No hay productos disponibles.';
        renderCart();
        this.restoreProductReturnScroll();
      },
      error: error => {
        productGrid?.replaceChildren();
        if (catalogStatus) catalogStatus.textContent =
          mensajeErrorApi(error, 'No se pudo cargar el catálogo. Intenta nuevamente más tarde.');
      }
    });
    renderCart();
    restartSlideTimer();
  }

  ngOnDestroy(): void {
    if (typeof window === 'undefined') return;

    window.clearTimeout(this.toastTimer);
    window.clearInterval(this.slideTimer);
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

  private createProductCard(
    product: ProductoCliente,
    template: HTMLElement,
    favorites: Set<string>
  ): HTMLElement {
    const card = template.cloneNode(true) as HTMLElement;
    card.dataset['id'] = product.id;
    card.dataset['product'] = product.id;

    const image = card.querySelector<HTMLImageElement>('.product-image img');
    if (image) {
      image.src = product.imagen;
      image.alt = product.nombre;
    }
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
    const imageLink = card.querySelector<HTMLAnchorElement>('.product-image a');
    if (imageLink) {
      imageLink.href = detailUrl;
      imageLink.setAttribute('aria-label', `Ver ${product.nombre}`);
      imageLink.addEventListener('click', openProduct);
    }
    const title = card.querySelector<HTMLAnchorElement>('.product-copy h3 a');
    if (title) {
      title.textContent = product.nombre;
      title.href = detailUrl;
      title.addEventListener('click', openProduct);
    }
    const description = card.querySelector<HTMLElement>('.product-copy p');
    if (description) description.textContent = product.material || product.categoria;
    const price = card.querySelector<HTMLElement>('.product-copy strong');
    if (price) price.textContent = new Intl.NumberFormat('es-MX', {
      style: 'currency', currency: 'MXN', maximumFractionDigits: 0
    }).format(product.precio);

    const badge = card.querySelector<HTMLElement>('.product-badge');
    if (badge) badge.hidden = true;
    const favorite = card.querySelector<HTMLButtonElement>('.favorite-button');
    if (favorite) {
      const isFavorite = favorites.has(product.id);
      favorite.setAttribute('aria-pressed', String(isFavorite));
      favorite.textContent = isFavorite ? '♥' : '♡';
      favorite.setAttribute('aria-label', `${isFavorite ? 'Quitar' : 'Añadir'} ${product.nombre} a favoritos`);
    }
    const addButton = card.querySelector<HTMLButtonElement>('.add-to-cart');
    if (addButton) {
      addButton.dataset['id'] = product.id;
      addButton.dataset['name'] = product.nombre;
      addButton.dataset['price'] = String(product.precio);
      addButton.dataset['stock'] = String(product.stock);
      addButton.textContent = product.stock > 0 ? 'Agregar' : 'Agotado';
      addButton.disabled = product.stock <= 0;
    }
    return card;
  }
}