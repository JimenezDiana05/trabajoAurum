import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, forkJoin, map, Observable, of, shareReplay, throwError, timeout } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Producto {
  idProducto: string;
  nombre: string;
  categoria: string;
  descripcion: string;
  precio: number;
  peso: number;
  kilates?: number | null;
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

interface ProductoApi {
  id_producto: number;
  id_categoria: number;
  nombre: string;
  descripcion: string;
  precio: number;
  peso: number;
  kilates?: number | null;
  material: string;
  imagen: string | null;
  stock: number;
  activo?: boolean;
}

type FechaApi = string | number[] | null;

function normalizarFechaApi(fecha: FechaApi): string | null {
  if (typeof fecha === 'string') return fecha;
  if (!Array.isArray(fecha) || fecha.length < 3) return null;

  const [anio, mes, dia, hora = 0, minuto = 0, segundo = 0, nanosegundo = 0] = fecha;
  if (![anio, mes, dia, hora, minuto, segundo, nanosegundo].every(Number.isFinite)) {
    return null;
  }

  const fraccion = nanosegundo
    ? `.${String(nanosegundo).padStart(9, '0').replace(/0+$/, '')}`
    : '';
  return `${String(anio).padStart(4, '0')}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
    + `T${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}:${String(segundo).padStart(2, '0')}${fraccion}`;
}

function normalizarMontoApi(monto: number | string | null): number | null {
  if (monto === null || (typeof monto === 'string' && !monto.trim())) return null;
  const valor = Number(monto);
  return Number.isFinite(valor) ? valor : null;
}

export interface ProductoVenta {
  idProducto: string;
  nombreProducto: string;
  cantidad: number;
}

export interface DetalleVenta {
  idPedido: string;
  productos: ProductoVenta[];
  cantidad: number;
  cliente: string;
  fecha: string;
  precioTotal: number;
}

export interface ResultadoVentasAdmin {
  ventas: DetalleVenta[];
  advertencias: string[];
}

export type EstadoEnvio =
  | 'PEDIDO_CONFIRMADO'
  | 'PROCESANDO'
  | 'EN_TRANSITO'
  | 'EN_REPARTO'
  | 'ENTREGADO';

export type EstadoEnvioPersistido = Exclude<EstadoEnvio, 'PEDIDO_CONFIRMADO'>;

export interface Envio {
  idEnvio: string;
  idPedido: string;
  tieneEnvio: boolean;
  paqueteria: string;
  producto: string;
  ciudad: string;
  guia: string;
  estado: EstadoEnvio;
  fechaEnvio: string | null;
  fechaEntrega: string | null;
  idDireccion: string;
}

export interface ResultadoEnviosAdmin {
  envios: Envio[];
  advertencias: string[];
}

export interface EnvioFechasRequest {
  estado: EstadoEnvioPersistido;
  fecha_envio: string | null;
  fecha_entrega: string | null;
}

export interface DireccionApi {
  id_direccion: number;
  id_cliente: number;
  calle: string;
  numero: string;
  colonia: string;
  cp: string;
  ciudad: string;
  estado: string;
  referencias: string;
}

export interface ProductoCliente {
  id: string;
  nombre: string;
  categoria: string;
  descripcion: string;
  precio: number;
  peso: number;
  kilates?: number | null;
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
  estado: EstadoEnvio;
  pagoConfirmado?: boolean;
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

export interface PagoManualRequest {
  id_pedido: number;
  monto: number;
  tipo: string;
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
  private categoriasEnCache?: Observable<CategoriaApi[]>;

  private readonly imageByCategory: Record<string, string> = {
    anillos: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=85',
    pulseras: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=800&q=85',
    collares: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=85',
    dijes: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=85',
    pendientes: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=85'
  };

  private productosApi = () =>
    this.http.get<ProductoApi[]>(`${this.url}/productos`).pipe(
      timeout({ first: 15_000 })
    );

  private mapProducto(producto: ProductoApi, categorias: CategoriaApi[]): Producto {
    const categoria = categorias.find(
      item => item.id_categoria === producto.id_categoria
    )?.nombre ?? 'Joyería';
    const urlImagen = producto.imagen ?? '';
    const imagen = /^https?:\/\//i.test(urlImagen)
      ? urlImagen
      : this.imageByCategory[categoria.toLocaleLowerCase('es')] ??
        'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=800&q=85';

    return {
      idProducto: String(producto.id_producto),
      nombre: producto.nombre,
      categoria,
      descripcion: producto.descripcion,
      precio: producto.precio,
      peso: producto.peso,
      kilates: producto.kilates,
      material: producto.material,
      imagen,
      stock: producto.stock
    };
  }

  categorias = (): Observable<CategoriaApi[]> => {
    if (!this.categoriasEnCache) {
      this.categoriasEnCache = this.http.get<CategoriaApi[]>(`${this.url}/categorias`).pipe(
        timeout({ first: 15_000 }),
        shareReplay({ bufferSize: 1, refCount: false }),
        catchError(error => {
          this.categoriasEnCache = undefined;
          return throwError(() => error);
        })
      );
    }
    return this.categoriasEnCache;
  };

  productos = () =>
    forkJoin({
      productos: this.productosApi(),
      categorias: this.categorias()
    }).pipe(
      timeout({ first: 15_000 }),
      map(({ productos, categorias }) =>
        productos
          .filter(producto => producto.activo !== false)
          .map(producto => this.mapProducto(producto, categorias))
      )
    );

  productoCliente = (id: string) =>
    forkJoin({
      producto: this.http.get<ProductoApi>(
        `${this.url}/productos?id=${encodeURIComponent(id)}`
      ),
      categorias: this.categorias()
    }).pipe(
      timeout({ first: 15_000 }),
      map(({ producto, categorias }) => {
        const item = this.mapProducto(producto, categorias);
        return {
          id: item.idProducto,
          nombre: item.nombre,
          categoria: item.categoria,
          descripcion: item.descripcion,
          precio: item.precio,
          peso: item.peso,
          kilates: producto.kilates,
          material: item.material,
          imagen: item.imagen ?? '',
          stock: item.stock
        } satisfies ProductoCliente;
      })
    );

  crearProducto = (producto: NuevoProducto) =>
    this.http.post<{ mensaje: string }>(`${this.url}/productos`, producto);

  actualizarProducto = (id: string, cambios: Pick<NuevoProducto, 'precio' | 'stock'>) =>
    this.http.patch<{ mensaje: string }>(
      `${this.url}/productos?id=${encodeURIComponent(id)}`,
      cambios
    );

  eliminarProducto = (id: string) =>
    this.http.delete<{ mensaje: string }>(
      `${this.url}/productos?id=${encodeURIComponent(id)}`
    );

  ventas = () => forkJoin({
    pedidos: this.consultaOpcional(
      this.http.get<Array<{
        id_pedido: number;
        id_cliente: number;
        fecha_pedido: FechaApi;
        total: number | string | null;
      }>>(`${this.url}/pedidos`),
      [],
      'No se pudieron consultar los pedidos.'
    ),
    detalles: this.consultaOpcional(
      this.http.get<Array<{
        id_detalle: number;
        id_pedido: number;
        id_producto: number;
        precio: number;
      }>>(`${this.url}/detalles-pedido`),
      [],
      'No se pudieron consultar los productos de cada pedido.'
    ),
    clientes: this.consultaOpcional(
      this.http.get<ClienteApi[]>(`${this.url}/clientes`),
      [],
      'No se pudieron consultar los nombres de los clientes.'
    ),
    productos: this.consultaOpcional(
      this.productosApi(),
      [],
      'No se pudieron consultar los nombres de los productos.'
    )
  }).pipe(
      map(({ pedidos: pedidosResult, detalles: detallesResult, clientes: clientesResult,
        productos: productosResult }): ResultadoVentasAdmin => {
        const pedidos = pedidosResult.valor;
        const detalles = detallesResult.valor;
        const clientes = clientesResult.valor;
        const productos = productosResult.valor;
        const pedidosPorId = new Map(pedidos.map(pedido => [pedido.id_pedido, pedido]));
        const clientesPorId = new Map(clientes.map(cliente => [cliente.id_cliente, cliente]));
        const productosPorId = new Map(productos.map(producto => [
          producto.id_producto,
          producto.nombre
        ]));
        const ventasPorPedido = new Map<string, DetalleVenta>();
        const pedidoIdsConDetalle = new Set<number>();

        for (const detalle of detalles) {
          pedidoIdsConDetalle.add(detalle.id_pedido);
          const pedido = pedidosPorId.get(detalle.id_pedido);

          const cliente = pedido ? clientesPorId.get(pedido.id_cliente) : undefined;
          const nombreCliente = cliente
            ? [cliente.nombre, cliente.apellido_paterno, cliente.apellido_materno]
                .filter(Boolean).join(' ')
            : pedido ? `Cliente #${pedido.id_cliente}` : `Pedido #${detalle.id_pedido}`;
          const pedidoId = String(detalle.id_pedido);
          let venta = ventasPorPedido.get(pedidoId);
          if (!venta) {
            venta = {
              idPedido: pedidoId,
              productos: [],
              cantidad: 0,
              cliente: nombreCliente,
              fecha: normalizarFechaApi(pedido ? pedido.fecha_pedido : null) ?? '',
              precioTotal: 0
            };
            ventasPorPedido.set(pedidoId, venta);
          }

          let producto = venta.productos.find(
            item => item.idProducto === String(detalle.id_producto)
          );
          if (!producto) {
            producto = {
              idProducto: String(detalle.id_producto),
              nombreProducto: productosPorId.get(detalle.id_producto) ??
                `Producto #${detalle.id_producto}`,
              cantidad: 0
            };
            venta.productos.push(producto);
          }
          producto.cantidad += 1;
          venta.cantidad += 1;
          venta.precioTotal += Number(detalle.precio);
        }

        for (const venta of ventasPorPedido.values()) {
          const totalPedido = normalizarMontoApi(pedidosPorId.get(Number(venta.idPedido))?.total ?? null);
          if (totalPedido !== null) venta.precioTotal = totalPedido;
        }

        for (const pedido of pedidos) {
          if (pedidoIdsConDetalle.has(pedido.id_pedido)) continue;
          const cliente = clientesPorId.get(pedido.id_cliente);
          const nombreCliente = cliente
            ? [cliente.nombre, cliente.apellido_paterno, cliente.apellido_materno]
                .filter(Boolean).join(' ')
            : `Cliente #${pedido.id_cliente}`;
          ventasPorPedido.set(String(pedido.id_pedido), {
            idPedido: String(pedido.id_pedido),
            productos: [],
            cantidad: 0,
            cliente: nombreCliente,
            fecha: normalizarFechaApi(pedido.fecha_pedido) ?? '',
            precioTotal: normalizarMontoApi(pedido.total) ?? 0
          });
        }

        const advertencias = [
          pedidosResult.advertencia,
          detallesResult.advertencia,
          clientesResult.advertencia,
          productosResult.advertencia
        ].filter((advertencia): advertencia is string => advertencia !== null);
        return { ventas: [...ventasPorPedido.values()], advertencias };
      })
    );

  envios = () =>
    this.http.get<Array<{
      id_envio: number;
      id_pedido: number;
      id_direccion: number;
      fecha_envio: FechaApi;
      empresa: string | null;
      num_pedido: string | null;
      fecha_entrega: FechaApi;
      estado: EstadoEnvioPersistido | null;
    }>>(`${this.url}/envios`).pipe(
      map(envios => envios.map(envio => {
        const estado: EstadoEnvio = envio.estado ?? (
          envio.fecha_entrega
            ? 'ENTREGADO'
            : envio.fecha_envio
              ? 'EN_TRANSITO'
              : 'PROCESANDO'
        );
        return {
          idEnvio: String(envio.id_envio),
          idPedido: String(envio.id_pedido),
          tieneEnvio: true,
          idDireccion: String(envio.id_direccion),
          paqueteria: envio.empresa ?? 'Sin paquetería',
          producto: `Pedido ${envio.id_pedido}`,
          ciudad: `Dirección ${envio.id_direccion}`,
          guia: envio.num_pedido ?? 'Pendiente',
          fechaEnvio: normalizarFechaApi(envio.fecha_envio),
          fechaEntrega: normalizarFechaApi(envio.fecha_entrega),
          estado
        };
      }))
    );

  enviosAdministrativos = () => forkJoin({
    envios: this.consultaOpcional(
      this.http.get<Array<{
        id_envio: number;
        id_pedido: number;
        id_direccion: number;
        fecha_envio: FechaApi;
        empresa: string | null;
        num_pedido: string | null;
        fecha_entrega: FechaApi;
        estado: EstadoEnvioPersistido | null;
      }>>(`${this.url}/envios`),
      [],
      'No se pudieron consultar los envíos registrados.'
    ),
    pedidos: this.consultaOpcional(
      this.http.get<Array<{
        id_pedido: number;
        id_direccion: number;
      }>>(`${this.url}/pedidos`),
      [],
      'No se pudieron consultar los pedidos sin envío.'
    ),
    detalles: this.consultaOpcional(
      this.http.get<Array<{
        id_pedido: number;
        id_producto: number;
      }>>(`${this.url}/detalles-pedido`),
      [],
      'No se pudieron consultar los productos de los pedidos.'
    ),
    productos: this.consultaOpcional(
      this.productosApi(),
      [],
      'No se pudieron consultar los nombres de los productos.'
    )
  }).pipe(
      map(({ envios: enviosResult, pedidos: pedidosResult, detalles: detallesResult,
        productos: productosResult }): ResultadoEnviosAdmin => {
        const envios = enviosResult.valor;
        const pedidos = pedidosResult.valor;
        const detalles = detallesResult.valor;
        const productos = productosResult.valor;
        const nombreProductoPorId = new Map(productos.map(producto => [
          producto.id_producto,
          producto.nombre
        ]));
        const cantidadesPorPedido = new Map<number, Map<number, number>>();
        for (const detalle of detalles) {
          const cantidades = cantidadesPorPedido.get(detalle.id_pedido) ?? new Map<number, number>();
          cantidades.set(detalle.id_producto, (cantidades.get(detalle.id_producto) ?? 0) + 1);
          cantidadesPorPedido.set(detalle.id_pedido, cantidades);
        }
        const resumenPedido = (idPedido: number) => {
          const cantidades = cantidadesPorPedido.get(idPedido);
          if (!cantidades?.size) return `Pedido ${idPedido}`;
          return [...cantidades.entries()]
            .map(([idProducto, cantidad]) =>
              `${nombreProductoPorId.get(idProducto) ?? `Producto #${idProducto}`} x ${cantidad}`
            )
            .join(', ');
        };
        const pedidoIdsConEnvio = new Set(envios.map(envio => envio.id_pedido));
        const resultado: Envio[] = envios.map(envio => {
          const estado: EstadoEnvio = envio.estado ?? (
            envio.fecha_entrega
              ? 'ENTREGADO'
              : envio.fecha_envio
                ? 'EN_TRANSITO'
                : 'PROCESANDO'
          );
          return {
            idEnvio: String(envio.id_envio),
            idPedido: String(envio.id_pedido),
            tieneEnvio: true,
            idDireccion: String(envio.id_direccion),
            paqueteria: envio.empresa?.trim() || 'Aurum Express',
            producto: resumenPedido(envio.id_pedido),
            ciudad: `Dirección ${envio.id_direccion}`,
            guia: envio.num_pedido?.trim() || `AURUM-${envio.id_pedido}`,
            fechaEnvio: normalizarFechaApi(envio.fecha_envio),
            fechaEntrega: normalizarFechaApi(envio.fecha_entrega),
            estado
          };
        });

        for (const pedido of pedidos) {
          if (pedidoIdsConEnvio.has(pedido.id_pedido)) continue;
          resultado.push({
            idEnvio: `pedido-${pedido.id_pedido}`,
            idPedido: String(pedido.id_pedido),
            tieneEnvio: false,
            idDireccion: String(pedido.id_direccion),
            paqueteria: 'Pendiente',
            producto: resumenPedido(pedido.id_pedido),
            ciudad: `Dirección ${pedido.id_direccion}`,
            guia: 'Pendiente',
            fechaEnvio: null,
            fechaEntrega: null,
            estado: 'PEDIDO_CONFIRMADO'
          });
        }

        const advertencias = [
          enviosResult.advertencia,
          pedidosResult.advertencia,
          detallesResult.advertencia,
          productosResult.advertencia
        ].filter((advertencia): advertencia is string => advertencia !== null);
        return {
          envios: resultado.sort((a, b) => Number(b.idPedido) - Number(a.idPedido)),
          advertencias
        };
      })
    );
  private consultaOpcional<T>(
    solicitud: Observable<T>,
    valorAlternativo: T,
    aviso: string
  ): Observable<{ valor: T; advertencia: string | null }> {
    return solicitud.pipe(
      timeout({ first: 15_000 }),
      map(valor => ({ valor, advertencia: null as string | null })),
      catchError(error => of<{ valor: T; advertencia: string | null }>({
        valor: valorAlternativo,
        advertencia: `${aviso} ${mensajeErrorApi(error, '')}`.trim()
      }))
    );
  }

  crearEnvio = (envio: EnvioFechasRequest & {
    id_pedido: number;
    id_direccion: number;
  }) =>
    this.http.post<{ mensaje: string }>(`${this.url}/envios`, envio);

  actualizarEnvio = (id: string, fechas: EnvioFechasRequest) =>
    this.http.patch<{ mensaje: string }>(
      `${this.url}/envios?id=${encodeURIComponent(id)}`,
      fechas
    );

  direccion = (id: number) =>
    this.http.get<DireccionApi>(
      `${this.url}/direcciones?id=${encodeURIComponent(id)}`,
      { withCredentials: true }
    );

  cliente = (id: number) =>
    this.http.get<ClienteApi>(
      `${this.url}/clientes?id=${encodeURIComponent(id)}`,
      { withCredentials: true }
    );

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
          kilates: producto.kilates,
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
    this.perfil();

  actualizarPerfilAdministrador = (
    data: Omit<ClienteApi, 'id_cliente'>
  ) => this.actualizarPerfil(data);

  misPedidos = () =>
    forkJoin({
      pedidos: this.http.get<Omit<PedidoCliente, 'estado'>[]>(
        `${this.url}/mis-pedidos`,
        { withCredentials: true }
      ),
      envios: this.envios()
    }).pipe(
      map(({ pedidos, envios }) => {
        const estadoPorPedido = new Map(envios.map(envio => [envio.idPedido, envio.estado]));
        return pedidos.map(pedido => {
          const estado: EstadoEnvio =
            estadoPorPedido.get(String(pedido.id_pedido)) ?? 'PEDIDO_CONFIRMADO';
          return { ...pedido, estado };
        });
      })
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

  registrarPago = (data: PagoManualRequest) =>
    this.http.post<{ mensaje: string }>(
      `${this.url}/pagos`,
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
