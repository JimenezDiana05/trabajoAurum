import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiService, DetalleVenta, Envio, NuevoProducto, PedidoCliente } from './api.service';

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

  it('builds sales rows from registered orders, details, customers, and payments', () => {
    let sales: DetalleVenta[] = [];
    api.ventas().subscribe(result => sales = result);

    http.expectOne('/api/pedidos').flush([{
      id_pedido: 12,
      id_cliente: 4,
      fecha_pedido: '2026-12-01T10:00:00'
    }]);
    http.expectOne('/api/detalles-pedido').flush([{
      id_detalle: 23,
      id_pedido: 12,
      id_producto: 9,
      precio: 1250
    }]);
    http.expectOne('/api/clientes').flush([{
      id_cliente: 4,
      nombre: 'Diana',
      apellido_paterno: 'Jiménez',
      apellido_materno: 'López',
      telefono: '',
      correo: 'diana@example.test'
    }]);
    http.expectOne('/api/pagos').flush([{
      id_pedido: 12,
      tipo: 'Tarjeta'
    }]);

    expect(sales).toEqual([{
      idDetalle: '23',
      idPedido: '12',
      idProducto: '9',
      cliente: 'Diana Jiménez López',
      fecha: '2026-12-01T10:00:00',
      precioTotal: 1250,
      tipoPago: 'Tarjeta'
    }]);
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

  it('includes existing shipments and orders that do not yet have a shipment row', () => {
    let shipments: Envio[] = [];
    api.enviosAdministrativos().subscribe(result => shipments = result);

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
    http.expectOne('/api/pedidos').flush([
      { id_pedido: 12, id_direccion: 5 },
      { id_pedido: 13, id_direccion: 6 }
    ]);

    expect(shipments).toEqual([
      {
        idEnvio: 'pedido-13',
        idPedido: '13',
        tieneEnvio: false,
        idDireccion: '6',
        paqueteria: 'Pendiente',
        producto: 'Pedido 13',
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
        producto: 'Pedido 12',
        ciudad: 'Dirección 5',
        guia: 'GUIA-8',
        fechaEnvio: '2026-12-02T10:00:00',
        fechaEntrega: null,
        estado: 'EN_TRANSITO'
      }
    ]);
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
