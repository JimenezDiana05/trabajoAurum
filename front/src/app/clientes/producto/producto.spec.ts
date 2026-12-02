import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideAppTestingDependencies } from '../../../testing/providers';
import { Producto } from './producto';

describe('Producto', () => {
  let component: Producto;
  let fixture: ComponentFixture<Producto>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Producto],
      providers: provideAppTestingDependencies()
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

  it('confirms the product was added before returning to the origin', () => {
    const events: string[] = [];
    vi.spyOn(window, 'alert').mockImplementation(() => events.push('alert'));
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockImplementation(async () => {
      events.push('navigate');
      return true;
    });
    component.product = {
      id: '9',
      name: 'Anillo de plata',
      category: 'Anillos',
      collection: 'Aurum',
      description: 'Plata esterlina',
      longDescription: 'Anillo de plata esterlina.',
      price: '$1,250',
      amount: 1250,
      image: 'https://example.test/product.jpg',
      images: ['https://example.test/product.jpg'],
      specifications: [],
      delivery: 'Entrega por confirmar',
      optionLabel: 'Presentación',
      options: ['Pieza única'],
      hasEngraving: false,
      stock: 3
    };
    component.selectedOption = 'Pieza única';
    component.returnUrl = '/inicio-cliente#productos';
    localStorage.removeItem('aurum-cart');

    component.addToCart();

    expect(window.alert).toHaveBeenCalledWith('La pieza se agregó correctamente a tu bolsa.');
    expect(TestBed.inject(Router).navigateByUrl).toHaveBeenCalledWith('/inicio-cliente#productos');
    expect(events).toEqual(['alert', 'navigate']);
    expect(JSON.parse(localStorage.getItem('aurum-cart') || '[]')[0].id).toBe('9');
    localStorage.removeItem('aurum-cart');
  });
});
