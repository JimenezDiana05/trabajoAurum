import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ApiService } from './core/api.service';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        {
          provide: ApiService,
          useValue: {
            perfil: () => of({ nombre: 'Diana', apellido_paterno: 'Jiménez', apellido_materno: '' }),
            perfilAdministrador: () => of({ nombre: 'Diana', apellido_paterno: 'Jiménez', apellido_materno: '' })
          }
        }
      ]
    }).compileComponents();
  });

  it('creates the application shell', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.componentInstance).toBeTruthy();
  });
});
