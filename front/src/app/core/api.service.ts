import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin, map } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Producto {
  idProducto: string;
  nombre: string;
  categoria: string;
  descripcion: string;
  precio: number;
  peso: number;
  material: string;
  imagen?: string;
  stock: number;
}

export interface CategoriaApi {
  id_categoria: number;
  nombre: string;
  descripcion: string;
}

export interface NuevoProducto {
  id_categoria: number;
  nombre: string;
  descripcion: string;
  precio: number;
  peso: number;
  material: string;
  kilates: number | null;
  stock: number;
  imagen: string;
}

export interface DetalleVenta {
  idDetalle: string;
  idPedido: string;
  idProducto: string;
  cliente: string;
  fecha: string;
  precioTotal: number;
  tipoPago: string;
}

export type EstadoEnvio =
  | 'PEDIDO_CONFIRMADO'
  | 'PROCESANDO'
  | 'EN_TRANSITO'
  | 'EN_REPARTO'
  | 'ENTREGADO';

export interface Envio {
  idEnvio: string;
  idPedido: string;
  paqueteria: string;
  producto: string;
  ciudad: string;
  guia: string;
  estado: EstadoEnvio;
  fechaEnvio: string;
  idDireccion: string;
}

export interface ProductoCliente {
  id: string;
  nombre: string;
  categoria: string;
  descripcion: string;
  precio: number;
  peso: number;
  material: string;
  imagen: string;
  stock: number;
}

export interface ClienteApi {
  id_cliente: number;
  nombre: string;
  apellido_paterno: string;
  apellido_materno: string;
  telefono: string;
  correo: string;
}

export interface PedidoCliente {
  id_pedido: number;
  fecha_pedido: string;
  total: number;
  productos: Array<{
    id_producto: number;
    nombre: string;
    imagen: string;
    precio: number;
  }>;
}

export interface DatosRegistro {
  nombre: string;
  apellido_paterno: string;
  apellido_materno: string;
  telefono: string;
  correo: string;
  contrasena: string;
}

export interface CheckoutRequest {
  direccion: {
    calle: string;
    numero: string;
    colonia: string;
    cp: string;
    ciudad: string;
    estado: string;
    referencias: string;
  };
  items: Array<{
    id_producto: number;
    cantidad: number;
  }>;
}

export interface LoginResponse {
  id_usuario: number;
  id_cliente: number;
  id_rol: number;
  tipo_rol: string;
  mensaje: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  private readonly url = environment.apiUrl.replace(/\/+$/, '');

  private readonly imageByCategory: Record<string, string> = {
    anillos: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=85',
    pulseras: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=800&q=85',
    collares: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=85',
    dijes: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=85',
    pendientes: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=85'
  };

  categorias = () =>
    this.http.get<CategoriaApi[]>(`${this.url}/categorias`);

  productos = () =>
    forkJoin({
      productos: this.http.get<Array<{
        id_producto: number;
        id_categoria: number;
        nombre: string;
        descripcion: string;
        precio: number;
        peso: number;
        material: string;
        imagen: string;
        stock: number;
      }>>(`${this.url}/productos`),
      categorias: this.categorias()
    }).pipe(
      map(({ productos, categorias }) =>
        productos.map(producto => {
          const categoria = categorias.find(
            item => item.id_categoria === producto.id_categoria
          )?.nombre ?? 'Joyería';
          const imagen = /^https?:\/\//i.test(producto.imagen ?? '')
            ? producto.imagen
            : this.imageByCategory[categoria.toLocaleLowerCase('es')] ??
              'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=800&q=85';

          return {
            idProducto: String(producto.id_producto),
            nombre: producto.nombre,
            categoria,
            descripcion: producto.descripcion,
            precio: producto.precio,
            peso: producto.peso,
            material: producto.material,
            imagen,
            stock: producto.stock
          };
        })
      )
    );

  crearProducto = (producto: NuevoProducto) =>
    this.http.post<{ mensaje: string }>(`${this.url}/productos`, producto);

  ventas = () =>
    this.http.get<DetalleVenta[]>(`${this.url}/ventas`);

  envios = () =>
    this.http.get<Envio[]>(`${this.url}/envios`);

  catalogoCliente = () =>
    this.productos().pipe(
      map(productos =>
        productos.map(producto => ({
          id: producto.idProducto,
          nombre: producto.nombre,
          categoria: producto.categoria,
          descripcion: producto.descripcion,
          precio: producto.precio,
          peso: producto.peso,
          material: producto.material,
          imagen: producto.imagen ?? '',
          stock: producto.stock
        }))
      )
    );

  login = (credentials: {
    correo: string;
    contrasena: string;
  }) =>
    this.http.post<LoginResponse>(
      `${this.url}/login`,
      credentials,
      { withCredentials: true }
    );

  registro = (data: DatosRegistro) =>
    this.http.post<{
      id_cliente: number;
      mensaje: string;
    }>(
      `${this.url}/registro`,
      data,
      { withCredentials: true }
    );

  perfil = () =>
    this.http.get<ClienteApi>(
      `${this.url}/perfil`,
      { withCredentials: true }
    );

  actualizarPerfil = (data: Omit<ClienteApi, 'id_cliente'>) =>
    this.http.put<ClienteApi>(
      `${this.url}/perfil`,
      data,
      { withCredentials: true }
    );

  perfilAdministrador = () =>
    this.http.get<ClienteApi>(
      `${this.url}/admin/perfil`,
      { withCredentials: true }
    );

  actualizarPerfilAdministrador = (
    data: Omit<ClienteApi, 'id_cliente'>
  ) =>
    this.http.put<ClienteApi>(
      `${this.url}/admin/perfil`,
      data,
      { withCredentials: true }
    );

  misPedidos = () =>
    this.http.get<PedidoCliente[]>(
      `${this.url}/mis-pedidos`,
      { withCredentials: true }
    );

  crearPedido = (data: CheckoutRequest) =>
    this.http.post<{
      id_pedido: number;
      total: number;
      mensaje: string;
    }>(
      `${this.url}/checkout`,
      data,
      { withCredentials: true }
    );

  cerrarSesion = () =>
    this.http.post<{
      mensaje: string;
    }>(
      `${this.url}/logout`,
      {},
      { withCredentials: true }
    );
}

export function mensajeErrorApi(
  error: unknown,
  fallback: string
): string {
  if (
    typeof error === 'object' &&
    error !== null &&
    'error' in error
  ) {
    const response = (error as { error?: unknown }).error;

    if (
      typeof response === 'object' &&
      response !== null &&
      'mensaje' in response
    ) {
      const message = (response as { mensaje?: unknown }).mensaje;

      if (typeof message === 'string' && message.trim()) {
        return message;
      }
    }
  }

  return fallback;
}
