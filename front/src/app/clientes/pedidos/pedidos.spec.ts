import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { provideAppTestingDependencies } from '../../../testing/providers';
import { ApiService } from '../../core/api.service';
import { Pedidos } from './pedidos';

describe('Pedidos', () => {
  let component: Pedidos;
  let fixture: ComponentFixture<Pedidos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Pedidos],
      providers: provideAppTestingDependencies()
    }).compileComponents();

    fixture = TestBed.createComponent(Pedidos);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('lets the customer confirm an unpaid order manually', async () => {
    const api = TestBed.inject(ApiService);
    vi.spyOn(api, 'misPedidos').mockReturnValue(of([{
      id_pedido: 42,
      fecha_pedido: '2026-12-01T10:00:00',
      total: 2500,
      estado: 'PEDIDO_CONFIRMADO',
      pagoConfirmado: false,
      productos: [{
        id_producto: 9,
        nombre: 'Anillo de plata',
        imagen: 'https://example.test/silver-ring.jpg',
        precio: 2500
      }]
    }]));
    const registerPayment = vi.spyOn(api, 'registrarPago').mockReturnValue(of({
      mensaje: 'Pago registrado y confirmado correctamente.'
    }));

    fixture.destroy();
    fixture = TestBed.createComponent(Pedidos);
    fixture.detectChanges();
    await fixture.whenStable();

    const button = fixture.nativeElement.querySelector('.confirm-payment') as HTMLButtonElement;
    expect(button).not.toBeNull();
    button.click();

    expect(registerPayment).toHaveBeenCalledWith({
      id_pedido: 42,
      monto: 2500,
      tipo: 'Confirmación manual'
    });
    expect(fixture.nativeElement.querySelector('.payment-status').textContent)
      .toContain('Confirmación manual registrada');
    expect(fixture.nativeElement.querySelector('.confirm-payment')).toBeNull();
  });
});
