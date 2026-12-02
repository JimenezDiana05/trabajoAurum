import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import {
  ApiService,
  CategoriaApi,
  NuevoProducto,
  Producto,
  mensajeErrorApi
} from '../core/api.service';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CurrencyPipe, FormsModule],
  template: `
  <div class="page">
    <div class="head"><div><div class="eyebrow">Colección Aurum</div><h1>Inventario</h1></div>
      <p>Consulta existencias, categorías y valor de las piezas disponibles.</p></div>
    <div class="stats">
      <div class="card stat"><span class="ico">▢</span><div><span class="eyebrow">Existencias totales</span><b>{{totalPiezas()}} piezas</b><small>Inventario disponible</small></div></div>
      <div class="card stat"><span class="ico">▥</span><div><span class="eyebrow">Stock bajo</span><b>{{bajos().length}} referencias</b><small>{{bajos()[0]?.nombre}}</small></div></div>
      <div class="card stat"><span class="ico">▢</span><div><span class="eyebrow">Categorías</span><b>{{categorias().length}} tipos</b><small>{{categorias().join(' · ')}}</small></div></div>
      <div class="card stat"><span class="ico">▥</span><div><span class="eyebrow">Valor total</span><b>{{valor() | currency:'MXN':'symbol-narrow':'1.0-0'}}</b><small>Valor del inventario</small></div></div>
    </div>
    @if (formularioVisible()) {
      <section class="card create-product">
        <div class="section-heading">
          <div><h2 class="serif">Agregar producto</h2><p>Completa los datos de la pieza para registrarla en el inventario.</p></div>
          <button type="button" class="btn secondary" (click)="nuevo()">Cerrar</button>
        </div>
        @if (errorCategorias()) {
          <p class="form-message is-error" role="alert">{{errorCategorias()}}
            <button type="button" class="btn secondary" (click)="cargarCategorias()">Reintentar</button>
          </p>
        } @else if (cargandoCategorias()) {
          <p class="form-message" role="status">Cargando categorías…</p>
        } @else if (categoriasDisponibles().length === 0) {
          <p class="form-message is-error" role="status">No hay categorías disponibles para asignar al producto.</p>
        }
        <form #productForm="ngForm" (ngSubmit)="guardar(productForm)">
          <div class="form-grid">
            <label>Nombre del producto
              <input name="nombre" #nombre="ngModel" [(ngModel)]="nuevoProducto.nombre" required
                pattern="[^0-9]+" maxlength="120">
              @if (nombre.touched && (nombre.invalid || textoVacio(nuevoProducto.nombre))) {
                <small class="field-error" role="alert">
                  @if (nombre.hasError('required')) { El nombre es obligatorio. }
                  @else if (nombre.hasError('pattern')) { El nombre no puede contener números. }
                </small>
              }
            </label>
            <label>Categoría
              <select name="id_categoria" [(ngModel)]="nuevoProducto.id_categoria" required>
                <option [ngValue]="0" disabled>Selecciona una categoría</option>
                @for (categoria of categoriasDisponibles(); track categoria.id_categoria) {
                  <option [ngValue]="categoria.id_categoria">{{categoria.nombre}}</option>
                }
              </select>
            </label>
            <label class="wide">Descripción
              <textarea name="descripcion" #descripcion="ngModel" [(ngModel)]="nuevoProducto.descripcion" required maxlength="1000" rows="3"></textarea>
              @if (descripcion.touched && (descripcion.invalid || textoVacio(nuevoProducto.descripcion))) {
                <small class="field-error" role="alert">La descripción es obligatoria.</small>
              }
            </label>
            <label>Precio (MXN)
              <input name="precio" #precio="ngModel" type="number" [(ngModel)]="nuevoProducto.precio" min="200.01" step="0.01" required>
              @if (precio.touched && precio.invalid) {
                <small class="field-error" role="alert">
                  @if (precio.hasError('required')) { El precio es obligatorio. }
                  @else if (precio.hasError('min')) { El precio debe ser mayor a 200. }
                  @else { El precio debe tener máximo dos decimales. }
                </small>
              }
            </label>
            <label>Peso (g)
              <input name="peso" #peso="ngModel" type="number" [(ngModel)]="nuevoProducto.peso" min="0.001" step="0.001" required>
              @if (peso.touched && peso.invalid) {
                <small class="field-error" role="alert">
                  @if (peso.hasError('required')) { El peso es obligatorio. }
                  @else if (peso.hasError('min')) { El peso debe ser mayor que cero. }
                  @else { El peso debe tener máximo tres decimales. }
                </small>
              }
            </label>
            <label>Material
              <input name="material" #material="ngModel" [(ngModel)]="nuevoProducto.material" required maxlength="80">
              @if (material.touched && (material.invalid || textoVacio(nuevoProducto.material))) {
                <small class="field-error" role="alert">El material es obligatorio.</small>
              }
            </label>
            <label>Kilates (opcional)
              <input name="kilates" type="number" [(ngModel)]="nuevoProducto.kilates" min="0" step="0.01">
            </label>
            <label>Existencias
              <input name="stock" #stock="ngModel" type="number" [(ngModel)]="nuevoProducto.stock" min="1" step="1" required>
              @if (stock.touched && stock.invalid) {
                <small class="field-error" role="alert">
                  @if (stock.hasError('required')) { Las existencias son obligatorias. }
                  @else if (stock.hasError('min')) { Las existencias deben ser mayores que cero. }
                  @else { Las existencias deben ser un número entero. }
                </small>
              }
            </label>
            <label class="wide">URL de imagen (opcional)
              <input name="imagen" #imagen="ngModel" type="url" pattern="https?://.+" [(ngModel)]="nuevoProducto.imagen" placeholder="https://...">
              @if (imagen.touched && imagen.invalid) {
                <small class="field-error" role="alert">La URL es opcional; si agregas una, debe comenzar con http:// o https://.</small>
              }
            </label>
          </div>
          @if (mensaje()) {
            <p class="form-message" [class.is-error]="mensajeEsError()" role="status">{{mensaje()}}</p>
          }
          <div class="form-actions">
            <button type="button" class="btn secondary" (click)="nuevo()" [disabled]="guardando()">Cancelar</button>
            <button type="submit" class="btn gold" [disabled]="guardando() || categoriasDisponibles().length === 0">
              {{guardando() ? 'Guardando…' : 'Guardar producto'}}
            </button>
          </div>
        </form>
      </section>
    }
    <div class="card">
      <div class="inventory-toolbar">
        <div><h2 class="serif">Inventario de productos</h2>
          <span class="eyebrow" style="color:var(--mute)">{{lista().length}} referencias visibles</span></div>
        <div class="toolbar-actions">
          <input placeholder="Buscar producto" aria-label="Buscar producto" (input)="q.set($any($event.target).value)" style="padding:14px 18px;border:1px solid var(--line);width:260px">
          <button type="button" class="btn gold" (click)="nuevo()">{{formularioVisible() ? 'Ocultar formulario' : '+ Agregar producto'}}</button>
        </div>
      </div>
      @if (errorCarga()) {
        <p class="table-message is-error" role="alert">{{errorCarga()}}
          <button type="button" class="btn secondary" (click)="cargarProductos()">Reintentar</button>
        </p>
      } @else if (cargando()) {
        <p class="table-message" role="status">Cargando inventario…</p>
      } @else {
        <div class="tbl-wrap"><table class="inventory-table">
          <tr><th>ID producto</th><th>Nombre</th><th>Categoría</th><th>Descripción</th>
            <th>Precio <a (click)="ordenar('precio')">↕</a></th><th>Peso <a (click)="ordenar('peso')">↕</a></th>
            <th>Material</th><th>Existencias</th><th>Acciones</th></tr>
          @for (p of lista(); track p.idProducto) {
            <tr><td class="id">{{p.idProducto}}</td>
              <td class="product-name"><img [src]="p.imagen" [alt]="p.nombre" width="44" height="44"><b>{{p.nombre}}</b></td>
              <td>{{p.categoria}}</td><td class="description">{{p.descripcion}}</td>
              <td>{{p.precio | currency:'MXN':'symbol-narrow':'1.0-0'}}</td><td>{{p.peso}} g</td>
              <td>{{p.material}}</td><td>{{p.stock}}</td>
              <td><div class="action-buttons">
                <button type="button" class="btn secondary icon-button" (click)="editar(p)"
                  [disabled]="guardandoEdicion() || eliminandoProducto() !== null"
                  [attr.aria-label]="'Editar precio y existencias de ' + p.nombre"
                  [title]="'Editar precio y existencias de ' + p.nombre">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"></path>
                  </svg>
                </button>
                <button type="button" class="btn secondary icon-button" (click)="eliminar(p)"
                  [disabled]="guardandoEdicion() || eliminandoProducto() !== null"
                  [attr.aria-label]="'Eliminar producto ' + p.nombre"
                  [title]="'Eliminar producto ' + p.nombre">
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M3 6h18"></path><path d="M8 6V4h8v2"></path>
                    <path d="m19 6-1 14H6L5 6"></path><path d="M10 11v5M14 11v5"></path>
                  </svg>
                </button>
              </div></td></tr>
            @if (productoEditando() === p.idProducto) {
              <tr class="edit-row"><td colspan="9">
                <form #editForm="ngForm" class="edit-form" (ngSubmit)="guardarEdicion(p, editForm)">
                  <label>Precio (MXN)
                    <input name="precio" #precioEdicion="ngModel" type="number" [(ngModel)]="edicionProducto.precio"
                      min="0.01" step="0.01" required>
                    @if (precioEdicion.touched && precioEdicion.invalid) {
                      <small class="field-error" role="alert">El precio debe ser mayor que cero.</small>
                    }
                  </label>
                  <label>Existencias
                    <input name="stock" #stockEdicion="ngModel" type="number" [(ngModel)]="edicionProducto.stock"
                      min="0" step="1" required>
                    @if (stockEdicion.touched && stockEdicion.invalid) {
                      <small class="field-error" role="alert">Las existencias deben ser un número entero igual o mayor que cero.</small>
                    }
                  </label>
                  <div class="edit-actions">
                    <button type="button" class="btn secondary" (click)="cancelarEdicion()" [disabled]="guardandoEdicion()">Cancelar</button>
                    <button type="submit" class="btn gold" [disabled]="guardandoEdicion()">
                      {{guardandoEdicion() ? 'Guardando…' : 'Guardar cambios'}}
                    </button>
                  </div>
                </form>
              </td></tr>
            }
          } @empty {
            <tr><td class="empty-row" colspan="9">No hay productos para mostrar.</td></tr>
          }
        </table></div>
      }
      @if (mensajeEdicion()) {
        <p class="form-message" [class.is-error]="mensajeEdicionEsError()" role="status">{{mensajeEdicion()}}</p>
      }
    </div>
  </div>`,
  styles: [`
    a{cursor:pointer;color:var(--gold)}
    .create-product{margin-bottom:24px;padding:28px}
    .section-heading,.inventory-toolbar,.toolbar-actions,.form-actions{display:flex;align-items:center;justify-content:space-between;gap:16px}
    .section-heading{margin-bottom:24px}
    .section-heading h2,.inventory-toolbar h2{margin:0;font-weight:400;font-size:30px}
    .section-heading p{margin:6px 0 0;color:var(--mute)}
    .form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
    .form-grid label{display:flex;flex-direction:column;gap:8px;font-size:12px;color:var(--ink)}
    .form-grid input,.form-grid select,.form-grid textarea{box-sizing:border-box;width:100%;padding:12px;border:1px solid var(--line);border-radius:0;background:#fff;color:var(--ink);font:inherit}
    .field-error{color:#a42d26;font-size:12px}
    .form-grid textarea{resize:vertical}
    .form-grid .wide{grid-column:1/-1}
    .edit-row td{padding:18px;background:var(--soft)}
    .edit-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:end;gap:18px}
    .edit-form label{display:flex;flex-direction:column;gap:8px;font-size:12px;color:var(--ink)}
    .edit-form input{box-sizing:border-box;width:100%;padding:12px;border:1px solid var(--line);border-radius:0;background:#fff;color:var(--ink);font:inherit}
    .edit-actions{grid-column:1/-1;display:flex;justify-content:flex-end;gap:10px}
    .action-buttons{display:flex;align-items:center;gap:8px}
    .btn.icon-button{display:inline-grid;place-items:center;width:42px;height:42px;padding:0}
    .icon-button svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .form-actions{justify-content:flex-end;margin-top:22px}
    .form-message,.table-message{margin:16px 0;color:var(--gold)}
    .form-message.is-error,.table-message.is-error{color:#a42d26}
    .inventory-toolbar{padding:28px}
    .toolbar-actions{justify-content:flex-end}
    .product-name{display:flex;gap:14px;align-items:center}
    .product-name img{object-fit:cover;background:var(--soft)}
    .description{max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .inventory-table{min-width:760px}
    .empty-row{text-align:center;padding:24px;color:var(--mute)}
    .table-message{padding:0 28px 20px}
    .btn{border:1px solid var(--line);padding:12px 18px;cursor:pointer;background:#fff;color:var(--ink)}
    .btn.gold{background:var(--gold);border-color:var(--gold);color:#fff}
    .btn.secondary{margin-left:10px}
    .btn:disabled{opacity:.55;cursor:not-allowed}
    @media(max-width:900px){
      .page{padding:40px 5%}
      .head h1{font-size:clamp(48px,8vw,64px)}
    }
    @media(max-width:700px){
      .page{padding:30px 4%}
      .head{align-items:flex-start;flex-direction:column;gap:8px}
      .head h1{font-size:clamp(42px,12vw,58px)}
      .head p{margin:0;text-align:left;font-size:16px}
      .stats{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
      .stat{min-width:0;padding:16px 12px;gap:10px}
      .stat b{font-size:17px}
      .stat small{overflow-wrap:anywhere}
      .create-product{padding:20px}
      .section-heading{align-items:flex-start}
      .section-heading h2{font-size:25px}
      .form-grid{grid-template-columns:1fr}
      .form-grid .wide{grid-column:auto}
      .edit-form{grid-template-columns:1fr}
      .edit-actions{grid-column:auto;flex-wrap:wrap}
      .inventory-toolbar,.toolbar-actions{align-items:stretch;flex-direction:column}
      .inventory-toolbar{padding:20px}
      .inventory-toolbar h2{font-size:25px}
      .toolbar-actions input{box-sizing:border-box;width:100%!important}
      .form-actions{flex-wrap:wrap}
      .form-actions .btn{flex:1}
    }
  `]
})
export class InventoryComponent {
  private readonly api = inject(ApiService);
  readonly productos = signal<Producto[]>([]);
  readonly categoriasDisponibles = signal<CategoriaApi[]>([]);
  readonly formularioVisible = signal(false);
  readonly guardando = signal(false);
  readonly guardandoEdicion = signal(false);
  readonly eliminandoProducto = signal<string | null>(null);
  readonly cargando = signal(true);
  readonly cargandoCategorias = signal(true);
  readonly errorCarga = signal('');
  readonly errorCategorias = signal('');
  readonly mensaje = signal('');
  readonly mensajeEsError = signal(false);
  readonly productoEditando = signal<string | null>(null);
  readonly mensajeEdicion = signal('');
  readonly mensajeEdicionEsError = signal(false);
  q = signal('');
  sort = signal<{ k: 'precio' | 'peso' | null; dir: number }>({ k: null, dir: 1 });
  nuevoProducto: NuevoProducto = this.productoVacio();
  edicionProducto: Pick<NuevoProducto, 'precio' | 'stock'> = { precio: 0, stock: 0 };

  totalPiezas = computed(() => this.productos().reduce((s, p) => s + p.stock, 0));
  bajos = computed(() => this.productos().filter(p => p.stock <= 3));
  categorias = computed(() => [...new Set(this.productos().map(p => p.categoria))]);
  valor = computed(() => this.productos().reduce((s, p) => s + p.precio * p.stock, 0));
  lista = computed(() => {
    const t = this.q().toLowerCase(), { k, dir } = this.sort();
    const r = this.productos().filter(p => (p.nombre + p.idProducto + p.categoria).toLowerCase().includes(t));
    return k ? r.sort((a, b) => (a[k] - b[k]) * dir) : r;
  });

  constructor() {
    this.cargarProductos();
    this.cargarCategorias();
  }

  cargarCategorias(): void {
    this.cargandoCategorias.set(true);
    this.errorCategorias.set('');
    this.api.categorias().subscribe({
      next: categorias => {
        this.categoriasDisponibles.set(categorias);
        this.cargandoCategorias.set(false);
      },
      error: error => {
        this.errorCategorias.set(mensajeErrorApi(error, 'No se pudieron cargar las categorías.'));
        this.cargandoCategorias.set(false);
      }
    });
  }

  ordenar(k: 'precio' | 'peso'): void {
    const s = this.sort();
    this.sort.set({ k, dir: s.k === k ? -s.dir : 1 });
  }

  textoVacio(valor: unknown): boolean {
    return typeof valor !== 'string' || !valor.trim();
  }

  nuevo(): void {
    this.formularioVisible.update(visible => !visible);
    this.mensaje.set('');
    this.mensajeEsError.set(false);
  }

  guardar(form: NgForm): void {
    if (this.guardando()) return;

    const nombre = typeof this.nuevoProducto.nombre === 'string'
      ? this.nuevoProducto.nombre.trim()
      : '';
    const descripcion = typeof this.nuevoProducto.descripcion === 'string'
      ? this.nuevoProducto.descripcion.trim()
      : '';
    const material = typeof this.nuevoProducto.material === 'string'
      ? this.nuevoProducto.material.trim()
      : '';

    if (!nombre) {
      form.controls['nombre']?.setErrors({ required: true });
    }
    if (!material) {
      form.controls['material']?.setErrors({ required: true });
    }
    if (!descripcion) {
      form.controls['descripcion']?.setErrors({ required: true });
    }

    if (!Number.isInteger(this.nuevoProducto.id_categoria) || this.nuevoProducto.id_categoria <= 0) {
      this.mensaje.set('Selecciona una categoría válida.');
      this.mensajeEsError.set(true);
      form.control.markAllAsTouched();
      return;
    }
    if (typeof this.nuevoProducto.precio !== 'number' || !Number.isFinite(this.nuevoProducto.precio)
      || this.nuevoProducto.precio <= 200) {
      form.controls['precio']?.setErrors({ min: true });
      this.mensaje.set('El precio debe ser mayor a 200.');
      this.mensajeEsError.set(true);
      form.control.markAllAsTouched();
      return;
    }
    if (typeof this.nuevoProducto.peso !== 'number' || !Number.isFinite(this.nuevoProducto.peso)
      || this.nuevoProducto.peso <= 0) {
      form.controls['peso']?.setErrors({ min: true });
      this.mensaje.set('El peso debe ser mayor que cero.');
      this.mensajeEsError.set(true);
      form.control.markAllAsTouched();
      return;
    }
    if (!Number.isInteger(this.nuevoProducto.stock) || this.nuevoProducto.stock < 1) {
      form.controls['stock']?.setErrors({ min: true });
      this.mensaje.set('Las existencias deben ser un número entero mayor que cero.');
      this.mensajeEsError.set(true);
      form.control.markAllAsTouched();
      return;
    }
    if (!form.valid || this.guardando()) {
      form.control.markAllAsTouched();
      return;
    }

    if (!nombre || !descripcion || !material) {
      this.mensaje.set('Completa el nombre, la descripción y el material del producto.');
      this.mensajeEsError.set(true);
      return;
    }

    this.guardando.set(true);
    this.mensaje.set('');
    this.api.crearProducto({
      ...this.nuevoProducto,
      nombre,
      descripcion,
      material,
      imagen: typeof this.nuevoProducto.imagen === 'string'
        ? this.nuevoProducto.imagen.trim()
        : ''
    }).subscribe({
      next: response => {
        this.mensaje.set(response.mensaje);
        this.mensajeEsError.set(false);
        this.guardando.set(false);
        this.nuevoProducto = this.productoVacio();
        form.resetForm(this.nuevoProducto);
        this.cargarProductos();
      },
      error: error => {
        this.mensaje.set(mensajeErrorApi(error, 'No se pudo crear el producto.'));
        this.mensajeEsError.set(true);
        this.guardando.set(false);
      }
    });
  }

  editar(producto: Producto): void {
    if (this.guardandoEdicion() || this.eliminandoProducto() !== null) return;
    this.productoEditando.set(producto.idProducto);
    this.edicionProducto = { precio: producto.precio, stock: producto.stock };
    this.mensajeEdicion.set('');
    this.mensajeEdicionEsError.set(false);
  }

  eliminar(producto: Producto): void {
    if (this.guardandoEdicion() || this.eliminandoProducto() !== null) return;
    if (!window.confirm(`¿Eliminar el producto "${producto.nombre}"?`)) return;

    this.eliminandoProducto.set(producto.idProducto);
    this.mensajeEdicion.set('');
    this.mensajeEdicionEsError.set(false);
    this.api.eliminarProducto(producto.idProducto).subscribe({
      next: response => {
        this.eliminandoProducto.set(null);
        this.mensajeEdicion.set(response.mensaje);
        this.mensajeEdicionEsError.set(false);
        this.cargarProductos();
      },
      error: error => {
        this.eliminandoProducto.set(null);
        this.mensajeEdicion.set(mensajeErrorApi(error, 'No se pudo eliminar el producto.'));
        this.mensajeEdicionEsError.set(true);
      }
    });
  }

  cancelarEdicion(): void {
    if (this.guardandoEdicion()) return;
    this.productoEditando.set(null);
    this.mensajeEdicion.set('');
    this.mensajeEdicionEsError.set(false);
  }

  guardarEdicion(producto: Producto, form: NgForm): void {
    if (this.guardandoEdicion()) return;
    const { precio, stock } = this.edicionProducto;

    if (typeof precio !== 'number' || !Number.isFinite(precio) || precio <= 0) {
      form.controls['precio']?.setErrors({ min: true });
      this.mensajeEdicion.set('El precio debe ser un número mayor que cero.');
      this.mensajeEdicionEsError.set(true);
      form.control.markAllAsTouched();
      return;
    }
    if (typeof stock !== 'number' || !Number.isInteger(stock) || stock < 0) {
      form.controls['stock']?.setErrors({ min: true });
      this.mensajeEdicion.set('Las existencias deben ser un número entero igual o mayor que cero.');
      this.mensajeEdicionEsError.set(true);
      form.control.markAllAsTouched();
      return;
    }
    if (!form.valid) {
      form.control.markAllAsTouched();
      return;
    }

    this.guardandoEdicion.set(true);
    this.mensajeEdicion.set('');
    this.api.actualizarProducto(producto.idProducto, { precio, stock }).subscribe({
      next: response => {
        this.guardandoEdicion.set(false);
        this.productoEditando.set(null);
        this.mensajeEdicion.set(response.mensaje);
        this.mensajeEdicionEsError.set(false);
        this.cargarProductos();
      },
      error: error => {
        this.guardandoEdicion.set(false);
        this.mensajeEdicion.set(mensajeErrorApi(error, 'No se pudo actualizar el producto.'));
        this.mensajeEdicionEsError.set(true);
      }
    });
  }

  cargarProductos(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.api.productos().subscribe({
      next: productos => {
        this.productos.set(productos);
        this.cargando.set(false);
      },
      error: error => {
        this.errorCarga.set(mensajeErrorApi(error, 'No se pudo cargar el inventario.'));
        this.cargando.set(false);
      }
    });
  }

  private productoVacio(): NuevoProducto {
    return {
      id_categoria: 0,
      nombre: '',
      descripcion: '',
      precio: 0,
      peso: 0,
      material: '',
      kilates: null,
      stock: 0,
      imagen: ''
    };
  }
}
