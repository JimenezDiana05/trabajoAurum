import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { NgForm } from '@angular/forms';
import { of, throwError } from 'rxjs';
import { ApiService, CategoriaApi, NuevoProducto, Producto } from '../core/api.service';
import { InventoryComponent } from './inventory.component';

describe('InventoryComponent', () => {
  let fixture: ComponentFixture<InventoryComponent>;
  let componente: InventoryComponent;
  let productoGuardado: NuevoProducto | undefined;
  let productosApi: Producto[];
  let errorCrearProducto: unknown;

  const categorias: CategoriaApi[] = [
    { id_categoria: 1, nombre: 'Anillos', descripcion: '' },
    { id_categoria: 2, nombre: 'Pulseras', descripcion: '' },
    { id_categoria: 3, nombre: 'Collares', descripcion: '' },
    { id_categoria: 4, nombre: 'Dijes', descripcion: '' }
  ];

  beforeEach(async () => {
    productoGuardado = undefined;
    productosApi = [];
    errorCrearProducto = undefined;
    await TestBed.configureTestingModule({
      imports: [InventoryComponent],
      providers: [{
        provide: ApiService,
        useValue: {
          categorias: () => of(categorias),
          productos: () => of(productosApi),
          crearProducto: (producto: NuevoProducto) => {
            productoGuardado = producto;
            return errorCrearProducto
              ? throwError(() => errorCrearProducto)
              : of({ mensaje: 'Producto registrado correctamente.' });
          }
        }
      }]
    }).compileComponents();

    fixture = TestBed.createComponent(InventoryComponent);
    componente = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('creates a product without an image URL and refreshes the inventory', async () => {
    componente.formularioVisible.set(true);
    componente.nuevoProducto = {
      id_categoria: 1,
      nombre: 'Anillo de plata',
      descripcion: 'Anillo de plata esterlina',
      precio: 1250,
      peso: 4.5,
      material: 'Plata',
      kilates: null,
      stock: 3,
      imagen: ''
    };
    productosApi = [{
      idProducto: '17',
      nombre: 'Anillo de plata',
      categoria: 'Anillos',
      descripcion: 'Anillo de plata esterlina',
      precio: 1250,
      peso: 4.5,
      material: 'Plata',
      stock: 3
    }];
    const expectedProduct = { ...componente.nuevoProducto };
    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    expect(form.valid).toBe(true);

    componente.guardar(form);

    expect(productoGuardado).toEqual(expectedProduct);
    expect(productoGuardado?.imagen).toBe('');
    expect(componente.mensaje()).toBe('Producto registrado correctamente.');
    expect(componente.productos()).toEqual(productosApi);
  });

  it('offers the four catalog categories in the selector', () => {
    componente.formularioVisible.set(true);
    fixture.detectChanges();

    const options = Array.from(
      fixture.nativeElement.querySelectorAll(
        'select[name="id_categoria"] option'
      ) as NodeListOf<HTMLOptionElement>
    ).map(option => option.textContent?.trim());

    expect(options).toContain('Anillos');
    expect(options).toContain('Pulseras');
    expect(options).toContain('Collares');
    expect(options).toContain('Dijes');
  });

  it('does not send a product with a non-positive price', async () => {
    componente.formularioVisible.set(true);
    componente.nuevoProducto = {
      id_categoria: 1,
      nombre: 'Anillo de plata',
      descripcion: 'Anillo de plata esterlina',
      precio: 0,
      peso: 4.5,
      material: 'Plata',
      kilates: null,
      stock: 3,
      imagen: ''
    };
    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    expect(form.valid).toBe(false);

    componente.guardar(form);

    expect(productoGuardado).toBeUndefined();
  });

  it('rejects product names that contain digits and shows the field error', async () => {
    componente.formularioVisible.set(true);
    componente.nuevoProducto = {
      id_categoria: 1,
      nombre: 'Anillo 2',
      descripcion: 'Anillo de plata esterlina',
      precio: 1250,
      peso: 4.5,
      material: 'Plata',
      kilates: null,
      stock: 3,
      imagen: ''
    };
    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    componente.guardar(form);
    fixture.detectChanges();

    const error = fixture.nativeElement.querySelector('[name="nombre"] + .field-error') as HTMLElement;
    expect(form.controls['nombre'].hasError('pattern')).toBe(true);
    expect(error.textContent).toContain('no puede contener números');
    expect(productoGuardado).toBeUndefined();
  });

  it('rejects zero weight and blank material with field-specific errors', async () => {
    componente.formularioVisible.set(true);
    componente.nuevoProducto = {
      id_categoria: 1,
      nombre: 'Anillo de plata',
      descripcion: 'Anillo de plata esterlina',
      precio: 1250,
      peso: 0,
      material: '  ',
      kilates: null,
      stock: 3,
      imagen: ''
    };
    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    componente.guardar(form);
    fixture.detectChanges();

    expect(form.controls['peso'].hasError('min')).toBe(true);
    expect(form.controls['material'].hasError('required')).toBe(true);
    expect(productoGuardado).toBeUndefined();
    expect(fixture.nativeElement.textContent).toContain('El peso debe ser mayor que cero.');
    expect(fixture.nativeElement.textContent).toContain('El material es obligatorio.');
  });

  it('does not send a product with fractional stock', async () => {
    componente.formularioVisible.set(true);
    componente.nuevoProducto = {
      id_categoria: 1,
      nombre: 'Anillo de plata',
      descripcion: 'Anillo de plata esterlina',
      precio: 1250,
      peso: 4.5,
      material: 'Plata',
      kilates: null,
      stock: 1.5,
      imagen: ''
    };
    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    componente.guardar(form);

    expect(productoGuardado).toBeUndefined();
    expect(componente.mensaje()).toContain('número entero');
  });

  it('shows a field error for an invalid image URL without requiring an image', async () => {
    componente.formularioVisible.set(true);
    componente.nuevoProducto = {
      id_categoria: 1,
      nombre: 'Anillo de plata',
      descripcion: 'Anillo de plata esterlina',
      precio: 1250,
      peso: 4.5,
      material: 'Plata',
      kilates: null,
      stock: 3,
      imagen: 'no-es-url'
    };
    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    componente.guardar(form);
    fixture.detectChanges();

    expect(form.controls['imagen'].hasError('pattern')).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('La URL es opcional');
    expect(productoGuardado).toBeUndefined();
  });

  it('shows the server error when product creation fails', async () => {
    errorCrearProducto = { error: { mensaje: 'La categoría no existe.' } };
    componente.formularioVisible.set(true);
    componente.nuevoProducto = {
      id_categoria: 1,
      nombre: 'Anillo de plata',
      descripcion: 'Anillo de plata esterlina',
      precio: 1250,
      peso: 4.5,
      material: 'Plata',
      kilates: null,
      stock: 3,
      imagen: ''
    };
    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    componente.guardar(form);
    fixture.detectChanges();

    expect(componente.mensaje()).toBe('La categoría no existe.');
    expect(componente.mensajeEsError()).toBe(true);
    expect(componente.guardando()).toBe(false);
  });
});
