import { Component, OnInit, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ApiService, ClienteApi, mensajeErrorApi } from '../core/api.service';

type DatosPerfil = Omit<ClienteApi, 'id_cliente'>;

@Component({
  selector: 'app-admin-profile',
  standalone: true,
  imports: [FormsModule],
  template: `
    <main class="account-main admin-profile-main">
      <div class="admin-profile-content">
        <section class="account-intro">
          <p class="eyebrow">Cuenta de trabajo</p>
          <h1>Mi perfil</h1>
          <p>Administra tu información de contacto de AURUM.</p>
        </section>

        <section class="profile-card" aria-label="Información del perfil de administración">
          <div class="profile-photo-panel">
            <img class="profile-photo" src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&amp;fit=crop&amp;w=700&amp;q=85" alt="Retrato del perfil de administración">
            <p class="profile-since">Equipo AURUM · Administración</p>
          </div>
          <form class="profile-fields" (ngSubmit)="guardar(profileForm)" #profileForm="ngForm">
            <label class="auth-field">
              <span>Nombre</span>
              <input name="nombre" autocomplete="given-name" pattern="[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+( [A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*" title="Usa solo letras y espacios." [(ngModel)]="perfil.nombre" required [disabled]="!perfilCargado || guardando">
            </label>
            <label class="auth-field">
              <span>Apellido paterno</span>
              <input name="apellidoPaterno" autocomplete="family-name" pattern="[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+( [A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*" title="Usa solo letras y espacios." [(ngModel)]="perfil.apellido_paterno" required [disabled]="!perfilCargado || guardando">
            </label>
            <label class="auth-field">
              <span>Apellido materno</span>
              <input name="apellidoMaterno" autocomplete="additional-name" pattern="[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+( [A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*" title="Usa solo letras y espacios." [(ngModel)]="perfil.apellido_materno" [disabled]="!perfilCargado || guardando">
            </label>
            <label class="auth-field">
              <span>Número de teléfono</span>
              <input name="telefono" type="tel" autocomplete="tel" inputmode="numeric" pattern="[0-9]{1,10}" maxlength="10" title="Ingresa solo números, hasta 10 dígitos." [(ngModel)]="perfil.telefono" [disabled]="!perfilCargado || guardando">
            </label>
            <label class="auth-field wide">
              <span>Correo electrónico</span>
              <input name="correo" type="email" autocomplete="email" [(ngModel)]="perfil.correo" required [disabled]="!perfilCargado || guardando">
            </label>
            <button class="auth-button profile-save" type="submit" [disabled]="!perfilCargado || guardando">
              {{ guardando ? 'Guardando…' : 'Guardar cambios' }}
            </button>
            <p class="auth-message profile-message" role="status" aria-live="polite">{{ mensaje }}</p>
          </form>
        </section>
      </div>
    </main>
  `,
  styleUrl: './admin-profile.component.css'
})
export class AdminProfileComponent implements OnInit {
  private readonly api = inject(ApiService);

  perfil: DatosPerfil = {
    nombre: '',
    apellido_paterno: '',
    apellido_materno: '',
    telefono: '',
    correo: ''
  };
  perfilCargado = false;
  guardando = false;
  mensaje = 'Cargando tu perfil…';

  ngOnInit(): void {
    this.api.perfilAdministrador().subscribe({
      next: profile => {
        this.perfil = this.datosPerfil(profile);
        this.perfilCargado = true;
        this.mensaje = '';
      },
      error: error => {
        this.mensaje = mensajeErrorApi(error, 'No se pudo cargar tu perfil.');
      }
    });
  }

  guardar(form: NgForm): void {
    if (!form.valid || !this.perfilCargado || this.guardando) return;

    this.guardando = true;
    this.mensaje = '';
    this.api.actualizarPerfilAdministrador(this.perfil).subscribe({
      next: profile => {
        this.perfil = this.datosPerfil(profile);
        this.mensaje = 'Tu perfil se guardó correctamente.';
        this.guardando = false;
        window.dispatchEvent(new Event('aurum-profile-updated'));
      },
      error: error => {
        this.mensaje = mensajeErrorApi(error, 'No se pudo guardar tu perfil.');
        this.guardando = false;
      }
    });
  }

  private datosPerfil(profile: ClienteApi): DatosPerfil {
    return {
      nombre: profile.nombre,
      apellido_paterno: profile.apellido_paterno,
      apellido_materno: profile.apellido_materno ?? '',
      telefono: profile.telefono ?? '',
      correo: profile.correo
    };
  }
}
