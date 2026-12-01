import { Component, AfterViewInit, ViewEncapsulation, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, mensajeErrorApi } from '../../core/api.service';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  variant?: string;
  engraving?: string;
}

type AddressField = 'calle' | 'colonia' | 'cp' | 'ciudad' | 'estado';

const addressRules: Array<{
  name: AddressField;
  validate: (value: string) => boolean;
  message: string;
}> = [
  {
    name: 'calle',
    validate: value => value.length >= 2,
    message: 'Escribe una calle con al menos dos caracteres.'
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
    validate: value => value.length >= 2,
    message: 'Escribe una ciudad con al menos dos caracteres.'
  },
  {
    name: 'estado',
    validate: value => value.length >= 2 && /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ .'-]+$/.test(value),
    message: 'El estado solo puede contener letras, espacios y guiones.'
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
    }

    const money = new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0
    });

    let items: CartItem[] = [];
    try {
      const stored = JSON.parse(localStorage.getItem('aurum-cart') || '[]');
      if (Array.isArray(stored)) items = stored;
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
        image.src = `https://images.unsplash.com/${({
          eclat: 'photo-1605100804763-247f67b3557e',
          halo: 'photo-1617038220319-276d3cfab638',
          lumiere: 'photo-1535632066927-ab7c9ab60908',
          riviere: 'photo-1611591437281-460bfbe1220a',
          estela: 'photo-1611652022419-a9419f74343d',
          orbita: 'photo-1599643478518-a784e5dc4c8f',
          serein: 'photo-1611652022419-a9419f74343d',
          celeste: 'photo-1617038220319-276d3cfab638'
        } as Record<string, string>)[item.id] || 'photo-1605100804763-247f67b3557e'}?auto=format&fit=crop&w=160&q=85`;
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
        this.setValue(form, 'nombre', customer.nombre);
        this.setValue(form, 'apellido', [customer.apellido_paterno, customer.apellido_materno].filter(Boolean).join(' '));
        this.setValue(form, 'correo', customer.correo);
        this.setValue(form, 'telefono', customer.telefono);
      },
      error: error => {
        if (status) status.textContent = mensajeErrorApi(error, 'Inicia sesión para finalizar tu pedido.');
      }
    });

    form?.addEventListener('submit', event => {
      event.preventDefault();
      if (!this.validarDireccion(form)) {
        if (status) status.textContent = 'Corrige los campos marcados antes de confirmar el pedido.';
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
        return;
      }
      if (items.length === 0) {
        if (status) status.textContent = 'El carrito está vacío.';
        return;
      }

      const data = new FormData(form);
      if (submit) submit.disabled = true;
      if (status) status.textContent = 'Registrando tu pedido…';
      this.api.crearPedido({
        direccion: {
          calle: String(data.get('calle') || '').trim(),
          numero: String(data.get('numero') || '').trim(),
          colonia: String(data.get('colonia') || '').trim(),
          cp: String(data.get('cp') || '').trim(),
          ciudad: String(data.get('ciudad') || '').trim(),
          estado: String(data.get('estado') || '').trim(),
          referencias: String(data.get('referencias') || '').trim()
        },
        items: items.map(item => ({
          id_producto: Number(item.id),
          cantidad: item.quantity
        }))
      }).subscribe({
        next: result => {
          try {
            localStorage.setItem('aurum-cart', '[]');
          } catch (error) {
            console.error('El pedido se guardó, pero no se pudo limpiar el carrito local.', error);
          }
          if (status) status.textContent = `Pedido ${result.id_pedido} registrado. El pago queda pendiente.`;
          void this.router.navigate(['/pedidos']);
        },
        error: error => {
          if (status) status.textContent = mensajeErrorApi(error, 'No se pudo registrar el pedido. Intenta nuevamente.');
          if (submit) submit.disabled = false;
        }
      });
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
}
