import { Component, inject, signal, computed } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { ApiService, Producto } from '../core/api.service';

@Component({
  selector: 'app-home', standalone: true, imports: [CurrencyPipe],
  template: `
  <section class="hero"><div class="eyebrow">Colección Aurum</div>
    <h1 class="serif">Joyas que<br>permanecen.</h1>
    <p class="serif">Piezas elegidas para acompañar historias que merecen ser recordadas.</p></section>
  <div class="bar">
    <div class="cats">@for (c of cats(); track c) {
      <button [class.on]="cat()===c" (click)="cat.set(c)">{{c}}</button>}</div>
    <select (change)="orden.set($any($event.target).value)">
      <option value="asc">Precio menor a mayor</option><option value="desc">Precio mayor a menor</option></select>
  </div>
  <div class="page" style="padding-top:32px">
    <div style="display:flex;justify-content:space-between;margin-bottom:20px">
      <span class="eyebrow" style="color:var(--mute)">{{lista().length}} piezas</span>
      <span class="eyebrow" style="color:var(--mute)">Selección disponible</span></div>
    @if (cargando()) {
      <div class="state" role="status">Cargando productos…</div>
    } @else if (error()) {
      <div class="state is-error" role="alert">No se pudo cargar el catálogo.
        <button class="retry" type="button" (click)="cargarProductos()">Reintentar</button>
      </div>
    } @else if (lista().length) {
      <div class="grid">
        @for (p of lista(); track p.idProducto; let i = $index) {
          <article>
            <div class="img" [style.background-image]="'url('+p.imagen+')'">
              <span class="n">{{ (i+1).toString().padStart(2,'0') }}</span>
              <button class="fav" (click)="toggleFav(p.idProducto)">{{ favs().has(p.idProducto) ? '♥' : '♡' }}</button></div>
            <h3 class="serif">{{p.nombre}}</h3>
            <span>{{p.precio | currency:'MXN':'symbol-narrow':'1.0-0'}}</span>
          </article>}
      </div>
    } @else {
      <div class="state">No hay productos para mostrar.</div>
    }
  </div>`,
  styles: [`
    .hero{padding:80px 60px;background:var(--soft)} .hero h1{font:400 88px/.95 'Cormorant Garamond',serif;margin:16px 0}
    .hero p{color:var(--mute);font-size:20px;margin:0}
    .bar{display:flex;justify-content:space-between;align-items:center;padding:32px 60px;border-bottom:1px solid var(--line)}
    .cats button{background:none;border:0;padding:8px 18px 12px;letter-spacing:.15em;font-size:11px;text-transform:uppercase;cursor:pointer;border-bottom:1px solid transparent}
    .cats button.on{border-bottom-color:var(--gold);color:var(--gold)}
    select{padding:16px 20px;border:1px solid var(--line);background:#fff;font:12px 'DM Sans'}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:28px}
    .img{aspect-ratio:1;background:var(--soft) center/cover;position:relative;margin-bottom:14px}
    .n{position:absolute;top:12px;left:14px;color:#fff;font:12px 'JetBrains Mono'}
    .fav{position:absolute;top:12px;right:12px;width:44px;height:44px;border-radius:50%;border:0;background:#fff;font-size:20px;cursor:pointer}
    .state.is-error{color:#a42d26}
    .retry{margin-left:12px;padding:10px 16px;border:1px solid var(--line);background:#fff;cursor:pointer}
    h3{font-size:24px;font-weight:500;margin:0 0 4px}
    @media(max-width:900px){
      .hero{padding:56px 5%}
      .hero h1{font-size:clamp(54px,10vw,76px)}
      .hero p{font-size:18px}
      .bar{gap:16px;padding:24px 5%}
      .cats{display:flex;min-width:0;overflow-x:auto}
      .cats button{flex:0 0 auto}
    }
    @media(max-width:600px){
      .hero{padding:42px 5%}
      .hero h1{font-size:clamp(48px,14vw,64px)}
      .hero p{font-size:16px}
      .bar{align-items:stretch;flex-direction:column;padding:18px 4%}
      .cats{max-width:100%}
      select{width:100%;box-sizing:border-box}
      .grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:20px}
    }
  `]
})
export class HomeComponent {
  private api = inject(ApiService);
  cats = computed(() => ['Todos', ...new Set(this.productos().map(p => p.categoria))]);
  cat = signal('Todos'); orden = signal<'asc'|'desc'>('asc');
  productos = signal<Producto[]>([]); cargando = signal(true); error = signal(false);
  favs = signal(new Set<string>());
  lista = computed(() => this.productos()
    .filter(p => this.cat() === 'Todos' || p.categoria.toLocaleLowerCase('es') === this.cat().toLocaleLowerCase('es'))
    .sort((a, b) => this.orden() === 'asc' ? a.precio - b.precio : b.precio - a.precio));

  constructor() {
    this.cargarProductos();
  }

  cargarProductos(): void {
    this.cargando.set(true);
    this.error.set(false);
    this.api.productos().subscribe({
      next: productos => {
        this.productos.set(productos);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set(true);
        this.cargando.set(false);
      }
    });
  }
  toggleFav(id: string) { const s = new Set(this.favs()); s.has(id) ? s.delete(id) : s.add(id); this.favs.set(s); }
}
