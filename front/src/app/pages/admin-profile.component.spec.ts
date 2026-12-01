import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NgForm } from '@angular/forms';
import { of } from 'rxjs';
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
      providers: [{
        provide: ApiService,
        useValue: {
          perfilAdministrador: () => of(profile),
          actualizarPerfilAdministrador: (data: Omit<ClienteApi, 'id_cliente'>) => {
            savedProfile = data;
            return of({ id_cliente: profile.id_cliente, ...data });
          }
        }
      }]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminProfileComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('loads profile data into the form and saves edits made in the fields', () => {
    const component = fixture.componentInstance;
    expect(component.perfilCargado).toBe(true);

    const nameInput = fixture.nativeElement.querySelector('[name="nombre"]') as HTMLInputElement;
    const emailInput = fixture.nativeElement.querySelector('[name="correo"]') as HTMLInputElement;
    expect(nameInput.value).toBe(profile.nombre);
    expect(emailInput.value).toBe(profile.correo);

    nameInput.value = 'Mariana Elena';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    component.guardar(form);

    expect(savedProfile?.nombre).toBe('Mariana Elena');
    expect(savedProfile?.correo).toBe(profile.correo);
    expect(component.mensaje).toBe('Tu perfil se guardó correctamente.');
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
});
