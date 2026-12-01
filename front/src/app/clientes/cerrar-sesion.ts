import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AUTH_ROLE_STORAGE_KEY } from '../core/auth.guard';
import { ApiService, mensajeErrorApi } from '../core/api.service';

@Component({
  selector: 'app-cerrar-sesion',
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="logout-state">
      <p role="status">{{ mensaje() }}</p>
      @if (error()) { <a routerLink="/login">Volver al inicio de sesión</a> }
    </main>
  `,
  styles: [`.logout-state{min-height:80vh;display:grid;place-content:center;gap:12px;text-align:center}`]
})
export class CerrarSesion implements OnInit {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  mensaje = signal('Cerrando sesión…');
  error = signal(false);

  ngOnInit(): void {
    try {
      localStorage.removeItem(AUTH_ROLE_STORAGE_KEY);
      sessionStorage.removeItem(AUTH_ROLE_STORAGE_KEY);
    } catch (error) {
      console.error('No se pudo limpiar el rol de la sesión.', error);
    }

    this.api.cerrarSesion().subscribe({
      next: () => void this.router.navigateByUrl('/login'),
      error: response => {
        const status = typeof response === 'object' && response !== null && 'status' in response
          ? Number((response as { status: unknown }).status)
          : 0;
        if (status === 401) {
          void this.router.navigateByUrl('/login');
          return;
        }
        this.mensaje.set(mensajeErrorApi(response, 'No se pudo cerrar la sesión.'));
        this.error.set(true);
      }
    });
  }
}
