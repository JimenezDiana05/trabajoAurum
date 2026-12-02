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
  let productoActualizado: { id: string; cambios: { precio: number; stock: number } } | undefined;
  let productosApi: Producto[];
  let errorCrearProducto: unknown;
  let errorActualizarProducto: unknown;
  let productoEliminado: string | undefined;
  let errorEliminarProducto: unknown;

  const categorias: CategoriaApi[] = [
    { id_categoria: 1, nombre: 'Anillos', descripcion: '' },
    { id_categoria: 2, nombre: 'Pulseras', descripcion: '' },
    { id_categoria: 3, nombre: 'Collares', descripcion: '' },
    { id_categoria: 4, nombre: 'Dijes', descripcion: '' }
  ];

  beforeEach(async () => {
    productoGuardado = undefined;
    productoActualizado = undefined;
    productosApi = [];
    errorCrearProducto = undefined;
    errorActualizarProducto = undefined;
    productoEliminado = undefined;
    errorEliminarProducto = undefined;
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
          },
          actualizarProducto: (id: string, cambios: { precio: number; stock: number }) => {
            productoActualizado = { id, cambios };
            if (errorActualizarProducto) return throwError(() => errorActualizarProducto);
            productosApi = productosApi.map(producto => producto.idProducto === id
              ? { ...producto, ...cambios }
              : producto);
            return of({ mensaje: 'Producto actualizado correctamente.' });
          },
          eliminarProducto: (id: string) => {
            productoEliminado = id;
            if (errorEliminarProducto) return throwError(() => errorEliminarProducto);
            productosApi = productosApi.filter(producto => producto.idProducto !== id);
            return of({ mensaje: 'Producto eliminado correctamente.' });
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
      precio: 200.01,
      peso: 0.1,
      material: 'Plata',
      kilates: null,
      stock: 1,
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

  it('displays stock and updates only a product price and stock', async () => {
    const producto: Producto = {
      idProducto: '17',
      nombre: 'Anillo de plata',
      categoria: 'Anillos',
      descripcion: 'Anillo de plata esterlina',
      precio: 1250,
      peso: 4.5,
      material: 'Plata',
      stock: 3
    };
    productosApi = [producto];
    componente.cargarProductos();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Existencias');
    expect(fixture.nativeElement.textContent).toContain('3');

    componente.editar(producto);
    componente.edicionProducto = { precio: 1800, stock: 5 };
    fixture.detectChanges();
    await fixture.whenStable();

    const editForm = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    componente.guardarEdicion(producto, editForm);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(productoActualizado).toEqual({
      id: '17',
      cambios: { precio: 1800, stock: 5 }
    });
    expect(componente.productos()[0]).toEqual({
      ...producto,
      precio: 1800,
      stock: 5
    });
    expect(componente.productoEditando()).toBeNull();
    expect(componente.mensajeEdicion()).toBe('Producto actualizado correctamente.');
  });

  it('shows edit and delete icons and only deletes after confirmation', async () => {
    const producto: Producto = {
      idProducto: '17',
      nombre: 'Anillo de plata',
      categoria: 'Anillos',
      descripcion: 'Anillo de plata esterlina',
      precio: 1250,
      peso: 4.5,
      material: 'Plata',
      stock: 3
    };
    productosApi = [producto];
    componente.cargarProductos();
    fixture.detectChanges();
    await fixture.whenStable();

    const editButton = fixture.nativeElement.querySelector(
      '[aria-label="Editar precio y existencias de Anillo de plata"]'
    ) as HTMLButtonElement;
    const deleteButton = fixture.nativeElement.querySelector(
      '[aria-label="Eliminar producto Anillo de plata"]'
    ) as HTMLButtonElement;
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);

    expect(editButton.querySelector('svg')).not.toBeNull();
    expect(deleteButton.querySelector('svg')).not.toBeNull();

    deleteButton.click();
    expect(productoEliminado).toBeUndefined();

    confirm.mockReturnValue(true);
    deleteButton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(confirm).toHaveBeenLastCalledWith('¿Eliminar el producto "Anillo de plata"?');
    expect(productoEliminado).toBe('17');
    expect(componente.productos()).toEqual([]);
    expect(componente.mensajeEdicion()).toBe('Producto eliminado correctamente.');
  });

  it('does not send null price or stock when editing', async () => {
    const producto: Producto = {
      idProducto: '17',
      nombre: 'Anillo de plata',
      categoria: 'Anillos',
      descripcion: 'Anillo de plata esterlina',
      precio: 1250,
      peso: 4.5,
      material: 'Plata',
      stock: 3
    };
    productosApi = [producto];
    componente.cargarProductos();
    fixture.detectChanges();
    await fixture.whenStable();

    componente.editar(producto);
    Object.assign(componente.edicionProducto, { precio: null, stock: null });
    fixture.detectChanges();
    await fixture.whenStable();

    const editForm = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    componente.guardarEdicion(producto, editForm);

    expect(productoActualizado).toBeUndefined();
    expect(componente.guardandoEdicion()).toBe(false);
    expect(componente.mensajeEdicionEsError()).toBe(true);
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

  it('does not send a product priced at 200 or less', async () => {
    componente.formularioVisible.set(true);
    componente.nuevoProducto = {
      id_categoria: 1,
      nombre: 'Anillo de plata',
      descripcion: 'Anillo de plata esterlina',
      precio: 200,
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
    expect(form.controls['precio'].hasError('min')).toBe(true);
    expect(componente.mensaje()).toBe('El precio debe ser mayor a 200.');
  });

  it('rejects null required product fields without throwing', async () => {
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

    Object.assign(componente.nuevoProducto, { nombre: null, stock: null });
    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    expect(() => componente.guardar(form)).not.toThrow();
    expect(productoGuardado).toBeUndefined();
    expect(componente.mensaje()).toBe('Las existencias deben ser un número entero mayor que cero.');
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

  it('does not create a product with zero stock', async () => {
    componente.formularioVisible.set(true);
    componente.nuevoProducto = {
      id_categoria: 1,
      nombre: 'Anillo de plata',
      descripcion: 'Anillo de plata esterlina',
      precio: 250,
      peso: 4.5,
      material: 'Plata',
      kilates: null,
      stock: 0,
      imagen: ''
    };
    fixture.detectChanges();
    await fixture.whenStable();

    const form = fixture.debugElement.query(By.directive(NgForm)).injector.get(NgForm);
    componente.guardar(form);

    expect(productoGuardado).toBeUndefined();
    expect(componente.mensaje()).toBe('Las existencias deben ser un número entero mayor que cero.');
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
