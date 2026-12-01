import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ApiService, DetalleVenta, NuevoProducto } from './api.service';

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
});
