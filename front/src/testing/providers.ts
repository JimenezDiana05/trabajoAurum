import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { ApiService } from '../app/core/api.service';

const profile = {
  id_cliente: 1,
  nombre: 'Diana',
  apellido_paterno: 'Jiménez',
  apellido_materno: '',
  telefono: '',
  correo: 'diana@example.test'
};

export function provideAppTestingDependencies() {
  return [
    provideRouter([]),
    {
      provide: ApiService,
      useValue: {
        catalogoCliente: () => of([]),
        misPedidos: () => of([]),
        perfil: () => of(profile),
        actualizarPerfil: () => of(profile),
        login: () => of({
          id_usuario: 1,
          id_cliente: 1,
          id_rol: 2,
          tipo_rol: 'Cliente',
          mensaje: 'Sesión iniciada.'
        }),
        registro: () => of({ id_cliente: 1, mensaje: 'Cuenta creada.' }),
        crearPedido: () => of({ id_pedido: 1, total: 0, mensaje: 'Pedido creado.' }),
        cerrarSesion: () => of({ mensaje: 'Sesión cerrada.' })
      }
    }
  ];
}
