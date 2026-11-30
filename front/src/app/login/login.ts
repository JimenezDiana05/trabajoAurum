
import { Component, AfterViewInit, ViewEncapsulation, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css',
  encapsulation: ViewEncapsulation.None
})
export class Login implements AfterViewInit {

  private router = inject(Router);
  private api = inject(ApiService);

  ngAfterViewInit(): void {
    if (typeof document === 'undefined') return;

    const form = document.querySelector<HTMLFormElement>('.login-form');
    const message = document.querySelector<HTMLElement>('.auth-message');

    if (!form || !message) return;

    form.addEventListener('submit', event => {
      event.preventDefault();

      if (!form.reportValidity()) return;

      const correo = (form.elements.namedItem('username') as HTMLInputElement).value.trim();
      const contrasena = (form.elements.namedItem('password') as HTMLInputElement).value;

      const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');

      message.textContent = 'Verificando tus datos...';

      if (button) button.disabled = true;

      this.api.post('login', {
        correo: correo,
        contrasena: contrasena
      }).subscribe({
        next: () => {
          message.textContent = '¡Inicio de sesión exitoso!';
          this.router.navigate(['/']);
        },
        error: (error) => {
          console.error('Error al iniciar sesión:', error);

          if (error.status === 401) {
            message.textContent = 'Correo o contraseña incorrectos.';
          } else if (error.status === 403) {
            message.textContent = 'Tu cuenta está inactiva.';
          } else if (error.status === 0) {
            message.textContent = 'No se pudo conectar con el servidor. Revisa la conexión.';
          } else {
            message.textContent = error.error?.mensaje || 'Ocurrió un error al iniciar sesión.';
          }

          if (button) button.disabled = false;
        }
      });
    });
  }
}
