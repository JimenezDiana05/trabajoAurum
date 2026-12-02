import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAppTestingDependencies } from '../../../testing/providers';
import { Carrito } from './carrito';

describe('Carrito', () => {
  let component: Carrito;
  let fixture: ComponentFixture<Carrito>;

  beforeEach(async () => {
    localStorage.setItem('aurum-cart', '[]');
    await TestBed.configureTestingModule({
      imports: [Carrito],
      providers: provideAppTestingDependencies()
    }).compileComponents();

    fixture = TestBed.createComponent(Carrito);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('renders the exact image stored for each cart product', async () => {
    fixture.destroy();
    localStorage.setItem('aurum-cart', JSON.stringify([{
      id: '9',
      name: 'Anillo de plata',
      price: 1250,
      quantity: 1,
      image: 'https://example.test/silver-ring.jpg'
    }]));
    fixture = TestBed.createComponent(Carrito);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.cart-card img').getAttribute('src'))
      .toBe('https://example.test/silver-ring.jpg');
    expect(fixture.nativeElement.querySelector('.cart-card h2').textContent)
      .toContain('Anillo de plata');
  });
});
