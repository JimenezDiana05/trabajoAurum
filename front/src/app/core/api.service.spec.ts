import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ApiService,
  ClienteApi,
  Envio,
  NuevoProducto,
  PedidoCliente,
  ResultadoVentasAdmin
} from './api.service';

describe('ApiService', () => {
  let api: ApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ApiService, provideHttpClient(), provideHttpClientTesting()]
    });
    api = TestBed.inject(ApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads the admin profile through the session-based profile endpoint', () => {
    let profile: ClienteApi | undefined;
    api.perfilAdministrador().subscribe(value => profile = value);

    const request = http.expectOne('/api/perfil');
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush({
      id_cliente: 7,
      nombre: 'Mariana',
      apellido_paterno: 'López',
      apellido_materno: 'García',
      telefono: '5551234567',
      correo: 'mariana@aurum.test'
    });

    expect(profile?.id_cliente).toBe(7);
  });

  it('saves admin profile changes through the session-based profile endpoint', () => {
    const changes = {
      nombre: 'Mariana Elena',
      apellido_paterno: 'López',
      apellido_materno: 'García',
      telefono: '5551234567',
      correo: 'mariana@aurum.test'
    };
    let profile: ClienteApi | undefined;
    api.actualizarPerfilAdministrador(changes).subscribe(value => profile = value);

    const request = http.expectOne('/api/perfil');
    expect(request.request.method).toBe('PUT');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual(changes);
    request.flush({ id_cliente: 7, ...changes });

    expect(profile?.nombre).toBe('Mariana Elena');
  });

  it('patches a product with only price and stock', () => {
    let response: { mensaje: string } | undefined;
    const cambios = { precio: 1800, stock: 5 };

    api.actualizarProducto('17', cambios).subscribe(value => response = value);

    const request = http.expectOne('/api/productos?id=17');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual(cambios);
    request.flush({ mensaje: 'Producto actualizado correctamente.' });

    expect(response?.mensaje).toBe('Producto actualizado correctamente.');
  });

  it('deletes a product by ID', () => {
    let response: { mensaje: string } | undefined;
    api.eliminarProducto('17').subscribe(value => response = value);

    const request = http.expectOne('/api/productos?id=17');
    expect(request.request.method).toBe('DELETE');
    request.flush({ mensaje: 'Producto eliminado correctamente.' });

    expect(response?.mensaje).toBe('Producto eliminado correctamente.');
  });

  it('loads all orders, normalizes Java date arrays, and uses each order total', () => {
    let result: ResultadoVentasAdmin | undefined;
    api.ventas().subscribe(value => result = value);

    http.expectOne('/api/pedidos').flush([
      {
        id_pedido: 12,
        id_cliente: 4,
        fecha_pedido: [2026, 12, 1, 10, 0, 0],
        total: 3500
      },
      {
        id_pedido: 13,
        id_cliente: 5,
        fecha_pedido: [2026, 12, 2, 11, 30, 0, 125000000],
        total: 700
      }
    ]);
    http.expectOne('/api/detalles-pedido').flush([
      {
        id_detalle: 23,
        id_pedido: 12,
        id_producto: 9,
        precio: 1250
      },
      {
        id_detalle: 24,
        id_pedido: 12,
        id_producto: 9,
        precio: 1250
      },
      {
        id_detalle: 25,
        id_pedido: 12,
        id_producto: 10,
        precio: 500
      },
      {
        id_detalle: 26,
        id_pedido: 13,
        id_producto: 11,
        precio: 650
      }
    ]);
    http.expectOne('/api/clientes').flush([{
      id_cliente: 4,
      nombre: 'Diana',
      apellido_paterno: 'Jiménez',
      apellido_materno: 'López',
      telefono: '',
      correo: 'diana@example.test'
    }, {
      id_cliente: 5,
      nombre: 'Ana',
      apellido_paterno: 'Pérez',
      apellido_materno: '',
      telefono: '',
      correo: 'ana@example.test'
    }]);
    http.expectOne('/api/productos').flush([{
      id_producto: 9,
      id_categoria: 2,
      nombre: 'Anillo de plata',
      descripcion: '',
      precio: 1250,
      peso: 4.5,
      material: 'Plata',
      imagen: null,
      stock: 3
    }, {
      id_producto: 10,
      id_categoria: 2,
      nombre: 'Collar de oro',
      descripcion: '',
      precio: 500,
      peso: 4.5,
      material: 'Oro',
      imagen: null,
      stock: 3
    }, {
      id_producto: 11,
      id_categoria: 2,
      nombre: 'Pulsera de plata',
      descripcion: '',
      precio: 650,
      peso: 4.5,
      material: 'Plata',
      imagen: null,
      stock: 3
    }]);

    expect(result?.ventas).toEqual([
      {
        idPedido: '12',
        productos: [
          { idProducto: '9', nombreProducto: 'Anillo de plata', cantidad: 2 },
          { idProducto: '10', nombreProducto: 'Collar de oro', cantidad: 1 }
        ],
        cantidad: 3,
        cliente: 'Diana Jiménez López',
        fecha: '2026-12-01T10:00:00',
        precioTotal: 3500
      },
      {
        idPedido: '13',
        productos: [{ idProducto: '11', nombreProducto: 'Pulsera de plata', cantidad: 1 }],
        cantidad: 1,
        cliente: 'Ana Pérez',
        fecha: '2026-12-02T11:30:00.125',
        precioTotal: 700
      }
    ]);
    expect(result?.advertencias).toEqual([]);
  });

  it('keeps sales visible and reports a warning when product names cannot be loaded', () => {
    let result: ResultadoVentasAdmin | undefined;
    api.ventas().subscribe(value => result = value);

    http.expectOne('/api/pedidos').flush([{
      id_pedido: 12,
      id_cliente: 4,
      fecha_pedido: '2026-12-01T10:00:00',
      total: 2500
    }]);
    http.expectOne('/api/detalles-pedido').flush([{
      id_detalle: 23,
      id_pedido: 12,
      id_producto: 9,
      precio: 2500
    }]);
    http.expectOne('/api/clientes').flush([{
      id_cliente: 4,
      nombre: 'Diana',
      apellido_paterno: 'Jiménez',
      apellido_materno: 'López',
      telefono: '',
      correo: 'diana@example.test'
    }]);
    http.expectOne('/api/productos').flush(
      { mensaje: 'Servicio temporalmente no disponible.' },
      { status: 503, statusText: 'Service Unavailable' }
    );

    expect(result?.ventas).toHaveLength(1);
    expect(result?.ventas[0].cliente).toBe('Diana Jiménez López');
    expect(result?.ventas[0].productos[0].nombreProducto).toBe('Producto #9');
    expect(result?.advertencias).toContain(
      'No se pudieron consultar los nombres de los productos. Servicio temporalmente no disponible.'
    );
  });

  it('uses order totals when order details cannot be loaded', () => {
    let result: ResultadoVentasAdmin | undefined;
    api.ventas().subscribe(value => result = value);

    http.expectOne('/api/pedidos').flush([{
      id_pedido: 12,
      id_cliente: 4,
      fecha_pedido: '2026-12-01T10:00:00',
      total: 2500
    }]);
    http.expectOne('/api/detalles-pedido').flush(
      { mensaje: 'No disponible.' },
      { status: 503, statusText: 'Service Unavailable' }
    );
    http.expectOne('/api/clientes').flush([]);
    http.expectOne('/api/productos').flush([]);

    expect(result?.ventas).toEqual([expect.objectContaining({
      idPedido: '12',
      productos: [],
      precioTotal: 2500
    })]);
    expect(result?.advertencias).toContain('No se pudieron consultar los productos de cada pedido. No disponible.');
  });

  it('loads one product directly instead of downloading the whole catalog', () => {
    let product: { id: string; nombre: string } | undefined;
    api.productoCliente('9').subscribe(result => product = result);

    http.expectOne('/api/productos?id=9').flush({
      id_producto: 9,
      id_categoria: 2,
      nombre: 'Anillo de plata',
      descripcion: 'Plata esterlina',
      precio: 1250,
      peso: 4.5,
      kilates: 18,
      material: 'Plata',
      imagen: null,
      stock: 3
    });

    http.expectOne('/api/categorias').flush([{
      id_categoria: 2,
      nombre: 'Anillos',
      descripcion: ''
    }]);

    expect(product).toEqual(expect.objectContaining({
      id: '9',
      nombre: 'Anillo de plata',
      material: 'Plata',
      peso: 4.5,
      kilates: 18
    }));
  });

  it('includes kilates in each catalog product for the detail view', () => {
    let products: Array<{ id: string; kilates?: number | null }> | undefined;
    api.catalogoCliente().subscribe(result => products = result);

    http.expectOne('/api/productos').flush([{
      id_producto: 9,
      id_categoria: 2,
      nombre: 'Anillo de plata',
      descripcion: 'Plata esterlina',
      precio: 1250,
      peso: 4.5,
      kilates: 18,
      material: 'Plata',
      imagen: 'https://example.test/product.jpg',
      stock: 3,
      activo: true
    }, {
      id_producto: 10,
      id_categoria: 2,
      nombre: 'Dije retirado',
      descripcion: 'Producto dado de baja',
      precio: 800,
      peso: 1,
      kilates: 18,
      material: 'Plata',
      imagen: null,
      stock: 2,
      activo: false
    }]);
    http.expectOne('/api/categorias').flush([{
      id_categoria: 2,
      nombre: 'Anillos',
      descripcion: ''
    }]);

    expect(products).toEqual([
      expect.objectContaining({ id: '9', kilates: 18 })
    ]);
  });

  it('loads customer contact details by ID for shipment details', () => {
    let customer: { id_cliente: number; nombre: string; telefono: string } | undefined;
    api.cliente(21).subscribe(result => customer = result);

    const request = http.expectOne('/api/clientes?id=21');
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush({
      id_cliente: 21,
      nombre: 'Diana',
      apellido_paterno: 'Jiménez',
      apellido_materno: 'López',
      telefono: '5512345678',
      correo: 'diana@example.test'
    });

    expect(customer).toEqual(expect.objectContaining({
      id_cliente: 21,
      nombre: 'Diana',
      telefono: '5512345678'
    }));
  });

  it('posts the product payload to the registered product endpoint', () => {
    const product: NuevoProducto = {
      id_categoria: 2,
      nombre: 'Anillo de plata',
      descripcion: 'Plata esterlina',
      precio: 1250,
      peso: 4.5,
      material: 'Plata',
      kilates: null,
      stock: 3,
      imagen: ''
    };

    api.crearProducto(product).subscribe();

    const request = http.expectOne('/api/productos');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(product);
    request.flush({ mensaje: 'Producto registrado correctamente.' });
  });

  it('registers a manual payment with the order and exact server total', () => {
    const payment = {
      id_pedido: 12,
      monto: 2500,
      tipo: 'Confirmación manual'
    };

    api.registrarPago(payment).subscribe();

    const request = http.expectOne('/api/pagos');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payment);
    expect(request.request.withCredentials).toBe(true);
    request.flush({ mensaje: 'Pago registrado y confirmado correctamente.' });
  });

  it('includes existing shipments and orders that do not yet have a shipment row', () => {
    let result: { envios: Envio[]; advertencias: string[] } | undefined;
    api.enviosAdministrativos().subscribe(value => result = value);

    http.expectOne('/api/envios').flush([{
      id_envio: 8,
      id_pedido: 12,
      id_direccion: 5,
      fecha_envio: [2026, 12, 2, 10, 0, 0],
      empresa: 'Aurum Express',
      num_pedido: 'GUIA-8',
      fecha_entrega: null,
      estado: 'EN_TRANSITO'
    }]);
    http.expectOne('/api/pedidos').flush([
      { id_pedido: 12, id_direccion: 5 },
      { id_pedido: 13, id_direccion: 6 }
    ]);
    http.expectOne('/api/detalles-pedido').flush([
      { id_pedido: 12, id_producto: 9 },
      { id_pedido: 12, id_producto: 9 },
      { id_pedido: 13, id_producto: 8 }
    ]);
    http.expectOne('/api/productos').flush([
      {
        id_producto: 9,
        id_categoria: 2,
        nombre: 'Anillo de plata',
        descripcion: '',
        precio: 1250,
        peso: 4.5,
        material: 'Plata',
        imagen: null,
        stock: 3
      },
      {
        id_producto: 8,
        id_categoria: 3,
        nombre: 'Collar de oro',
        descripcion: '',
        precio: 2400,
        peso: 6,
        material: 'Oro',
        imagen: null,
        stock: 2
      }
    ]);

    expect(result?.envios).toEqual([
      {
        idEnvio: 'pedido-13',
        idPedido: '13',
        tieneEnvio: false,
        idDireccion: '6',
        paqueteria: 'Pendiente',
        producto: 'Collar de oro x 1',
        ciudad: 'Dirección 6',
        guia: 'Pendiente',
        fechaEnvio: null,
        fechaEntrega: null,
        estado: 'PEDIDO_CONFIRMADO'
      },
      {
        idEnvio: '8',
        idPedido: '12',
        tieneEnvio: true,
        idDireccion: '5',
        paqueteria: 'Aurum Express',
        producto: 'Anillo de plata x 2',
        ciudad: 'Dirección 5',
        guia: 'GUIA-8',
        fechaEnvio: '2026-12-02T10:00:00',
        fechaEntrega: null,
        estado: 'EN_TRANSITO'
      }
    ]);
    expect(result?.advertencias).toEqual([]);
  });

  it('keeps existing shipments visible when product enrichment fails', () => {
    let result: { envios: Envio[]; advertencias: string[] } | undefined;
    api.enviosAdministrativos().subscribe(value => result = value);

    http.expectOne('/api/envios').flush([{
      id_envio: 8,
      id_pedido: 12,
      id_direccion: 5,
      fecha_envio: null,
      empresa: 'Aurum Express',
      num_pedido: null,
      fecha_entrega: null,
      estado: 'PROCESANDO'
    }]);
    http.expectOne('/api/pedidos').flush([]);
    http.expectOne('/api/detalles-pedido').flush([]);
    http.expectOne('/api/productos').flush(
      { mensaje: 'Servicio temporalmente no disponible.' },
      { status: 503, statusText: 'Service Unavailable' }
    );

    expect(result?.envios).toHaveLength(1);
    expect(result?.envios[0].idPedido).toBe('12');
    expect(result?.envios[0].guia).toBe('AURUM-12');
    expect(result?.envios[0].paqueteria).toBe('Aurum Express');
    expect(result?.advertencias).toContain(
      'No se pudieron consultar los nombres de los productos. Servicio temporalmente no disponible.'
    );
  });

  it('creates missing shipment rows and updates existing rows through the API', () => {
    const dates = {
      estado: 'EN_TRANSITO' as const,
      fecha_envio: '2026-12-01T10:00:00',
      fecha_entrega: null
    };
    api.crearEnvio({ id_pedido: 22, id_direccion: 7, ...dates }).subscribe();
    const create = http.expectOne('/api/envios');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual({
      id_pedido: 22,
      id_direccion: 7,
      ...dates
    });
    create.flush({ mensaje: 'Envío registrado correctamente.' });

    api.actualizarEnvio('15', dates).subscribe();
    const update = http.expectOne('/api/envios?id=15');
    expect(update.request.method).toBe('PATCH');
    expect(update.request.body).toEqual(dates);
    update.flush({ mensaje: 'Envío modificado parcialmente.' });
  });

  it('reflects an updated shipping date as in-transit in the customer orders', () => {
    let orders: PedidoCliente[] = [];
    api.misPedidos().subscribe(result => orders = result);

    http.expectOne('/api/mis-pedidos').flush([{
      id_pedido: 12,
      fecha_pedido: '2026-12-01T10:00:00',
      total: 1250,
      productos: []
    }]);
    http.expectOne('/api/envios').flush([{
      id_envio: 8,
      id_pedido: 12,
      id_direccion: 5,
      fecha_envio: '2026-12-02T10:00:00',
      empresa: 'Aurum Express',
      num_pedido: 'GUIA-8',
      fecha_entrega: null,
      estado: 'EN_TRANSITO'
    }]);

    expect(orders[0].estado).toBe('EN_TRANSITO');
  });

  it('reflects the persisted en-reparto state in the customer orders', () => {
    let orders: PedidoCliente[] = [];
    api.misPedidos().subscribe(result => orders = result);

    http.expectOne('/api/mis-pedidos').flush([{
      id_pedido: 12,
      fecha_pedido: '2026-12-01T10:00:00',
      total: 1250,
      productos: []
    }]);
    http.expectOne('/api/envios').flush([{
      id_envio: 8,
      id_pedido: 12,
      id_direccion: 5,
      fecha_envio: '2026-12-02T10:00:00',
      empresa: 'Aurum Express',
      num_pedido: 'GUIA-8',
      fecha_entrega: null,
      estado: 'EN_REPARTO'
    }]);

    expect(orders[0].estado).toBe('EN_REPARTO');
  });
});
