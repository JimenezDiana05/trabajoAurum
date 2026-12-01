import { Routes } from '@angular/router';
import { adminGuard, customerGuard } from './core/auth.guard';
export const routes: Routes = [
  { path: '', pathMatch: 'full', title: 'Iniciar sesión', loadComponent: () => import('./login/login').then(m => m.Login) },
  { path: 'inicio-cliente', title: 'Inicio', canActivate: [customerGuard], loadComponent: () => import('./clientes/inicio/inicio').then(m => m.Inicio) },
  { path: 'catalogo', title: 'Catálogo', canActivate: [customerGuard], loadComponent: () => import('./clientes/catalogo/catalogo').then(m => m.Catalogo) },
  { path: 'producto', title: 'Producto', canActivate: [customerGuard], loadComponent: () => import('./clientes/producto/producto').then(m => m.Producto) },
  { path: 'carrito', title: 'Carrito', canActivate: [customerGuard], loadComponent: () => import('./clientes/carrito/carrito').then(m => m.Carrito) },
  { path: 'pedidos', title: 'Mis pedidos', canActivate: [customerGuard], loadComponent: () => import('./clientes/pedidos/pedidos').then(m => m.Pedidos) },
  { path: 'detalle-pedido', title: 'Finalizar pedido', canActivate: [customerGuard], loadComponent: () => import('./clientes/detalle-pedido/detalle-pedido').then(m => m.DetallePedido) },
  { path: 'perfil', title: 'Mi perfil', canActivate: [customerGuard], loadComponent: () => import('./clientes/perfil/perfil').then(m => m.Perfil) },
  { path: 'ayuda', title: 'Ayuda', canActivate: [customerGuard], loadComponent: () => import('./clientes/ayuda/ayuda').then(m => m.Ayuda) },
  { path: 'login', title: 'Iniciar sesión', loadComponent: () => import('./login/login').then(m => m.Login) },
  { path: 'cerrar-sesion', title: 'Cerrar sesión', loadComponent: () => import('./clientes/cerrar-sesion').then(m => m.CerrarSesion) },
  { path: 'crear-cuenta', title: 'Crear cuenta', loadComponent: () => import('./clientes/crear-cuenta/crear-cuenta').then(m => m.CrearCuenta) },
  { path: 'recuperar-contrasena', title: 'Recuperar contraseña', loadComponent: () => import('./clientes/recuperar-contrasena/recuperar-contrasena').then(m => m.RecuperarContrasena) },
  { path: 'inicio', title: 'Inicio', canActivate: [adminGuard], loadComponent: () => import('./pages/home.component').then(m => m.HomeComponent) },
  { path: 'inventario', title: 'Inventario', canActivate: [adminGuard], loadComponent: () => import('./pages/inventory.component').then(m => m.InventoryComponent) },
  { path: 'ventas', title: 'Ventas', canActivate: [adminGuard], loadComponent: () => import('./pages/sales.component').then(m => m.SalesComponent) },
  { path: 'envios', title: 'Envíos', canActivate: [adminGuard], loadComponent: () => import('./pages/shipments.component').then(m => m.ShipmentsComponent) },
  { path: 'admin/perfil', title: 'Perfil de administración', canActivate: [adminGuard], loadComponent: () => import('./pages/admin-profile.component').then(m => m.AdminProfileComponent) },
  { path: 'admin/ayuda', title: 'Ayuda para el personal', canActivate: [adminGuard], loadComponent: () => import('./pages/admin-help.component').then(m => m.AdminHelpComponent) },
  { path: '**', redirectTo: '' },
];
