import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ApiService } from '../core/api.service';
import { SalesComponent } from './sales.component';

describe('SalesComponent', () => {
  let fixture: ComponentFixture<SalesComponent>;
  let cargarVentas: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    cargarVentas = vi.fn(() => of({
      ventas: [
        {
          idPedido: '12',
          productos: [
            { idProducto: '9', nombreProducto: 'Anillo de plata', cantidad: 2 },
            { idProducto: '10', nombreProducto: 'Collar de oro', cantidad: 1 }
          ],
          cantidad: 3,
          cliente: 'Diana Jiménez López',
          fecha: '2026-12-01T10:00:00',
          precioTotal: 3000
        },
        {
          idPedido: '13',
          productos: [{ idProducto: '11', nombreProducto: 'Pulsera de plata', cantidad: 1 }],
          cantidad: 1,
          cliente: 'Ana Pérez',
          fecha: '2026-12-02T11:30:00',
          precioTotal: 700
        }
      ],
      advertencias: []
    }));

    await TestBed.configureTestingModule({
      imports: [SalesComponent],
      providers: [{
        provide: ApiService,
        useValue: { ventas: cargarVentas }
      }]
    }).compileComponents();
    fixture = TestBed.createComponent(SalesComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('shows every order at once with its date and without payment information', () => {
    const rows = fixture.nativeElement.querySelectorAll('.sales-table tr') as NodeListOf<HTMLTableRowElement>;
    const headerElements = fixture.nativeElement.querySelectorAll('.sales-table th') as NodeListOf<HTMLElement>;
    const headers = Array.from(headerElements, header => header.textContent?.trim());

    expect(rows).toHaveLength(3);
    expect(rows[1].textContent).toContain('Anillo de plata');
    expect(rows[1].textContent).toContain('Collar de oro');
    expect(rows[1].textContent).toContain('2026');
    expect(rows[2].textContent).toContain('Pulsera de plata');
    expect(headers).not.toContain('Tipo de pago');
    expect(fixture.nativeElement.textContent).not.toContain('Forma de pago');
  });

  it('reloads sales when the refresh control is used', () => {
    const refresh = fixture.nativeElement.querySelector('.refresh') as HTMLButtonElement;
    refresh.click();

    expect(cargarVentas).toHaveBeenCalledTimes(2);
  });
});
