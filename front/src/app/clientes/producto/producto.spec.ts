import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Location } from '@angular/common';
import { ActivatedRoute, convertToParamMap, ParamMap, provideRouter, Router } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { ApiService, ProductoCliente } from '../../core/api.service';
import { Producto } from './producto';

describe('Producto', () => {
  let component: Producto;
  let fixture: ComponentFixture<Producto>;
  let queryParams: BehaviorSubject<ParamMap>;
  let loadProduct: ReturnType<typeof vi.fn>;

  const apiProduct: ProductoCliente = {
    id: '9',
    nombre: 'Anillo de plata',
    categoria: 'Anillos',
    descripcion: 'Anillo de plata esterlina con acabado pulido.',
    precio: 1250,
    peso: 4.5,
    kilates: 18,
    material: 'Plata esterlina',
    imagen: 'https://example.test/product.jpg',
    stock: 3
  };

  beforeEach(async () => {
    window.history.replaceState({}, '', '/');
    queryParams = new BehaviorSubject(convertToParamMap({}));
    loadProduct = vi.fn((id: string) => of({ ...apiProduct, id }));
    await TestBed.configureTestingModule({
      imports: [Producto],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { queryParamMap: queryParams.asObservable() }
        },
        {
          provide: ApiService,
          useValue: { productoCliente: loadProduct }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(Producto);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('does not show the fallback ring before the selected product loads', () => {
    expect(component.product).toBeNull();
    expect(fixture.nativeElement.querySelector('.product-layout')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Anillo Solitario Éclat');
  });

  it('loads and shows the product description, price, stock, and specifications', async () => {
    queryParams.next(convertToParamMap({ id: '9', back: '/catalogo' }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.product-copy h1').textContent.trim())
      .toBe('Anillo de plata');
    expect(fixture.nativeElement.querySelector('.product-price').textContent.trim())
      .toBe('$1,250');
    expect(fixture.nativeElement.querySelector('.product-stock').textContent)
      .toContain('3 unidades disponibles');
    expect(fixture.nativeElement.querySelector('.product-description-block').textContent)
      .toContain('Anillo de plata esterlina con acabado pulido.');
    expect(fixture.nativeElement.querySelector('.product-specifications').textContent)
      .toContain('Plata esterlina');
    expect(fixture.nativeElement.querySelector('.product-thumbnails')).toBeNull();
  });

  it('shows the clicked product immediately and returns to its originating history entry', async () => {
    window.history.replaceState({ product: apiProduct, returnUrl: '/catalogo?categoria=anillos' }, '', '/producto?id=9');
    const back = vi.spyOn(TestBed.inject(Location), 'back');
    queryParams.next(convertToParamMap({ id: '9', back: '/catalogo?categoria=anillos' }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(loadProduct).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.product-copy h1').textContent.trim())
      .toBe('Anillo de plata');
    expect(component.returnUrl).toBe('/catalogo?categoria=anillos');

    fixture.nativeElement.querySelector('.product-back').click();

    expect(back).toHaveBeenCalledOnce();
  });

  it('keeps the product page open after adding the item to the cart', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
    component.product = {
      id: '9',
      name: 'Anillo de plata',
      category: 'Anillos',
      collection: 'Aurum',
      description: 'Plata esterlina',
      price: '$1,250',
      amount: 1250,
      image: 'https://example.test/product.jpg',
      images: ['https://example.test/product.jpg'],
      specifications: [],
      stock: 3
    };
    component.selectedOption = 'Pieza única';
    component.returnUrl = '/inicio-cliente#productos';
    localStorage.removeItem('aurum-cart');

    component.addToCart();

    expect(component.addMessage).toBe('La pieza se agregó correctamente a tu bolsa.');
    expect(navigate).not.toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem('aurum-cart') || '[]')[0]).toEqual(
      expect.objectContaining({
        id: '9',
        name: 'Anillo de plata',
        image: 'https://example.test/product.jpg'
      })
    );
    localStorage.removeItem('aurum-cart');
  });
});
