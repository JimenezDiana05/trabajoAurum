import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, Subject } from 'rxjs';
import { ApiService, ProductoCliente } from '../../core/api.service';
import { Catalogo } from './catalogo';

describe('Catalogo', () => {
  let component: Catalogo;
  let fixture: ComponentFixture<Catalogo>;
  let catalogRequests: number;
  let catalogSource: Subject<ProductoCliente[]>;

  beforeEach(async () => {
    window.history.replaceState({}, '', '/');
    catalogRequests = 0;
    catalogSource = new Subject<ProductoCliente[]>();
    await TestBed.configureTestingModule({
      imports: [Catalogo],
      providers: [
        provideRouter([]),
        {
          provide: ApiService,
          useValue: {
            catalogoCliente: () => {
              catalogRequests += 1;
              return catalogSource.asObservable();
            },
            misPedidos: () => of([])
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Catalogo);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('does not render the catalog hero section', () => {
    expect(fixture.nativeElement.querySelector('.catalog-hero')).toBeNull();
  });

  it('finishes loading and reports when the catalog has no products', () => {
    catalogSource.next([]);
    expect(catalogRequests).toBe(1);
    expect(fixture.nativeElement.querySelector('.catalog-status').textContent.trim())
      .toBe('No hay productos disponibles.');
  });

  it('navigates to the selected product without reloading the page', async () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    window.history.replaceState({}, '', '/catalogo?categoria=anillos#productos');
    const product: ProductoCliente = {
      id: '9',
      nombre: 'Anillo de plata',
      categoria: 'Anillos',
      descripcion: 'Plata esterlina',
      precio: 1250,
      peso: 4.5,
      material: 'Plata',
      imagen: 'https://example.test/product.jpg',
      stock: 3
    };
    catalogSource.next([product]);
    await fixture.whenStable();

    const link = fixture.nativeElement.querySelector('.product-image a') as HTMLAnchorElement | null;
    expect(link).not.toBeNull();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    link?.dispatchEvent(click);

    expect(click.defaultPrevented).toBe(true);
    expect(navigate).toHaveBeenCalledWith(['/producto'], {
      queryParams: { id: '9', back: '/catalogo?categoria=anillos#productos' },
      state: {
        product,
        returnUrl: '/catalogo?categoria=anillos#productos'
      }
    });
  });
});
