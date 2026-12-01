import { Component, inject, signal, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ApiService, DireccionApi, Envio, EstadoEnvio, mensajeErrorApi } from '../core/api.service';

@Component({
  selector: 'app-shipments', standalone: true, imports: [DatePipe],
  template: `
  <div class="page">
    <div class="head"><div><div class="eyebrow">Logística Aurum</div><h1>Estado de pedidos</h1></div>
      <p>Da seguimiento a cada pieza desde nuestra colección hasta su destino.</p></div>
    <div class="tabs">
      <button [class.on]="tab()==='transito'" (click)="tab.set('transito')">En tránsito <i>{{transito().length}}</i></button>
      <button [class.on]="tab()==='entregados'" (click)="tab.set('entregados')">Entregados <i>{{entregados().length}}</i></button></div>
    @if (errorCarga()) { <p class="state is-error" role="alert">{{errorCarga()}}</p> }
    @for (e of lista(); track e.idEnvio) {
      <div class="card row">
        <div class="side"><div class="circ">⛟</div><small class="id">{{e.idEnvio}}</small></div>
        <div class="mid">
          <span class="eyebrow">Pedido {{e.idPedido}} · {{e.paqueteria}}</span>
          <h3 class="serif">{{e.producto}}</h3>
          <small style="color:var(--mute)">Dirección {{e.idDireccion}} · Guía {{e.guia}}</small>
          <div class="steps">@for (s of pasos; track s.k; let i = $index) {
            <div [class.done]="i <= idx(e.estado)"><span class="dot"></span><small>{{s.l}}</small></div>}</div>
        </div>
        <div class="right">
          <span class="badge">{{label(e.estado)}}</span>
          <div class="kv"><small>Fecha de envío</small><span>{{e.fechaEnvio | date:'d MMM y'}}</span></div>
          <div class="kv"><small>ID dirección</small><span>{{e.idDireccion}}</span></div>
          <button class="btn" (click)="verDetalles(e)">👁 Ver detalles</button>
        </div>
      </div>}
    @if (!lista().length && !errorCarga()) { <div class="state">Sin pedidos en esta sección.</div> }
    @if (detalleSeleccionado(); as envio) {
      <section class="card shipment-details" role="dialog" aria-modal="true" aria-labelledby="shipment-details-title">
        <div class="section-heading">
          <div><p class="eyebrow">Pedido {{envio.idPedido}}</p><h2 id="shipment-details-title">Detalle del envío</h2></div>
          <button class="btn" type="button" (click)="cerrarDetalles()">Cerrar</button>
        </div>
        @if (cargandoDetalle()) {
          <p role="status">Cargando dirección del cliente…</p>
        } @else if (errorDetalle()) {
          <p class="detail-error" role="alert">{{errorDetalle()}}</p>
        } @else if (direccionDetalle(); as direccion) {
          <div class="detail-grid">
            <div><small>Estado del envío</small><strong>{{label(envio.estado)}}</strong></div>
            <div><small>Paquetería</small><strong>{{envio.paqueteria}}</strong></div>
            <div><small>Guía</small><strong>{{envio.guia}}</strong></div>
            <div><small>Dirección del cliente</small>
              <strong>{{direccion.calle}} {{direccion.numero}}, {{direccion.colonia}}, {{direccion.cp}}, {{direccion.ciudad}}, {{direccion.estado}}</strong>
            </div>
            @if (direccion.referencias) {
              <div><small>Referencias</small><strong>{{direccion.referencias}}</strong></div>
            }
          </div>
        }
      </section>
    }
  </div>`,
  styles: [`
    .tabs i{background:var(--sel);border-radius:50%;padding:3px 8px;font-size:11px;font-style:normal;margin-left:8px}
    .row{display:grid;grid-template-columns:138px 1fr 270px;margin-top:16px}
    .side{background:var(--soft);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px}
    .circ{width:62px;height:62px;border:1px solid var(--gold);border-radius:50%;display:grid;place-items:center;color:var(--gold);font-size:24px}
    .mid{padding:40px 44px} .mid h3{font:400 32px 'Cormorant Garamond',serif;margin:6px 0}
    .steps{display:flex;justify-content:space-between;margin-top:28px}
    .steps div{flex:1;position:relative;font-size:9px;color:var(--mute);text-transform:uppercase}
    .steps div:not(:last-child)::after{content:'';position:absolute;top:5px;left:14px;right:0;height:1px;background:var(--line)}
    .steps div.done:not(:last-child)::after{background:var(--gold)}
    .dot{display:block;width:10px;height:10px;border-radius:50%;border:1px solid var(--line);background:#fff;margin-bottom:8px;position:relative;z-index:1}
    .done .dot{background:var(--gold);border-color:var(--gold)}
    .right{border-left:1px solid var(--line);padding:32px;display:flex;flex-direction:column;gap:14px}
    .badge{align-self:flex-start;background:var(--sel);padding:8px 14px;border-radius:20px;font-size:10px;letter-spacing:.1em;text-transform:uppercase}
    .kv{display:flex;justify-content:space-between;font-size:13px} .kv small{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold)}
    .shipment-details{margin-top:24px;padding:28px}
    .section-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;margin-bottom:20px}
    .section-heading h2{margin:4px 0;font:400 30px 'Cormorant Garamond',serif}
    .detail-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
    .detail-grid div{display:flex;flex-direction:column;gap:6px}
    .detail-grid small{color:var(--gold);font-size:10px;letter-spacing:.1em;text-transform:uppercase}
    .detail-grid strong{font-size:14px;font-weight:400}
    .detail-error,.state.is-error{color:#a42d26}
    @media(max-width:900px){
      .page{padding:40px 5%}
      .head h1{font-size:clamp(48px,8vw,64px)}
      .row{grid-template-columns:1fr}
      .side{flex-direction:row;justify-content:flex-start;padding:18px 24px}
      .right{border-left:0;border-top:1px solid var(--line)}
    }
    @media(max-width:700px){
      .page{padding:30px 4%}
      .head{align-items:flex-start;flex-direction:column;gap:8px}
      .head h1{font-size:clamp(38px,11vw,56px)}
      .head p{margin:0;text-align:left;font-size:16px}
      .tabs button{padding:16px 10px;font-size:12px}
      .mid{padding:24px 20px}
      .mid h3{font-size:26px}
      .steps{gap:6px;overflow-x:auto;padding-bottom:8px}
      .steps div{flex:0 0 76px}
      .right{padding:22px 20px}
      .kv{gap:12px;flex-wrap:wrap}
      .kv span{text-align:right}
      .detail-grid{grid-template-columns:1fr}
      .shipment-details{padding:20px}
      .section-heading h2{font-size:25px}
    }
  `]
})
export class ShipmentsComponent {
  private api = inject(ApiService);
  tab = signal<'transito'|'entregados'>('transito'); envios = signal<Envio[]>([]);
  errorCarga = signal('');
  detalleSeleccionado = signal<Envio | null>(null);
  direccionDetalle = signal<DireccionApi | null>(null);
  cargandoDetalle = signal(false);
  errorDetalle = signal('');
  pasos: { k: EstadoEnvio; l: string }[] = [{ k: 'PEDIDO_CONFIRMADO', l: 'Pedido confirmado' }, { k: 'PROCESANDO', l: 'En bodega' },
    { k: 'EN_TRANSITO', l: 'En tránsito' }, { k: 'EN_REPARTO', l: 'En reparto' }, { k: 'ENTREGADO', l: 'Entregado' }];
  transito = computed(() => this.envios().filter(e => e.estado !== 'ENTREGADO'));
  entregados = computed(() => this.envios().filter(e => e.estado === 'ENTREGADO'));
  lista = computed(() => this.tab() === 'transito' ? this.transito() : this.entregados());
  idx = (s: EstadoEnvio) => this.pasos.findIndex(p => p.k === s);
  label = (s: EstadoEnvio) => s.replaceAll('_', ' ').toLowerCase();

  constructor() {
    this.api.envios().subscribe({
      next: envios => this.envios.set(envios),
      error: error => this.errorCarga.set(
        mensajeErrorApi(error, 'No se pudieron cargar los envíos.')
      )
    });
  }

  verDetalles(envio: Envio): void {
    this.detalleSeleccionado.set(envio);
    this.direccionDetalle.set(null);
    this.errorDetalle.set('');
    this.cargandoDetalle.set(true);
    this.api.direccion(Number(envio.idDireccion)).subscribe({
      next: direccion => {
        this.direccionDetalle.set(direccion);
        this.cargandoDetalle.set(false);
      },
      error: error => {
        this.errorDetalle.set(mensajeErrorApi(error, 'No se pudo cargar la dirección del cliente.'));
        this.cargandoDetalle.set(false);
      }
    });
  }

  cerrarDetalles(): void {
    this.detalleSeleccionado.set(null);
    this.direccionDetalle.set(null);
    this.errorDetalle.set('');
  }
}
