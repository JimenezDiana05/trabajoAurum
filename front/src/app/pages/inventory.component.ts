import { Component, inject, signal, computed } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ApiService, Producto } from '../core/api.service';

@Component({
  selector: 'app-inventory', standalone: true, imports: [CurrencyPipe],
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
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;padding:28px">
        <div><h2 class="serif" style="margin:0;font-weight:400;font-size:30px">Inventario de productos</h2>
          <span class="eyebrow" style="color:var(--mute)">{{lista().length}} referencias visibles</span></div>
        <div style="display:flex;gap:10px">
          <input placeholder="Buscar producto" (input)="q.set($any($event.target).value)" style="padding:14px 18px;border:1px solid var(--line);width:260px">
          <button class="btn gold" (click)="nuevo()">+</button></div>
      </div>
      <div class="tbl-wrap"><table>
        <tr><th>ID producto</th><th>Nombre</th><th>Categoría</th><th>Descripción</th>
          <th>Precio <a (click)="ordenar('precio')">↕</a></th><th>Peso <a (click)="ordenar('peso')">↕</a></th><th>Material</th></tr>
        @for (p of lista(); track p.idProducto) {
          <tr><td class="id">{{p.idProducto}}</td>
            <td style="display:flex;gap:14px;align-items:center"><img [src]="p.imagen" width="44" height="44" style="object-fit:cover;background:var(--soft)"><b>{{p.nombre}}</b></td>
            <td>{{p.categoria}}</td><td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{p.descripcion}}</td>
            <td>{{p.precio | currency:'MXN':'symbol-narrow':'1.0-0'}}</td><td>{{p.peso}} g</td><td>{{p.material}}</td></tr>}
      </table></div>
    </div>
  </div>`,
  styles: [`a{cursor:pointer;color:var(--gold)}`]
})
export class InventoryComponent {
  private api = inject(ApiService);
  productos = signal<Producto[]>([]); q = signal(''); sort = signal<{k:'precio'|'peso'|null; dir:number}>({ k: null, dir: 1 });
  totalPiezas = computed(() => this.productos().reduce((s, p) => s + p.stock, 0));
  bajos = computed(() => this.productos().filter(p => p.stock <= 3));
  categorias = computed(() => [...new Set(this.productos().map(p => p.categoria))]);
  valor = computed(() => this.productos().reduce((s, p) => s + p.precio * p.stock, 0));
  lista = computed(() => {
    const t = this.q().toLowerCase(), { k, dir } = this.sort();
    const r = this.productos().filter(p => (p.nombre + p.idProducto + p.categoria).toLowerCase().includes(t));
    return k ? r.sort((a, b) => (a[k] - b[k]) * dir) : r;
  });
  constructor() { this.api.productos().subscribe(d => this.productos.set(d)); }
  ordenar(k: 'precio'|'peso') { const s = this.sort(); this.sort.set({ k, dir: s.k === k ? -s.dir : 1 }); }
  nuevo() { /* TODO: abrir modal/formulario y llamar this.api.crearProducto(...) */ }
}
