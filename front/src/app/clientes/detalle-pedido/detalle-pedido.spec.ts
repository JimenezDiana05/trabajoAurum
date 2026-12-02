import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { provideAppTestingDependencies } from '../../../testing/providers';
import { ApiService } from '../../core/api.service';
import { DetallePedido } from './detalle-pedido';

describe('DetallePedido', () => {
  let component: DetallePedido;
  let fixture: ComponentFixture<DetallePedido>;

  beforeEach(async () => {
    localStorage.setItem('aurum-cart', '[]');
    await TestBed.configureTestingModule({
      imports: [DetallePedido],
      providers: provideAppTestingDependencies()
    }).compileComponents();

    fixture = TestBed.createComponent(DetallePedido);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('prefills the contact fields from the saved customer profile', async () => {
    const api = TestBed.inject(ApiService);
    vi.spyOn(api, 'perfil').mockReturnValue(of({
      id_cliente: 1,
      nombre: 'Diana',
      apellido_paterno: 'Jiménez',
      apellido_materno: 'López',
      telefono: '5512345678',
      correo: 'diana@example.test'
    }));
    fixture.destroy();
    fixture = TestBed.createComponent(DetallePedido);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.nativeElement.querySelector('.checkout-form') as HTMLFormElement;

    expect((form.elements.namedItem('nombre') as HTMLInputElement).value).toBe('Diana');
    expect((form.elements.namedItem('apellido') as HTMLInputElement).value).toBe('Jiménez López');
    expect((form.elements.namedItem('correo') as HTMLInputElement).value).toBe('diana@example.test');
    expect((form.elements.namedItem('telefono') as HTMLInputElement).value).toBe('5512345678');
  });

  it('accepts a blank optional street number', () => {
    const form = fixture.nativeElement.querySelector('.checkout-form') as HTMLFormElement;
    const values: Record<string, string> = {
      calle: 'Avenida Central',
      numero: '',
      colonia: 'Centro 2',
      cp: '01234',
      ciudad: 'Ciudad de México',
      estado: 'Ciudad de México'
    };
    for (const [name, value] of Object.entries(values)) {
      const input = form.elements.namedItem(name) as HTMLInputElement;
      input.value = value;
    }

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(fixture.nativeElement.querySelector('.checkout-status').textContent)
      .toContain('El carrito está vacío.');
    expect((form.elements.namedItem('numero') as HTMLInputElement).getAttribute('aria-invalid'))
      .toBe('false');
  });

  it('shows a Spanish validation message for letters in the postal code', () => {
    const form = fixture.nativeElement.querySelector('.checkout-form') as HTMLFormElement;
    const values: Record<string, string> = {
      calle: 'Avenida Central',
      colonia: 'Centro',
      cp: '12A45',
      ciudad: 'Ciudad de México',
      estado: 'Ciudad de México'
    };
    for (const [name, value] of Object.entries(values)) {
      (form.elements.namedItem(name) as HTMLInputElement).value = value;
    }

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect((form.elements.namedItem('cp') as HTMLInputElement).getAttribute('aria-invalid'))
      .toBe('true');
    expect(fixture.nativeElement.querySelector('#error-cp').textContent)
      .toContain('El código postal debe contener cinco números.');
  });

  it('rejects numbers in the state and accepts numbers in the neighborhood', () => {
    const form = fixture.nativeElement.querySelector('.checkout-form') as HTMLFormElement;
    const values: Record<string, string> = {
      calle: 'Avenida Central',
      colonia: 'Centro 2',
      cp: '01234',
      ciudad: 'Ciudad de México',
      estado: 'Estado 2'
    };
    for (const [name, value] of Object.entries(values)) {
      (form.elements.namedItem(name) as HTMLInputElement).value = value;
    }

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect((form.elements.namedItem('colonia') as HTMLInputElement).getAttribute('aria-invalid'))
      .toBe('false');
    expect((form.elements.namedItem('estado') as HTMLInputElement).getAttribute('aria-invalid'))
      .toBe('true');
    expect(fixture.nativeElement.querySelector('#error-estado').textContent)
      .toContain('El estado solo puede contener letras');
  });

  it('rejects numbers in the city and allows them in the street address', () => {
    const form = fixture.nativeElement.querySelector('.checkout-form') as HTMLFormElement;
    const values: Record<string, string> = {
      calle: 'Calle 16 de Septiembre',
      colonia: 'Centro 2',
      cp: '01234',
      ciudad: 'Ciudad 2',
      estado: 'Ciudad de México'
    };
    for (const [name, value] of Object.entries(values)) {
      (form.elements.namedItem(name) as HTMLInputElement).value = value;
    }

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect((form.elements.namedItem('calle') as HTMLInputElement).getAttribute('aria-invalid'))
      .toBe('false');
    expect((form.elements.namedItem('ciudad') as HTMLInputElement).getAttribute('aria-invalid'))
      .toBe('true');
    expect(fixture.nativeElement.querySelector('#error-ciudad').textContent)
      .toContain('La ciudad solo puede contener letras');
  });

  it('validates optional street number and references when provided', () => {
    const form = fixture.nativeElement.querySelector('.checkout-form') as HTMLFormElement;
    const values: Record<string, string> = {
      calle: 'Calle 16 de Septiembre',
      numero: '10@',
      colonia: 'Centro 2',
      cp: '01234',
      ciudad: 'Ciudad de México',
      estado: 'Ciudad de México',
      referencias: 'Puerta @'
    };
    for (const [name, value] of Object.entries(values)) {
      (form.elements.namedItem(name) as HTMLInputElement).value = value;
    }

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect((form.elements.namedItem('numero') as HTMLInputElement).getAttribute('aria-invalid'))
      .toBe('true');
    expect(fixture.nativeElement.querySelector('#error-numero').textContent)
      .toContain('El número solo puede contener');
    expect((form.elements.namedItem('referencias') as HTMLInputElement).getAttribute('aria-invalid'))
      .toBe('true');
    expect(fixture.nativeElement.querySelector('#error-referencias').textContent)
      .toContain('Las referencias permiten');
  });

  it('removes non-letter and non-digit input from payment fields', () => {
    const form = fixture.nativeElement.querySelector('.checkout-form') as HTMLFormElement;
    const inputValues: Record<string, string> = {
      cardholder: 'Diana2 López!',
      cardNumber: '1234abcd567890123456',
      cardExpiry: '0530',
      cardCvc: '12a3'
    };

    for (const [name, value] of Object.entries(inputValues)) {
      const input = form.elements.namedItem(name) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    expect((form.elements.namedItem('cardholder') as HTMLInputElement).value).toBe('Diana López');
    expect((form.elements.namedItem('cardNumber') as HTMLInputElement).value).toBe('1234567890123456');
    expect((form.elements.namedItem('cardExpiry') as HTMLInputElement).value).toBe('05/30');
    expect((form.elements.namedItem('cardCvc') as HTMLInputElement).value).toBe('123');
  });

  it('creates an order, confirms the exact amount, and empties the cart', async () => {
    const api = TestBed.inject(ApiService);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const createOrder = vi.spyOn(api, 'crearPedido').mockReturnValue(of({
      id_pedido: 42,
      total: 2500,
      mensaje: 'Pedido creado.'
    }));
    const registerPayment = vi.spyOn(api, 'registrarPago').mockReturnValue(of({
      mensaje: 'Pago registrado y confirmado correctamente.'
    }));

    fixture.destroy();
    localStorage.setItem('aurum-cart', JSON.stringify([{
      id: '9',
      name: 'Anillo de plata',
      price: 2500,
      quantity: 1,
      image: 'https://example.test/silver-ring.jpg'
    }]));
    fixture = TestBed.createComponent(DetallePedido);
    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.nativeElement.querySelector('.checkout-form') as HTMLFormElement;
    expect((form.querySelector('.place-order') as HTMLButtonElement).textContent?.trim())
      .toBe('Confirmar pedido');
    const values: Record<string, string> = {
      calle: 'Calle 16 de Septiembre',
      numero: '',
      colonia: 'Centro 2',
      cp: '01234',
      ciudad: 'Ciudad de México',
      estado: 'Ciudad de México',
      cardholder: 'Tarjeta Demo',
      cardNumber: '0000000000000000',
      cardExpiry: '05/30',
      cardCvc: '123'
    };
    for (const [name, value] of Object.entries(values)) {
      (form.elements.namedItem(name) as HTMLInputElement).value = value;
    }

    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();

    expect(createOrder).toHaveBeenCalledWith(expect.objectContaining({
      items: [{ id_producto: 9, cantidad: 1 }]
    }));
    expect(registerPayment).toHaveBeenCalledWith({
      id_pedido: 42,
      monto: 2500,
      tipo: 'Tarjeta de crédito'
    });
    expect(navigate).toHaveBeenCalledWith(['/pedidos']);
    expect(JSON.stringify(createOrder.mock.calls[0]?.[0])).not.toContain('0000000000000000');
    expect(localStorage.getItem('aurum-cart')).toBe('[]');
  });

  it('rejects invalid card fields without creating an order', async () => {
    const api = TestBed.inject(ApiService);
    const createOrder = vi.spyOn(api, 'crearPedido');

    fixture.destroy();
    localStorage.setItem('aurum-cart', JSON.stringify([{
      id: '9',
      name: 'Anillo de plata',
      price: 2500,
      quantity: 1
    }]));
    fixture = TestBed.createComponent(DetallePedido);
    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.nativeElement.querySelector('.checkout-form') as HTMLFormElement;
    const validValues: Record<string, string> = {
      calle: 'Calle 16 de Septiembre',
      colonia: 'Centro 2',
      cp: '01234',
      ciudad: 'Ciudad de México',
      estado: 'Ciudad de México',
      cardholder: 'Tarjeta Demo',
      cardNumber: '0000000000000000',
      cardExpiry: '05/30',
      cardCvc: '123'
    };
    const invalidValues = [
      { field: 'cardholder', value: 'Demo 1', message: 'nombre del titular' },
      { field: 'cardNumber', value: '123456789012345', message: 'exactamente 16 números' },
      { field: 'cardNumber', value: '000000000000000a', message: 'exactamente 16 números' },
      { field: 'cardExpiry', value: '01/20', message: 'vigencia futura' },
      { field: 'cardExpiry', value: '0530', message: 'vigencia futura' },
      { field: 'cardCvc', value: '12', message: 'exactamente 3 números' },
      { field: 'cardCvc', value: '12a', message: 'exactamente 3 números' }
    ] as const;

    for (const invalid of invalidValues) {
      for (const [name, value] of Object.entries(validValues)) {
        (form.elements.namedItem(name) as HTMLInputElement).value = value;
      }
      (form.elements.namedItem(invalid.field) as HTMLInputElement).value = invalid.value;
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      expect((form.elements.namedItem(invalid.field) as HTMLInputElement).getAttribute('aria-invalid'))
        .toBe('true');
      expect(fixture.nativeElement.querySelector(`#error-${invalid.field}`).textContent)
        .toContain(invalid.message);
    }

    expect(createOrder).not.toHaveBeenCalled();
  });
});
