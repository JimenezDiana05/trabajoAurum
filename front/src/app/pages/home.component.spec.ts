import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import { ApiService, Producto } from '../core/api.service';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  let fixture: ComponentFixture<HomeComponent>;

  const productos: Producto[] = [
    {
      idProducto: '1',
      nombre: 'Dije de plata',
      categoria: 'Dijes',
      descripcion: 'Dije de plata',
      precio: 500,
      peso: 2,
      material: 'Plata',
      imagen: '',
      stock: 2
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [{
        provide: ApiService,
        useValue: { productos: () => of(productos) }
      }]
    }).compileComponents();
    fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('uses the categories in the catalog instead of a fixed category list', () => {
    fixture.detectChanges();

    const categoryButtons = Array.from(
      fixture.nativeElement.querySelectorAll('.cats button') as NodeListOf<HTMLButtonElement>
    );
    expect(categoryButtons.map(button => button.textContent?.trim())).toContain('Dijes');

    const category = categoryButtons.find(button => button.textContent?.trim() === 'Dijes');
    category?.click();
    fixture.detectChanges();

    expect(fixture.debugElement.queryAll(By.css('.grid article')).length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Dije de plata');
  });

  it('does not show favorite controls in the admin catalog', () => {
    expect(fixture.nativeElement.querySelector('.fav')).toBeNull();
  });
});
