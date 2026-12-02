import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, vi } from 'vitest';
import { provideAppTestingDependencies } from '../../testing/providers';
import { AUTH_ROLE_STORAGE_KEY } from '../core/auth.guard';
import { ApiService } from '../core/api.service';
import { Login } from './login';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;

  afterEach(() => {
    localStorage.removeItem(AUTH_ROLE_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_ROLE_STORAGE_KEY);
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: provideAppTestingDependencies()
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('uses the role returned by the backend and navigates to the customer home', () => {
    vi.spyOn(TestBed.inject(ApiService), 'login').mockReturnValue(of({
      id_usuario: 1,
      id_cliente: 1,
      id_rol: 17,
      tipo_rol: 'Cliente',
      mensaje: 'Inicio de sesión exitoso.'
    }));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true);
    const form = fixture.nativeElement.querySelector('.login-form') as HTMLFormElement;
    const correo = form.elements.namedItem('username') as HTMLInputElement;
    const contrasena = form.elements.namedItem('password') as HTMLInputElement;

    correo.value = 'cliente@example.test';
    contrasena.value = 'password';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    expect(localStorage.getItem(AUTH_ROLE_STORAGE_KEY)).toBe('Cliente');
    expect(sessionStorage.getItem(AUTH_ROLE_STORAGE_KEY)).toBe('Cliente');
    expect(navigate).toHaveBeenCalledWith('/inicio-cliente');
  });
});
