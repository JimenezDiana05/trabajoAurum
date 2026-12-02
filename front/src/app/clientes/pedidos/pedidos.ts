import { Component, AfterViewInit, ViewEncapsulation, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiService, PedidoCliente, mensajeErrorApi } from '../../core/api.service';

@Component({
  selector: 'app-pedidos',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './pedidos.html',
  styleUrl: './pedidos.css',
  encapsulation: ViewEncapsulation.None
})
export class Pedidos implements AfterViewInit {
  private readonly api = inject(ApiService);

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
    const backdrop = document.querySelector<HTMLElement>('.menu-backdrop');
    const toggle = document.querySelector<HTMLElement>('.menu-toggle');
    const close = document.querySelector<HTMLElement>('.menu-close');

    const setMenu = (open: boolean) => {
      if (!menu || !toggle || !backdrop) return;
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
      toggle.setAttribute('aria-expanded', String(open));
      backdrop.hidden = !open;
      document.body.classList.toggle('no-scroll', open);
    };

    toggle?.addEventListener('click', () => setMenu(true));
    close?.addEventListener('click', () => setMenu(false));
    backdrop?.addEventListener('click', () => setMenu(false));
    document.querySelectorAll('.menu-links a').forEach(link =>
      link.addEventListener('click', () => setMenu(false))
    );

    const cartKey = 'aurum-cart';
    let items: Array<{ quantity?: number }> = [];
    try {
      const stored = JSON.parse(localStorage.getItem(cartKey) || '[]');
      if (Array.isArray(stored)) items = stored;
    } catch (error) {
      console.error('No se pudo leer el carrito.', error);
    }

    const count = items.reduce((total, item) => total + (item.quantity || 0), 0);
    document.querySelectorAll('.cart-count').forEach(element => {
      element.textContent = String(count);
    });
    const menuCartCount = document.querySelector('.menu-cart-count');
    if (menuCartCount) menuCartCount.textContent = String(count);

    const newOrders = document.querySelector<HTMLElement>('#new-orders');
    const activeOrders = document.querySelector<HTMLElement>('.active-orders');
    const deliveredOrders = document.querySelector<HTMLElement>('.delivered-orders');
    activeOrders?.querySelectorAll(':scope > .order-card').forEach(card => card.remove());
    deliveredOrders?.replaceChildren();
    const orderStatus = document.createElement('p');
    orderStatus.className = 'order-empty';
    orderStatus.setAttribute('role', 'status');
    if (newOrders) newOrders.replaceChildren(orderStatus);

    this.api.misPedidos().subscribe({
      next: orders => {
        if (!newOrders) return;
        const active = orders.filter(order => order.estado !== 'ENTREGADO');
        const delivered = orders.filter(order => order.estado === 'ENTREGADO');
        const activeCards = active.map(order => this.createOrderCard(order));
        const deliveredCards = delivered.map(order => this.createOrderCard(order));
        newOrders.replaceChildren(...activeCards);
        if (activeCards.length === 0) {
          orderStatus.textContent = 'No tienes pedidos activos.';
          newOrders.append(orderStatus);
        }
        const tabs = [...document.querySelectorAll<HTMLElement>('.order-tab')];
        if (tabs[0]) tabs[0].querySelector('b')!.textContent = String(active.length);
        if (tabs[1]) tabs[1].querySelector('b')!.textContent = String(delivered.length);
        if (deliveredOrders) {
          deliveredOrders.replaceChildren(...deliveredCards);
          if (deliveredCards.length === 0) {
            const deliveredEmpty = document.createElement('p');
            deliveredEmpty.className = 'order-empty';
            deliveredEmpty.textContent = 'No hay pedidos entregados para mostrar.';
            deliveredOrders.append(deliveredEmpty);
          }
        }
      },
      error: error => {
        orderStatus.textContent = mensajeErrorApi(error, 'No se pudieron cargar tus pedidos.');
      }
    });

    if (document.querySelector('.order-tabs')) {
      const isDelivered = new URLSearchParams(window.location.search).get('estado') === 'entregados';
      const tabs = [...document.querySelectorAll<HTMLElement>('.order-tab')];
      const activeOrders = document.querySelector<HTMLElement>('.active-orders');
      const deliveredOrders = document.querySelector<HTMLElement>('.delivered-orders');

      const updateTabs = (showDelivered: boolean) => {
        tabs.forEach((tab, index) =>
          tab.classList.toggle('is-active', showDelivered ? index === 1 : index === 0)
        );
        if (activeOrders) activeOrders.hidden = showDelivered;
        if (deliveredOrders) deliveredOrders.hidden = !showDelivered;
      };

      updateTabs(isDelivered);

      tabs.forEach((tab, index) => {
        tab.addEventListener('click', event => {
          event.preventDefault();
          const showDelivered = index === 1;
          const url = new URL(window.location.href);
          if (showDelivered) url.searchParams.set('estado', 'entregados');
          else url.searchParams.delete('estado');
          window.history.replaceState({}, '', url);
          updateTabs(showDelivered);
        });
      });
    }

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') setMenu(false);
    });
  }

  private createOrderCard(order: PedidoCliente): HTMLElement {
    const card = document.createElement('article');
    card.className = 'order-card';
    const image = document.createElement('img');
    const firstProduct = order.productos[0];
    image.src = firstProduct && /^https?:\/\//i.test(firstProduct.imagen)
      ? firstProduct.imagen
      : 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=500&q=85';
    image.alt = firstProduct?.nombre ?? 'Productos del pedido';

    const info = document.createElement('div');
    info.className = 'order-info';
    const status = document.createElement('p');
    status.className = 'status';
    status.textContent = this.estadoPedido(order.estado);
    const title = document.createElement('h2');
    title.textContent = order.productos.map(product => product.nombre).join(', ') || 'Pedido';
    const number = document.createElement('small');
    number.textContent = `N.º de pedido ${order.id_pedido}`;
    info.append(status, title, number);

    const shipping = this.orderMeta('Envío', this.estadoPedido(order.estado));
    const date = this.orderMeta('Fecha del pedido', new Date(order.fecha_pedido).toLocaleDateString('es-MX'));
    const total = this.orderMeta('Monto', new Intl.NumberFormat('es-MX', {
      style: 'currency', currency: 'MXN', maximumFractionDigits: 0
    }).format(order.total));
    const payment = document.createElement('div');
    payment.className = 'order-meta payment-meta';
    const paymentLabel = document.createElement('small');
    paymentLabel.textContent = 'Pago';
    const paymentStatus = document.createElement('strong');
    paymentStatus.className = 'payment-status';
    paymentStatus.textContent = order.pagoConfirmado
      ? 'Confirmación manual registrada'
      : 'Pendiente';
    payment.append(paymentLabel, paymentStatus);

    if (!order.pagoConfirmado) {
      const confirmButton = document.createElement('button');
      confirmButton.className = 'confirm-payment';
      confirmButton.type = 'button';
      confirmButton.textContent = 'Confirmar pago manual';
      confirmButton.addEventListener('click', () => {
        confirmButton.disabled = true;
        paymentStatus.textContent = 'Registrando confirmación…';
        this.api.registrarPago({
          id_pedido: order.id_pedido,
          monto: order.total,
          tipo: 'Confirmación manual'
        }).subscribe({
          next: () => {
            order.pagoConfirmado = true;
            paymentStatus.textContent = 'Confirmación manual registrada';
            confirmButton.remove();
          },
          error: error => {
            paymentStatus.textContent = mensajeErrorApi(error, 'No se pudo confirmar. Intenta nuevamente.');
            confirmButton.disabled = false;
          }
        });
      });
      payment.append(confirmButton);
    }

    card.append(image, info, shipping, date, total, payment);
    return card;
  }

  private estadoPedido(estado: PedidoCliente['estado']): string {
    const etiquetas: Record<PedidoCliente['estado'], string> = {
      PEDIDO_CONFIRMADO: 'Pedido confirmado',
      PROCESANDO: 'En bodega',
      EN_TRANSITO: 'En tránsito',
      EN_REPARTO: 'En reparto',
      ENTREGADO: 'Entregado'
    };
    return etiquetas[estado];
  }

  private orderMeta(label: string, value: string): HTMLElement {
    const meta = document.createElement('div');
    meta.className = 'order-meta';
    const heading = document.createElement('small');
    heading.textContent = label;
    const content = document.createElement('strong');
    content.textContent = value;
    meta.append(heading, content);
    return meta;
  }
}