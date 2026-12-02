import { Component, AfterViewInit, ViewEncapsulation, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, mensajeErrorApi } from '../../core/api.service';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  variant?: string;
  engraving?: string;
}

type AddressField = 'calle' | 'numero' | 'colonia' | 'cp' | 'ciudad' | 'estado' | 'referencias';

const addressRules: Array<{
  name: AddressField;
  validate: (value: string) => boolean;
  message: string;
}> = [
  {
    name: 'calle',
    validate: value => value.length >= 2 && /^[\p{L}\p{N} .,'#/-]+$/u.test(value),
    message: 'La calle debe tener al menos dos caracteres y solo puede contener letras, números y signos comunes.'
  },
  {
    name: 'numero',
    validate: value => value.length === 0 || (value.length <= 20 && /^[\p{L}\p{N} .#/-]+$/u.test(value)),
    message: 'El número solo puede contener letras, números, espacios, puntos, # y guiones (máximo 20 caracteres).'
  },
  {
    name: 'colonia',
    validate: value => value.length >= 2 && /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9 .'-]+$/.test(value),
    message: 'La colonia solo puede contener letras, números, espacios, puntos y guiones.'
  },
  {
    name: 'cp',
    validate: value => /^[0-9]{5}$/.test(value),
    message: 'El código postal debe contener cinco números.'
  },
  {
    name: 'ciudad',
    validate: value => value.length >= 2 && /^[\p{L} .'-]+$/u.test(value),
    message: 'La ciudad solo puede contener letras, espacios, puntos y guiones.'
  },
  {
    name: 'estado',
    validate: value => value.length >= 2 && /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ .'-]+$/.test(value),
    message: 'El estado solo puede contener letras, espacios y guiones.'
  },
  {
    name: 'referencias',
    validate: value => value.length <= 250 && /^[\p{L}\p{N} ,.;:#/-]*$/u.test(value),
    message: 'Las referencias permiten letras, números y signos comunes (máximo 250 caracteres).'
  }
];

type CardField = 'cardholder' | 'cardNumber' | 'cardExpiry' | 'cardCvc';

const isValidCardNumber = (value: string): boolean => /^[0-9]{16}$/.test(value);

const paymentRules: Array<{
  name: CardField;
  validate: (value: string) => boolean;
  message: string;
}> = [
  {
    name: 'cardholder',
    validate: value => value.trim().length >= 3 && /^[\p{L} ]+$/u.test(value.trim()),
    message: 'El nombre del titular solo puede contener letras y espacios.'
  },
  {
    name: 'cardNumber',
    validate: isValidCardNumber,
    message: 'La tarjeta debe contener exactamente 16 números, sin letras.'
  },
  {
    name: 'cardExpiry',
    validate: value => {
      const match = /^(0[1-9]|1[0-2])\/([0-9]{2})$/.exec(value.trim());
      if (!match) return false;
      const expiryYear = 2000 + Number(match[2]);
      const currentDate = new Date();
      return expiryYear > currentDate.getFullYear() ||
        expiryYear === currentDate.getFullYear() &&
        Number(match[1]) >= currentDate.getMonth() + 1;
    },
    message: 'Escribe una vigencia futura con formato MM/AA.'
  },
  {
    name: 'cardCvc',
    validate: value => /^[0-9]{3}$/.test(value.trim()),
    message: 'El CVV debe contener exactamente 3 números.'
  }
];

@Component({
  selector: 'app-detalle-pedido',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './detalle-pedido.html',
  styleUrl: './detalle-pedido.css',
  encapsulation: ViewEncapsulation.None
})
export class DetallePedido implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly camposTocados = new Set<AddressField>();
  private readonly camposTarjetaTocados = new Set<CardField>();
  private orderId: number | null = null;
  private orderTotal = 0;

  ngAfterViewInit(): void {
    if (typeof document === 'undefined') return;

    const form = document.querySelector<HTMLFormElement>('.checkout-form');
    const submit = document.querySelector<HTMLButtonElement>('.place-order');
    const status = document.querySelector<HTMLElement>('.checkout-status');
    const checkoutItems = document.querySelector<HTMLElement>('#checkout-items');

    if (form) {
      for (const rule of addressRules) {
        const field = form.elements.namedItem(rule.name);
        if (!(field instanceof HTMLInputElement)) continue;
        field.addEventListener('blur', () => {
          this.camposTocados.add(rule.name);
          this.validarCampo(form, rule);
        });
        field.addEventListener('input', () => {
          if (this.camposTocados.has(rule.name)) this.validarCampo(form, rule);
        });
      }

      for (const rule of paymentRules) {
        const field = form.elements.namedItem(rule.name);
        if (!(field instanceof HTMLInputElement)) continue;
        field.addEventListener('blur', () => {
          this.camposTarjetaTocados.add(rule.name);
          this.validarCampoTarjeta(form, rule);
        });
        field.addEventListener('input', () => {
          if (rule.name === 'cardholder') {
            field.value = field.value.replace(/[^\p{L} ]/gu, '');
          } else if (rule.name === 'cardNumber') {
            field.value = field.value.replace(/\D/g, '').slice(0, 16);
          } else if (rule.name === 'cardExpiry') {
            const digits = field.value.replace(/\D/g, '').slice(0, 4);
            field.value = digits.length > 2
              ? `${digits.slice(0, 2)}/${digits.slice(2)}`
              : digits;
          } else {
            field.value = field.value.replace(/\D/g, '').slice(0, 3);
          }
          if (this.camposTarjetaTocados.has(rule.name)) {
            this.validarCampoTarjeta(form, rule);
          }
        });
      }
    }

    const money = new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0
    });

    let items: CartItem[] = [];
    try {
      const stored: unknown = JSON.parse(localStorage.getItem('aurum-cart') || '[]');
      if (Array.isArray(stored)) {
        items = stored.filter((item): item is CartItem =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          Number.isFinite(item.price) &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0
        );
      }
    } catch (error) {
      console.error('No se pudo recuperar el carrito.', error);
    }

    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    if (checkoutItems) {
      items.forEach(item => {
        const link = document.createElement('a');
        link.className = 'checkout-item';
        link.href = `/producto?id=${encodeURIComponent(item.id)}&back=%2Fdetalle-pedido`;
        link.setAttribute('aria-label', `Ver ${item.name}`);

        const image = document.createElement('img');
        image.src = item.image ||
          'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=160&q=85';
        image.alt = '';

        const details = document.createElement('span');
        details.className = 'checkout-item-copy';
        const name = document.createElement('strong');
        name.textContent = item.name;
        const quantity = document.createElement('small');
        quantity.textContent = [
          `Cantidad: ${item.quantity}`,
          item.variant || '',
          item.engraving ? `Grabado: ${item.engraving}` : ''
        ].filter(Boolean).join(' · ');
        details.append(name, quantity);

        const price = document.createElement('strong');
        price.className = 'checkout-item-price';
        price.textContent = money.format(item.price * item.quantity);
        link.append(image, details, price);
        checkoutItems.append(link);
      });
    }
    document.querySelectorAll('.checkout-total').forEach(element => {
      element.textContent = money.format(total);
    });
    document.querySelectorAll('.checkout-count').forEach(element => {
      const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
      element.textContent = `${quantity} ${quantity === 1 ? 'pieza' : 'piezas'}`;
    });

    this.api.perfil().subscribe({
      next: customer => {
        this.setValue(form, 'nombre', customer.nombre ?? '');
        this.setValue(form, 'apellido', [customer.apellido_paterno, customer.apellido_materno].filter(Boolean).join(' '));
        this.setValue(form, 'correo', customer.correo ?? '');
        this.setValue(form, 'telefono', customer.telefono ?? '');
      },
      error: error => {
        if (status) status.textContent = mensajeErrorApi(error, 'Inicia sesión para finalizar tu pedido.');
      }
    });

    form?.addEventListener('submit', event => {
      event.preventDefault();
      const paymentType = 'Tarjeta de crédito';
      const value = (name: string): string => {
        const field = form.elements.namedItem(name);
        return field instanceof HTMLInputElement ? field.value.trim() : '';
      };

      if (this.orderId !== null) {
        this.confirmarPago(this.orderId, this.orderTotal, paymentType, status, submit);
        return;
      }

      if (!this.validarDireccion(form)) {
        if (status) status.textContent = 'Corrige los campos marcados antes de confirmar el pedido.';
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
        return;
      }
      if (items.length === 0) {
        if (status) status.textContent = 'El carrito está vacío.';
        return;
      }

      if (!this.validarPago(form)) {
        if (status) status.textContent = 'Corrige los campos de tarjeta marcados antes de continuar.';
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
        return;
      }

      this.limpiarCamposTarjeta(form);
      if (submit) submit.disabled = true;
      if (status) status.textContent = 'Registrando tu pedido…';
      this.api.crearPedido({
        direccion: {
          calle: value('calle'),
          numero: value('numero'),
          colonia: value('colonia'),
          cp: value('cp'),
          ciudad: value('ciudad'),
          estado: value('estado'),
          referencias: value('referencias')
        },
        items: items.map(item => ({
          id_producto: Number(item.id),
          cantidad: item.quantity
        }))
      }).subscribe({
        next: result => {
          this.orderId = result.id_pedido;
          this.orderTotal = result.total;
          try {
            localStorage.setItem('aurum-cart', '[]');
            items = [];
          } catch (error) {
            console.error('El pedido se guardó, pero no se pudo limpiar el carrito local.', error);
          }
          this.confirmarPago(result.id_pedido, result.total, paymentType, status, submit);
        },
        error: error => {
          if (status) status.textContent = mensajeErrorApi(error, 'No se pudo registrar el pedido. Intenta nuevamente.');
          if (submit) submit.disabled = false;
        }
      });
    });
  }

  private confirmarPago(
    orderId: number,
    total: number,
    type: string,
    status: HTMLElement | null,
    submit: HTMLButtonElement | null
  ): void {
    if (submit) submit.disabled = true;
    if (status) status.textContent = `Pedido ${orderId} creado. Confirmándolo…`;

    this.api.registrarPago({
      id_pedido: orderId,
      monto: total,
      tipo: type
    }).subscribe({
      next: () => {
        if (status) status.textContent = 'Pedido confirmado y agregado a Mis pedidos.';
        void this.router.navigate(['/pedidos']);
      },
      error: error => {
        if (status) {
          status.textContent = `El pedido ${orderId} ya está creado, pero no se pudo confirmar. Reintenta aquí o desde Mis pedidos. ${mensajeErrorApi(error, 'Intenta nuevamente.')}`;
        }
        if (submit) {
          submit.disabled = false;
          submit.textContent = 'Reintentar confirmación';
        }
      }
    });
  }

  private setValue(form: HTMLFormElement | null, name: string, value: string): void {
    const field = form?.elements.namedItem(name);
    if (field instanceof HTMLInputElement) field.value = value;
  }

  private validarDireccion(form: HTMLFormElement): boolean {
    let valido = true;
    for (const rule of addressRules) {
      this.camposTocados.add(rule.name);
      valido = this.validarCampo(form, rule) && valido;
    }
    return valido;
  }

  private validarPago(form: HTMLFormElement): boolean {
    let valido = true;
    for (const rule of paymentRules) {
      this.camposTarjetaTocados.add(rule.name);
      valido = this.validarCampoTarjeta(form, rule) && valido;
    }
    return valido;
  }

  private limpiarCamposTarjeta(form: HTMLFormElement): void {
    for (const rule of paymentRules) {
      const field = form.elements.namedItem(rule.name);
      if (field instanceof HTMLInputElement) {
        field.value = '';
        field.removeAttribute('aria-invalid');
      }
      const error = form.querySelector<HTMLElement>(`#error-${rule.name}`);
      if (error) {
        error.textContent = '';
        error.hidden = true;
      }
      this.camposTarjetaTocados.delete(rule.name);
    }
  }

  private validarCampo(
    form: HTMLFormElement,
    rule: (typeof addressRules)[number]
  ): boolean {
    const field = form.elements.namedItem(rule.name);
    if (!(field instanceof HTMLInputElement)) return false;
    const error = form.querySelector<HTMLElement>(`#error-${rule.name}`);
    const fieldError = rule.validate(field.value.trim()) ? '' : rule.message;
    const mostrarError = this.camposTocados.has(rule.name);

    field.setAttribute('aria-invalid', String(Boolean(fieldError && mostrarError)));
    if (error) {
      error.textContent = mostrarError ? fieldError : '';
      error.hidden = !mostrarError || !fieldError;
    }
    return !fieldError;
  }

  private validarCampoTarjeta(
    form: HTMLFormElement,
    rule: (typeof paymentRules)[number]
  ): boolean {
    const field = form.elements.namedItem(rule.name);
    if (!(field instanceof HTMLInputElement)) return false;
    const error = form.querySelector<HTMLElement>(`#error-${rule.name}`);
    const fieldError = rule.validate(field.value.trim()) ? '' : rule.message;
    const mostrarError = this.camposTarjetaTocados.has(rule.name);

    field.setAttribute('aria-invalid', String(Boolean(fieldError && mostrarError)));
    if (error) {
      error.textContent = mostrarError ? fieldError : '';
      error.hidden = !mostrarError || !fieldError;
    }
    return !fieldError;
  }
}
