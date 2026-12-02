import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ApiService, Envio } from '../core/api.service';
import { ShipmentsComponent } from './shipments.component';

describe('ShipmentsComponent', () => {
  let fixture: ComponentFixture<ShipmentsComponent>;
  let envios: Envio[];
  let envioCreado: {
    id_pedido: number;
    id_direccion: number;
    estado: 'PROCESANDO' | 'EN_TRANSITO' | 'EN_REPARTO' | 'ENTREGADO';
    fecha_envio: string | null;
    fecha_entrega: string | null;
  } | undefined;
  let envioActualizado: {
    id: string;
    request: {
      estado: 'PROCESANDO' | 'EN_TRANSITO' | 'EN_REPARTO' | 'ENTREGADO';
      fecha_envio: string | null;
      fecha_entrega: string | null;
    };
  } | undefined;

  beforeEach(async () => {
    envioCreado = undefined;
    envioActualizado = undefined;
    const pedidoPendiente: Envio = {
      idEnvio: 'pedido-21',
      idPedido: '21',
      tieneEnvio: false,
      idDireccion: '9',
      paqueteria: 'Pendiente',
      producto: 'Pedido 21',
      ciudad: 'Dirección 9',
      guia: 'Pendiente',
      fechaEnvio: null,
      fechaEntrega: null,
      estado: 'PEDIDO_CONFIRMADO'
    };
    envios = [pedidoPendiente];

    await TestBed.configureTestingModule({
      imports: [ShipmentsComponent],
      providers: [{
        provide: ApiService,
        useValue: {
          enviosAdministrativos: () => of({ envios, advertencias: [] }),
          crearEnvio: (request: NonNullable<typeof envioCreado>) => {
            envioCreado = request;
            envios = [{
              ...pedidoPendiente,
              idEnvio: '32',
              tieneEnvio: true,
              estado: 'PROCESANDO'
            }];
            return of({ mensaje: 'Envío registrado correctamente.' });
          },
          actualizarEnvio: (id: string, request: NonNullable<typeof envioActualizado>['request']) => {
            envioActualizado = { id, request };
            return of({ mensaje: 'Envío actualizado.' });
          },
          direccion: () => of({
            id_direccion: 9,
            id_cliente: 21,
            calle: 'Calle',
            numero: '1',
            colonia: 'Centro',
            cp: '12345',
            ciudad: 'Ciudad',
            estado: 'Estado',
            referencias: ''
          }),
          cliente: () => of({
            id_cliente: 21,
            nombre: 'Diana',
            apellido_paterno: 'Jiménez',
            apellido_materno: 'López',
            telefono: '5512345678',
            correo: 'diana@example.test'
          })
        }
      }]
    }).compileComponents();
    fixture = TestBed.createComponent(ShipmentsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('creates a shipment row when an older order is moved to the warehouse', () => {
    const select = fixture.nativeElement.querySelector(
      'select[aria-label="Actualizar estado del pedido 21"]'
    ) as HTMLSelectElement;
    select.value = 'PROCESANDO';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(envioCreado).toBeUndefined();
    const updateButton = fixture.nativeElement.querySelector('.update-state') as HTMLButtonElement;
    updateButton.click();
    fixture.detectChanges();

    expect(envioCreado).toEqual({
      id_pedido: 21,
      id_direccion: 9,
      estado: 'PROCESANDO',
      fecha_envio: null,
      fecha_entrega: null
    });
    expect(fixture.componentInstance.envios()[0].estado).toBe('PROCESANDO');
    expect(fixture.nativeElement.textContent).toContain('Envío registrado correctamente.');
  });

  it('hides the general refresh button while keeping shipment status updates available', () => {
    expect(fixture.nativeElement.querySelector('.refresh')).toBeNull();
    expect(fixture.nativeElement.querySelector('.update-state')).not.toBeNull();
  });

  it('persists the en-reparto state for an existing shipment', () => {
    const shipment: Envio = {
      idEnvio: '32',
      idPedido: '21',
      tieneEnvio: true,
      idDireccion: '9',
      paqueteria: 'Aurum Express',
      producto: 'Pedido 21',
      ciudad: 'Dirección 9',
      guia: 'GUIA-32',
      fechaEnvio: '2026-12-02T10:00:00',
      fechaEntrega: null,
      estado: 'EN_TRANSITO'
    };
    fixture.componentInstance.envios.set([shipment]);
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector(
      'select[aria-label="Actualizar estado del pedido 21"]'
    ) as HTMLSelectElement;
    select.value = 'EN_REPARTO';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();

    expect(envioActualizado).toBeUndefined();
    const updateButton = fixture.nativeElement.querySelector('.update-state') as HTMLButtonElement;
    updateButton.click();
    fixture.detectChanges();

    expect(envioActualizado).toEqual({
      id: '32',
      request: {
        estado: 'EN_REPARTO',
        fecha_envio: shipment.fechaEnvio,
        fecha_entrega: null
      }
    });
  });

  it('scrolls to shipment details and keeps the displayed status and guide current', () => {
    const shipment: Envio = {
      idEnvio: '32',
      idPedido: '21',
      tieneEnvio: true,
      idDireccion: '9',
      paqueteria: 'Aurum Express',
      producto: 'Pedido 21',
      ciudad: 'Dirección 9',
      guia: 'GUIA-32',
      fechaEnvio: '2026-12-02T10:00:00',
      fechaEntrega: null,
      estado: 'EN_TRANSITO'
    };
    const scrollIntoView = vi.fn();
    const previousScroll = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollIntoView');
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView
    });

    try {
      envios = [shipment];
      fixture.componentInstance.cargarEnvios();
      fixture.detectChanges();

      const buttons = fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>;
      const detailsButton = Array.from(buttons)
        .find(button => button.textContent?.includes('Ver detalles'));
      if (!detailsButton) throw new Error('No se encontró el botón Ver detalles.');
      detailsButton.click();
      fixture.detectChanges();

      const details = fixture.nativeElement.querySelector('#shipment-details') as HTMLElement;
      const firstShipment = fixture.nativeElement.querySelector('.card.row') as HTMLElement;
      expect(details.textContent).toContain('en transito');
      expect(details.textContent).toContain('GUIA-32');
      expect(details.textContent).toContain('Aurum Express');
      expect(details.textContent).toContain('Diana Jiménez López');
      expect(details.textContent).toContain('5512345678');
      expect(details.textContent).toContain('Calle 1, Centro, 12345, Ciudad, Estado');
      expect(details.compareDocumentPosition(firstShipment) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });

      envios = [{ ...shipment, estado: 'EN_REPARTO', guia: 'GUIA-32-ACTUALIZADA' }];
      fixture.componentInstance.cargarEnvios();
      fixture.detectChanges();

      expect(details.textContent).toContain('en reparto');
      expect(details.textContent).toContain('GUIA-32-ACTUALIZADA');
    } finally {
      if (previousScroll) {
        Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', previousScroll);
      } else {
        Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView');
      }
    }
  });
});
