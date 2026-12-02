import { Component, AfterViewInit, ViewEncapsulation, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AUTH_ROLE_STORAGE_KEY, authRoleFromResponse } from '../core/auth.guard';
import { ApiService, mensajeErrorApi } from '../core/api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
  encapsulation: ViewEncapsulation.None
})
export class Login implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);

  ngAfterViewInit(): void {
    if (typeof document === 'undefined') return;

    const form = document.querySelector<HTMLFormElement>('.login-form');
    const message = document.querySelector<HTMLElement>('.auth-message');
    if (!form || !message) return;

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
      const correo = String(data.get('username') || '').trim();
      const contrasena = String(data.get('password') || '');
      if (submit) submit.disabled = true;
      message.textContent = 'Verificando tus datos…';

      this.api.login({ correo, contrasena }).subscribe({
        next: response => {
          const role = authRoleFromResponse(response);
          if (!role) {
            message.textContent = 'El rol de esta cuenta no está reconocido.';
            if (submit) submit.disabled = false;
            return;
          }

          try {
            localStorage.setItem(AUTH_ROLE_STORAGE_KEY, role);
            sessionStorage.setItem(AUTH_ROLE_STORAGE_KEY, role);
          } catch (error) {
            console.error('No se pudo guardar el rol de la sesión.', error);
            message.textContent = 'No se pudo guardar la sesión en este navegador.';
            if (submit) submit.disabled = false;
            return;
          }

          void this.router.navigateByUrl(role === 'Administrador' ? '/inicio' : '/inicio-cliente');
        },
        error: error => {
          message.textContent = mensajeErrorApi(error, 'No se pudo iniciar sesión. Intenta nuevamente.');
          if (submit) submit.disabled = false;
        }
      });
    });
  }
}