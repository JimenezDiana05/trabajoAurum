import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NgForm } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ApiService, ClienteApi } from '../core/api.service';
import { AdminProfileComponent } from './admin-profile.component';

describe('AdminProfileComponent', () => {
  let fixture: ComponentFixture<AdminProfileComponent>;
  let savedProfile: Omit<ClienteApi, 'id_cliente'> | undefined;

  const profile: ClienteApi = {
    id_cliente: 7,
    nombre: 'Mariana',
    apellido_paterno: 'López',
    apellido_materno: 'García',
    telefono: '5551234567',
    correo: 'mariana@aurum.test'
  };

  beforeEach(async () => {
    savedProfile = undefined;
    await TestBed.configureTestingModule({
      imports: [AdminProfileComponent],
      providers: [
        provideRouter([]),
        {
          provide: ApiService,
          useValue: {
            perfilAdministrador: () => of(profile),
            actualizarPerfilAdministrador: (data: Omit<ClienteApi, 'id_cliente'>) => {
              savedProfile = data;
              return of({ id_cliente: profile.id_cliente, ...data });
            }
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminProfileComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('loads profile data into the form and saves edits made in the fields', () => {
    const component = fixture.componentInstance;
    expect(component.perfilCargado()).toBe(true);

    const nameInput = fixture.nativeElement.querySelector('[name="nombre"]') as HTMLInputElement;
    const emailInput = fixture.nativeElement.querySelector('[name="correo"]') as HTMLInputElement;
    expect(nameInput.value).toBe(profile.nombre);
    expect(emailInput.value).toBe(profile.correo);
    expect(emailInput.readOnly).toBe(true);

    nameInput.value = 'Mariana Elena';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    component.perfil.correo = 'cambio@aurum.test';
    component.guardar(form);

    expect(savedProfile?.nombre).toBe('Mariana Elena');
    expect(savedProfile?.correo).toBe(profile.correo);
    expect(component.mensaje()).toBe('Tu perfil se guardó correctamente.');
  });

  it('provides a link back to the admin home', () => {
    const back = fixture.nativeElement.querySelector('.profile-back') as HTMLAnchorElement;
    expect(back.getAttribute('href')).toBe('/inicio');
  });

  it('does not save names with digits or phone numbers longer than 10 digits', () => {
    const component = fixture.componentInstance;
    const nameInput = fixture.nativeElement.querySelector('[name="nombre"]') as HTMLInputElement;
    const phoneInput = fixture.nativeElement.querySelector('[name="telefono"]') as HTMLInputElement;
    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);

    nameInput.value = 'Mariana2';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    component.guardar(form);
    expect(savedProfile).toBeUndefined();

    nameInput.value = 'Mariana';
    nameInput.dispatchEvent(new Event('input'));
    phoneInput.value = '12345678901';
    phoneInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    component.guardar(form);
    expect(savedProfile).toBeUndefined();
  });

  it('rejects null required names without throwing', () => {
    const component = fixture.componentInstance;
    Object.assign(component.perfil, { nombre: null, apellido_paterno: null });
    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);

    expect(() => component.guardar(form)).not.toThrow();
    expect(savedProfile).toBeUndefined();
    expect(component.error()).toBe(true);
  });

  it('shows load errors and can retry loading the profile', () => {
    const component = fixture.componentInstance;
    const loadProfile = vi.spyOn(TestBed.inject(ApiService), 'perfilAdministrador');
    loadProfile.mockReturnValue(throwError(() => new Error('offline')));

    component.cargarPerfil();
    expect(component.perfilCargado()).toBe(false);
    expect(component.cargando()).toBe(false);
    expect(component.mensaje()).toBe('No se pudo cargar tu perfil.');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No se pudo cargar tu perfil.');
    expect(fixture.nativeElement.querySelector('.profile-retry')).not.toBeNull();

    loadProfile.mockReturnValue(of(profile));
    component.cargarPerfil();
    expect(component.perfilCargado()).toBe(true);
    expect(component.perfil.nombre).toBe(profile.nombre);
  });

  it('stops waiting and offers a retry if the profile request times out', async () => {
    vi.useFakeTimers();
    try {
      const component = fixture.componentInstance;
      vi.spyOn(TestBed.inject(ApiService), 'perfilAdministrador').mockReturnValue(NEVER);

      component.cargarPerfil();
      expect(component.cargando()).toBe(true);

      await vi.advanceTimersByTimeAsync(15001);
      fixture.detectChanges();

      expect(component.cargando()).toBe(false);
      expect(component.error()).toBe(true);
      expect(component.mensaje()).toContain('El servidor tardó demasiado');
      expect(fixture.nativeElement.querySelector('.profile-retry')).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows the server error when saving fails', () => {
    const component = fixture.componentInstance;
    vi.spyOn(TestBed.inject(ApiService), 'actualizarPerfilAdministrador')
      .mockReturnValue(throwError(() => new Error('offline')));
    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);

    component.guardar(form);

    expect(component.guardando()).toBe(false);
    expect(component.mensaje()).toBe('No se pudo guardar tu perfil.');
  });
});
