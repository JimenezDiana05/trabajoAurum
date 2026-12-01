import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ApiService, ClienteApi } from './core/api.service';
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

  it('opens and closes the admin navigation drawer', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const component = fixture.componentInstance;

    expect(component.menuOpen()).toBe(false);
    component.toggleMenu();
    expect(component.menuOpen()).toBe(true);
    component.closeMenu();
    expect(component.menuOpen()).toBe(false);
  });

  it('updates the admin header from the loaded profile event', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const profile: ClienteApi = {
      id_cliente: 7,
      nombre: 'Mariana',
      apellido_paterno: 'López',
      apellido_materno: 'García',
      telefono: '5551234567',
      correo: 'mariana@aurum.test'
    };

    fixture.componentInstance.onProfileUpdated(
      new CustomEvent<ClienteApi>('aurum-profile-updated', { detail: profile })
    );

    expect(fixture.componentInstance.adminDisplayName()).toBe('Mariana López García');
  });
});
