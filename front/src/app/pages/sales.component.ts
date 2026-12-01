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
      <div class="card stat"><span class="ico">▥</span><div><span class="eyebrow">Ventas de hoy</span><b>{{totalHoy() | currency:'MXN':'symbol-narrow':'1.0-0'}} MXN</b><small>{{hoy().length}} pedidos registrados</small></div></div>
      <div class="card stat"><span class="ico">▢</span><div><span class="eyebrow">Transacciones</span><b>{{transacciones()}}</b><small>Total registradas</small></div></div>
      <div class="card stat"><span class="ico">☺</span><div><span class="eyebrow">Nuevos clientes</span><b>{{clientes()}}</b><small>Clientes únicos</small></div></div>
    </div>
    <div class="card">
      <div style="display:flex;justify-content:space-between;align-items:center;padding:28px">
        <div><h2 class="serif" style="margin:0;font-weight:400;font-size:30px">Detalle de pedidos</h2>
          <span class="eyebrow" style="color:var(--mute)">Últimos movimientos registrados</span></div>
      </div>
      @if (errorCarga()) {
        <p role="alert" style="padding:0 28px 20px;color:#a42d26">{{errorCarga()}}</p>
      }
      <div class="tbl-wrap"><table>
        <tr><th>ID detalle</th><th>ID pedido</th><th>ID producto</th><th>Cliente</th><th>Fecha</th><th>Precio total</th><th>Tipo de pago</th></tr>
        @for (v of ventas(); track v.idDetalle) {
          <tr><td class="id">{{v.idDetalle}}</td><td>{{v.idPedido}}</td><td>{{v.idProducto}}</td><td><b>{{v.cliente}}</b></td>
            <td>{{v.fecha | date:'d MMM · HH:mm'}}</td><td><b>{{v.precioTotal | currency:'MXN':'symbol-narrow':'1.0-0'}}</b></td>
            <td><span class="pill">{{v.tipoPago}}</span></td></tr>}
      </table></div>
    </div>
  </div>`
})
export class SalesComponent {
  private api = inject(ApiService);
  ventas = signal<DetalleVenta[]>([]);
  errorCarga = signal('');
  hoy = computed(() => this.ventas().filter(v => new Date(v.fecha).toDateString() === new Date().toDateString()));
  totalHoy = computed(() => this.hoy().reduce((s, v) => s + v.precioTotal, 0));
  clientes = computed(() => new Set(this.hoy().map(v => v.cliente)).size);
  transacciones = computed(() => new Set(this.ventas().map(venta => venta.idPedido)).size);

  constructor() {
    this.api.ventas().subscribe({
      next: ventas => this.ventas.set(ventas),
      error: error => this.errorCarga.set(
        mensajeErrorApi(error, 'No se pudieron cargar las ventas.')
      )
    });
  }
}
