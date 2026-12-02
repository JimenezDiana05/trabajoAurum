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

  it('shows the product while it is still loading', () => {
    component.loading = true;
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.product-layout')).not.toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Cargando producto');
  });

  it('confirms the product was added before returning to the origin', () => {
    const events: string[] = [];
    vi.spyOn(window, 'alert').mockImplementation(() => events.push('alert'));
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockImplementation(async () => {
      events.push('navigate');
      return true;
    });
    component.returnUrl = '/inicio-cliente#productos';

    component.addToCart();

    expect(window.alert).toHaveBeenCalledWith('La pieza se agregó correctamente a tu bolsa.');
    expect(TestBed.inject(Router).navigateByUrl).toHaveBeenCalledWith('/inicio-cliente#productos');
    expect(events).toEqual(['alert', 'navigate']);
  });
});
