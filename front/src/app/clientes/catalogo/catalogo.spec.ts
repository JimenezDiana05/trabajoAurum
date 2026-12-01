import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { Catalogo } from './catalogo';

describe('Catalogo', () => {
  let component: Catalogo;
  let fixture: ComponentFixture<Catalogo>;
  let catalogRequests: number;

  beforeEach(async () => {
    catalogRequests = 0;
    await TestBed.configureTestingModule({
      imports: [Catalogo],
      providers: [
        provideRouter([]),
        {
          provide: ApiService,
          useValue: {
            catalogoCliente: () => {
              catalogRequests += 1;
              return of([]);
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

  it('finishes loading and reports when the catalog has no products', () => {
    expect(catalogRequests).toBe(1);
    expect(fixture.nativeElement.querySelector('.catalog-status').textContent.trim())
      .toBe('No hay productos disponibles.');
  });
});
