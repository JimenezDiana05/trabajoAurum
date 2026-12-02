import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TimeoutError, timeout } from 'rxjs';
import { ApiService, ClienteApi, mensajeErrorApi } from '../core/api.service';

type DatosPerfil = Omit<ClienteApi, 'id_cliente'>;

@Component({
  selector: 'app-admin-profile',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <main class="account-main admin-profile-main">
      <div class="admin-profile-content">
        <a class="profile-back" routerLink="/inicio"><span aria-hidden="true">‹</span> Regresar</a>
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
              <input name="nombre" #nombre="ngModel" autocomplete="given-name" pattern="[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+( [A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*" maxlength="60" title="Usa solo letras y espacios." [(ngModel)]="perfil.nombre" required [disabled]="!perfilCargado() || guardando()">
                @if (nombre.touched && nombre.invalid) {
                  <small class="profile-field-error" role="alert">
                    @if (nombre.hasError('required')) { El nombre es obligatorio. }
                    @else if (nombre.hasError('pattern')) { Usa solo letras y espacios. }
                    @else { El nombre no puede superar 60 caracteres. }
                  </small>
                }
            </label>
            <label class="auth-field">
              <span>Apellido paterno</span>
                <input name="apellidoPaterno" #apellidoPaterno="ngModel" autocomplete="family-name" pattern="[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+( [A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*" maxlength="60" title="Usa solo letras y espacios." [(ngModel)]="perfil.apellido_paterno" required [disabled]="!perfilCargado() || guardando()">
                @if (apellidoPaterno.touched && apellidoPaterno.invalid) {
                  <small class="profile-field-error" role="alert">
                    @if (apellidoPaterno.hasError('required')) { El apellido paterno es obligatorio. }
                    @else if (apellidoPaterno.hasError('pattern')) { Usa solo letras y espacios. }
                    @else { El apellido no puede superar 60 caracteres. }
                  </small>
                }
            </label>
            <label class="auth-field">
              <span>Apellido materno</span>
                <input name="apellidoMaterno" #apellidoMaterno="ngModel" autocomplete="additional-name" pattern="[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+( [A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+)*" maxlength="60" title="Usa solo letras y espacios." [(ngModel)]="perfil.apellido_materno" [disabled]="!perfilCargado() || guardando()">
                @if (apellidoMaterno.touched && apellidoMaterno.invalid) {
                  <small class="profile-field-error" role="alert">Usa solo letras y espacios.</small>
                }
            </label>
            <label class="auth-field">
              <span>Número de teléfono</span>
                <input name="telefono" #telefono="ngModel" type="tel" autocomplete="tel" inputmode="numeric" pattern="[0-9]{1,10}" maxlength="10" title="Ingresa solo números, hasta 10 dígitos." [(ngModel)]="perfil.telefono" [disabled]="!perfilCargado() || guardando()">
                @if (telefono.touched && telefono.invalid) {
                  <small class="profile-field-error" role="alert">Ingresa hasta 10 números, sin letras.</small>
                }
            </label>
            <label class="auth-field wide">
                <span>Correo electrónico (no editable)</span>
                <input name="correo" type="email" autocomplete="email" [(ngModel)]="perfil.correo" required readonly [disabled]="!perfilCargado() || guardando()">
            </label>
            <button class="auth-button profile-save" type="submit" [disabled]="!perfilCargado() || guardando()">
              {{ guardando() ? 'Guardando…' : 'Guardar cambios' }}
            </button>
            <p class="auth-message profile-message" [class.is-error]="error()"
              [attr.role]="error() ? 'alert' : 'status'" aria-live="polite">{{ mensaje() }}</p>
            @if (!perfilCargado() && !cargando() && mensaje()) {
              <button class="auth-button profile-retry" type="button" (click)="cargarPerfil()">Reintentar carga del perfil</button>
            }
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
  readonly perfilCargado = signal(false);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal(false);
  readonly mensaje = signal('Cargando tu perfil…');
  private correoOriginal = '';

  ngOnInit(): void {
    this.cargarPerfil();
  }

  cargarPerfil(): void {
    this.cargando.set(true);
    this.perfilCargado.set(false);
    this.error.set(false);
    this.mensaje.set('Cargando tu perfil…');
    this.api.perfilAdministrador().pipe(timeout({ first: 15000 })).subscribe({
      next: profile => {
        this.perfil = this.datosPerfil(profile);
        this.correoOriginal = profile.correo;
        this.perfilCargado.set(true);
        this.cargando.set(false);
        this.error.set(false);
        this.mensaje.set('');
        this.notificarPerfilActualizado(profile);
      },
      error: error => {
        this.mensaje.set(error instanceof TimeoutError
          ? 'El servidor tardó demasiado en responder. Intenta cargar el perfil nuevamente.'
          : mensajeErrorApi(error, 'No se pudo cargar tu perfil.'));
        this.cargando.set(false);
        this.error.set(true);
      }
    });
  }

  guardar(form: NgForm): void {
    if (!this.perfilCargado() || this.guardando()) return;
    const nombre = this.textoPerfil(this.perfil.nombre);
    const apellidoPaterno = this.textoPerfil(this.perfil.apellido_paterno);
    if (!nombre || !apellidoPaterno || !form.valid) {
      form.control.markAllAsTouched();
      this.mensaje.set('Corrige los campos marcados antes de guardar.');
      this.error.set(true);
      return;
    }

    this.guardando.set(true);
    this.error.set(false);
    this.mensaje.set('');
    const cambios: DatosPerfil = {
      ...this.perfil,
      nombre,
      apellido_paterno: apellidoPaterno,
      apellido_materno: this.textoPerfil(this.perfil.apellido_materno),
      telefono: this.textoPerfil(this.perfil.telefono),
      correo: this.correoOriginal
    };
    this.api.actualizarPerfilAdministrador(cambios).pipe(timeout({ first: 15000 })).subscribe({
      next: profile => {
        this.perfil = this.datosPerfil(profile);
        this.correoOriginal = profile.correo;
        this.mensaje.set('Tu perfil se guardó correctamente.');
        this.guardando.set(false);
        this.error.set(false);
        this.notificarPerfilActualizado(profile);
      },
      error: error => {
        this.mensaje.set(error instanceof TimeoutError
          ? 'El servidor tardó demasiado en guardar los cambios. Intenta nuevamente.'
          : mensajeErrorApi(error, 'No se pudo guardar tu perfil.'));
        this.guardando.set(false);
        this.error.set(true);
      }
    });
  }

  private datosPerfil(profile: ClienteApi): DatosPerfil {
    return {
      nombre: profile.nombre ?? '',
      apellido_paterno: profile.apellido_paterno ?? '',
      apellido_materno: profile.apellido_materno ?? '',
      telefono: profile.telefono ?? '',
      correo: profile.correo
    };
  }

  private textoPerfil(value: string | null | undefined): string {
    return typeof value === 'string' ? value.trim() : '';
  }

  private notificarPerfilActualizado(profile: ClienteApi): void {
    window.dispatchEvent(new CustomEvent<ClienteApi>('aurum-profile-updated', {
      detail: profile
    }));
  }
}
