import { Component, inject, signal, computed } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ApiService, DetalleVenta, mensajeErrorApi } from '../core/api.service';

@Component({
  selector: 'app-sales', standalone: true, imports: [CurrencyPipe, DatePipe],
  template: `
  <div class="page">
    <div class="head"><div><div class="eyebrow">Actividad comercial</div><h1>Ventas</h1></div>
      <p>Revisa el desempeño diario y el detalle de cada transacción registrada.</p></div>
    <div class="stats">
      <div class="card stat"><span class="ico">▥</span><div><span class="eyebrow">Ventas de hoy</span><b>{{totalHoy() | currency:'MXN':'symbol-narrow':'1.0-0'}} MXN</b><small>{{pedidosHoy()}} pedidos registrados</small></div></div>
      <div class="card stat"><span class="ico">▢</span><div><span class="eyebrow">Transacciones</span><b>{{transacciones()}}</b><small>Total registradas</small></div></div>
      <div class="card stat"><span class="ico">☺</span><div><span class="eyebrow">Nuevos clientes</span><b>{{clientes()}}</b><small>Clientes únicos</small></div></div>
    </div>
    <div class="card">
      <div class="sales-heading">
        <div><h2 class="serif" style="margin:0;font-weight:400;font-size:30px">Detalle de pedidos</h2>
          <span class="eyebrow" style="color:var(--mute)">Últimos movimientos registrados</span></div>
        <button class="refresh" type="button" (click)="cargarVentas()" [disabled]="cargando()">
          {{cargando() ? 'Actualizando…' : 'Actualizar'}}
        </button>
      </div>
      @if (errorCarga()) {
        <p role="alert" style="padding:0 28px 20px;color:#a42d26">{{errorCarga()}}
          <button type="button" class="retry" (click)="cargarVentas()">Reintentar</button>
        </p>
      }
      @if (!cargando() && advertencias().length) {
        <div class="warnings" role="status">
          <strong>Algunos datos no están disponibles:</strong>
          <ul>@for (advertencia of advertencias(); track advertencia) {
            <li>{{advertencia}}</li>
          }</ul>
        </div>
      }
      @if (cargando()) {
        <p role="status" style="padding:0 28px 20px">{{ventas().length ? 'Actualizando ventas…' : 'Cargando ventas…'}}</p>
      } @else if (!errorCarga()) {
        <div class="tbl-wrap"><table class="sales-table">
          <tr><th>Pedido</th><th>Producto</th><th>Cantidad</th><th>Cliente</th><th>Fecha</th><th>Total</th></tr>
          @for (v of ventas(); track v.idPedido) {
            <tr><td class="id">{{v.idPedido}}</td><td>
                @for (producto of v.productos; track producto.idProducto) {
                  <b>{{producto.nombreProducto}}</b><small class="product-id">ID {{producto.idProducto}} · {{producto.cantidad}} pza(s)</small>
                } @empty {
                  <b>Detalles no disponibles</b>
                }
              </td>
              <td>{{v.cantidad || '—'}}</td><td><b>{{v.cliente}}</b></td>
              <td>{{v.fecha ? (v.fecha | date:'d MMM y · HH:mm') : 'No disponible'}}</td>
              <td><b>{{v.precioTotal | currency:'MXN':'symbol-narrow':'1.0-0'}}</b></td></tr>
          } @empty {
            <tr><td colspan="6" class="empty">
              {{advertencias().length ? 'No se pudieron recuperar los registros; revisa los avisos.' : 'Todavía no hay ventas registradas.'}}
            </td></tr>
          }
        </table></div>
      }
    </div>
  </div>`,
  styles: [`
    .sales-heading{display:flex;justify-content:space-between;align-items:center;padding:28px}
    .sales-table{min-width:760px}
    .refresh{border:1px solid var(--line);background:#fff;padding:10px 16px;cursor:pointer}
    .refresh:disabled{opacity:.55;cursor:not-allowed}
    .retry{margin-left:10px;padding:8px 12px;border:1px solid var(--line);background:#fff;cursor:pointer}
    .empty{text-align:center;padding:24px;color:var(--mute)}
    .product-id{display:block;color:var(--mute);font-size:11px;margin-top:3px}
    .warnings{margin:0 28px 20px;padding:12px 16px;border-left:3px solid #bd8d43;background:#fcf8ef;color:#70501f;font-size:12px}
    .warnings ul{margin:6px 0 0;padding-left:18px}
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
      .stat b{font-size:16px;overflow-wrap:anywhere}
      .stat small{overflow-wrap:anywhere}
      .sales-heading{padding:20px}
      .sales-heading h2{font-size:25px!important}
    }
    @media(max-width:420px){
      .stats{grid-template-columns:1fr}
    }
  `]
})
export class SalesComponent {
  private api = inject(ApiService);
  ventas = signal<DetalleVenta[]>([]);
  advertencias = signal<string[]>([]);
  cargando = signal(true);
  errorCarga = signal('');
  hoy = computed(() => this.ventas().filter(v =>
    v.fecha && new Date(v.fecha).toDateString() === new Date().toDateString()
  ));
  totalHoy = computed(() => this.hoy().reduce((s, v) => s + v.precioTotal, 0));
  clientes = computed(() => new Set(this.hoy().map(v => v.cliente)).size);
  pedidosHoy = computed(() => new Set(this.hoy().map(venta => venta.idPedido)).size);
  transacciones = computed(() => new Set(this.ventas().map(venta => venta.idPedido)).size);

  constructor() {
    this.cargarVentas();
  }

  cargarVentas(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.advertencias.set([]);
    this.api.ventas().subscribe({
      next: resultado => {
        this.ventas.set(resultado.ventas);
        this.advertencias.set(resultado.advertencias);
        this.cargando.set(false);
      },
      error: error => {
        this.errorCarga.set(mensajeErrorApi(error, 'No se pudieron cargar las ventas.'));
        this.cargando.set(false);
      }
    });
  }
}
