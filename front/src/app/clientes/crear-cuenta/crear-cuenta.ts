import { Component, AfterViewInit, ViewEncapsulation } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiService, mensajeErrorApi } from '../../core/api.service';
import { inject } from '@angular/core';

@Component({
  selector: 'app-crear-cuenta',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './crear-cuenta.html',
  styleUrl: './crear-cuenta.css',
  encapsulation: ViewEncapsulation.None
})
export class CrearCuenta implements AfterViewInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  ngAfterViewInit(): void {
    if (typeof document === 'undefined') return;
    const form = document.querySelector<HTMLFormElement>('.register-form');
    const password = document.querySelector<HTMLInputElement>('.register-password');
    const confirmation = document.querySelector<HTMLInputElement>('.register-confirm');
    const submit = document.querySelector<HTMLButtonElement>('.register-submit');
    const message = document.querySelector<HTMLElement>('.password-message');

    const rules: Record<string, (value: string) => boolean> = {
      length: value => value.length >= 8,
      uppercase: value => /[A-ZÁÉÍÓÚÑ]/.test(value),
      special: value => /[^A-Za-z0-9ÁÉÍÓÚÑáéíóúñ]/.test(value)
    };

    if (!form || !password || !confirmation || !submit || !message) return;

    const updatePasswordState = () => {
      const value = password.value;
      const passwordIsValid = Object.entries(rules).every(([name, check]) => {
        const isValid = check(value);
        document.querySelector(`[data-rule="${name}"]`)?.classList.toggle('is-valid', isValid);
        return isValid;
      });

      const passwordsMatch = value.length > 0 && value === confirmation.value;
      message.textContent =
        confirmation.value && !passwordsMatch
          ? 'Las contraseñas no coinciden.'
          : confirmation.value && passwordsMatch
            ? 'Las contraseñas coinciden.'
            : '';

      submit.disabled = !(passwordIsValid && passwordsMatch);
    };

    password.addEventListener('input', updatePasswordState);
    confirmation.addEventListener('input', updatePasswordState);

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      updatePasswordState();
      if (submit.disabled) {
        confirmation.focus();
        return;
      }
      const data = new FormData(form);
      submit.disabled = true;
      message.textContent = 'Creando tu cuenta…';
      this.api.registro({
        nombre: String(data.get('firstName') || '').trim(),
        apellido_paterno: String(data.get('lastName') || '').trim(),
        apellido_materno: '',
        telefono: String(data.get('phone') || '').trim(),
        correo: String(data.get('email') || '').trim(),
        contrasena: String(data.get('password') || '')
      }).subscribe({
        next: () => void this.router.navigateByUrl('/login'),
        error: error => {
          message.textContent = mensajeErrorApi(error, 'No se pudo crear la cuenta. Intenta nuevamente.');
          submit.disabled = false;
        }
      });
    });
  }
}