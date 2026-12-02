import { ChangeDetectorRef, Component, inject, signal, computed } from '@angular/core';
import { DatePipe, DOCUMENT } from '@angular/common';
import { ApiService, ClienteApi, DireccionApi, Envio, EstadoEnvio, mensajeErrorApi } from '../core/api.service';

@Component({
  selector: 'app-shipments', standalone: true, imports: [DatePipe],
  template: `
  <div class="page">
    <div class="head"><div><div class="eyebrow">Logística Aurum</div><h1>Estado de pedidos</h1></div>
      <p>Da seguimiento a cada pieza desde nuestra colección hasta su destino.</p></div>
    <div class="tabs">
      <button [class.on]="tab()==='transito'" (click)="tab.set('transito')">En curso <i>{{transito().length}}</i></button>
      <button [class.on]="tab()==='entregados'" (click)="tab.set('entregados')">Entregados <i>{{entregados().length}}</i></button>
      <button class="refresh" type="button" (click)="cargarEnvios()" [disabled]="cargando()">Actualizar</button>
    </div>
    @if (cargando()) {
      <div class="state" role="status">Cargando pedidos y envíos…</div>
    } @else if (errorCarga()) {
      <div class="state is-error" role="alert">{{errorCarga()}}
        <button class="btn" type="button" (click)="cargarEnvios()">Reintentar</button>
      </div>
    } @else {
      @if (advertencias().length) {
        <div class="state is-warning" role="status">
          <strong>Algunos datos no están disponibles:</strong>
          <ul>@for (advertencia of advertencias(); track advertencia) {
            <li>{{advertencia}}</li>
          }</ul>
        </div>
      }
      @if (lista().length) {
      @if (mensajeEstado()) { <p class="state is-success" role="status">{{mensajeEstado()}}</p> }
      @if (errorEstado()) { <p class="state is-error" role="alert">{{errorEstado()}}</p> }
      @for (e of lista(); track e.idEnvio) {
      <div class="card row">
        <div class="side"><div class="circ">⛟</div><small class="id">{{e.tieneEnvio ? e.idEnvio : 'Pendiente'}}</small></div>
        <div class="mid">
          <span class="eyebrow">Pedido {{e.idPedido}} · {{e.paqueteria}}</span>
          <h3 class="serif">{{e.producto}}</h3>
          <small style="color:var(--mute)">
            {{e.tieneEnvio ? 'Dirección ' + e.idDireccion : 'Sin registro de envío · Dirección ' + e.idDireccion}}
            · Guía {{e.guia}}
          </small>
          <div class="steps">@for (s of pasos; track s.k; let i = $index) {
            <div [class.done]="i <= idx(e.estado)"><span class="dot"></span><small>{{s.l}}</small></div>}</div>
        </div>
        <div class="right">
          <span class="badge">{{label(e.estado)}}</span>
          <div class="kv"><small>Fecha de envío</small><span>{{e.fechaEnvio | date:'d MMM y'}}</span></div>
          <div class="kv"><small>ID dirección</small><span>{{e.idDireccion}}</span></div>
          <label class="state-editor">Actualizar estado
            <select [value]="estadoSeleccionado()[e.idEnvio] ?? e.estado"
              [disabled]="estadoGuardando() === e.idEnvio"
              [attr.aria-label]="'Actualizar estado del pedido ' + e.idPedido"
              (change)="seleccionarEstado(e, $event)">
              @if (e.estado === 'PEDIDO_CONFIRMADO') {
                <option value="PEDIDO_CONFIRMADO">Pedido confirmado</option>
              }
              <option value="PROCESANDO">En bodega</option>
              <option value="EN_TRANSITO">En tránsito</option>
              <option value="EN_REPARTO">En reparto</option>
              <option value="ENTREGADO">Entregado</option>
            </select>
          </label>
          <button class="update-state" type="button"
            [disabled]="estadoGuardando() === e.idEnvio ||
              (estadoSeleccionado()[e.idEnvio] ?? e.estado) === e.estado"
            (click)="actualizarEstado(e)">Actualizar</button>
          @if (estadoGuardando() === e.idEnvio) { <small role="status">Guardando estado…</small> }
          <button class="btn" (click)="verDetalles(e)">👁 Ver detalles</button>
        </div>
      </div>}
      } @else {
        <div class="state">
          {{advertencias().length ? 'No se pudieron recuperar registros; revisa los avisos.' : 'Sin pedidos en esta sección.'}}
        </div>
      }
    }
    @if (detalleSeleccionado(); as envio) {
      <section id="shipment-details" class="card shipment-details" tabindex="-1"
        role="dialog" aria-modal="true" aria-labelledby="shipment-details-title">
        <div class="section-heading">
          <div><p class="eyebrow">Pedido {{envio.idPedido}}</p><h2 id="shipment-details-title">Detalle del envío</h2></div>
          <button class="btn" type="button" (click)="cerrarDetalles()">Cerrar</button>
        </div>
        @if (cargandoDetalle()) {
          <p role="status">Cargando datos del cliente y dirección…</p>
        }
        @if (errorDetalle()) {
          <p class="detail-error" role="alert">{{errorDetalle()}}</p>
        }
        <div class="detail-grid">
          @if (clienteDetalle(); as cliente) {
            <div><small>Cliente</small><strong>{{nombreCliente(cliente)}}</strong></div>
            <div><small>Teléfono</small><strong>{{cliente.telefono || 'No registrado'}}</strong></div>
          }
          <div><small>Estado del envío</small><strong>{{label(envio.estado)}}</strong></div>
          <div><small>ID del envío</small><strong>{{envio.tieneEnvio ? envio.idEnvio : 'Pendiente'}}</strong></div>
          <div><small>Paquetería</small><strong>{{envio.paqueteria}}</strong></div>
          <div><small>Guía</small><strong>{{envio.guia}}</strong></div>
          <div><small>Producto</small><strong>{{envio.producto}}</strong></div>
          <div><small>Fecha de envío</small>
            <strong>{{envio.fechaEnvio ? (envio.fechaEnvio | date:'d MMM y') : 'Pendiente'}}</strong>
          </div>
          <div><small>Fecha de entrega</small>
            <strong>{{envio.fechaEntrega ? (envio.fechaEntrega | date:'d MMM y') : 'Pendiente'}}</strong>
          </div>
          @if (direccionDetalle(); as direccion) {
            <div><small>Dirección del cliente</small>
              <strong>{{direccion.calle}} {{direccion.numero}}, {{direccion.colonia}}, {{direccion.cp}}, {{direccion.ciudad}}, {{direccion.estado}}</strong>
            </div>
            @if (direccion.referencias) {
              <div><small>Referencias</small><strong>{{direccion.referencias}}</strong></div>
            }
          }
        </div>
      </section>
    }
  </div>`,
  styles: [`
    .tabs i{background:var(--sel);border-radius:50%;padding:3px 8px;font-size:11px;font-style:normal;margin-left:8px}
    .tabs .refresh{margin-left:auto;background:#fff;border:1px solid var(--line);padding:10px 16px;cursor:pointer}
    .tabs .refresh:disabled{opacity:.55;cursor:not-allowed}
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
    .state.is-warning{margin-top:16px;border-left:3px solid #bd8d43;background:#fcf8ef;color:#70501f}
    .state.is-warning ul{margin:6px 0 0;padding-left:18px}
    .state.is-success{color:#276749}
    .state-editor{display:flex;flex-direction:column;gap:6px;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--gold)}
    .state-editor select{padding:10px;border:1px solid var(--line);background:#fff;color:var(--ink);font:13px 'DM Sans';letter-spacing:normal;text-transform:none}
    .state-editor select:disabled{opacity:.6}
    .update-state{align-self:flex-start;padding:4px 0;border:0;background:transparent;color:var(--mute);font:500 10px 'DM Sans';letter-spacing:.08em;text-transform:uppercase;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
    .update-state:disabled{opacity:.45;cursor:not-allowed}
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
  private readonly document = inject(DOCUMENT);
  private readonly changeDetector = inject(ChangeDetectorRef);
  tab = signal<'transito'|'entregados'>('transito'); envios = signal<Envio[]>([]);
  cargando = signal(true);
  errorCarga = signal('');
  advertencias = signal<string[]>([]);
  estadoGuardando = signal<string | null>(null);
  estadoSeleccionado = signal<Record<string, EstadoEnvio>>({});
  mensajeEstado = signal('');
  errorEstado = signal('');
  detalleSeleccionado = signal<Envio | null>(null);
  direccionDetalle = signal<DireccionApi | null>(null);
  clienteDetalle = signal<ClienteApi | null>(null);
  cargandoDetalle = signal(false);
  errorDetalle = signal('');
  pasos: { k: EstadoEnvio; l: string }[] = [{ k: 'PEDIDO_CONFIRMADO', l: 'Pedido confirmado' }, { k: 'PROCESANDO', l: 'En bodega' },
    { k: 'EN_TRANSITO', l: 'En tránsito' }, { k: 'EN_REPARTO', l: 'En reparto' }, { k: 'ENTREGADO', l: 'Entregado' }];
  transito = computed(() => this.envios().filter(e => e.estado !== 'ENTREGADO'));
  entregados = computed(() => this.envios().filter(e => e.estado === 'ENTREGADO'));
  lista = computed(() => this.tab() === 'transito' ? this.transito() : this.entregados());
  idx = (s: EstadoEnvio) => this.pasos.findIndex(p => p.k === s);
  label = (s: EstadoEnvio) => s.replaceAll('_', ' ').toLowerCase();
  nombreCliente = (cliente: ClienteApi) =>
    [cliente.nombre, cliente.apellido_paterno, cliente.apellido_materno].filter(Boolean).join(' ');

  constructor() {
    this.cargarEnvios();
  }

  cargarEnvios(): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.advertencias.set([]);
    this.api.enviosAdministrativos().subscribe({
      next: resultado => {
        this.envios.set(resultado.envios);
        const detalleActual = this.detalleSeleccionado();
        if (detalleActual) {
          const envioActualizado = resultado.envios.find(envio =>
            envio.idEnvio === detalleActual.idEnvio || envio.idPedido === detalleActual.idPedido
          );
          if (envioActualizado) this.detalleSeleccionado.set(envioActualizado);
        }
        this.advertencias.set(resultado.advertencias);
        this.estadoSeleccionado.set({});
        this.cargando.set(false);
      },
      error: error => {
        this.errorCarga.set(mensajeErrorApi(error, 'No se pudieron cargar los envíos.'));
        this.cargando.set(false);
      }
    });
  }

  seleccionarEstado(envio: Envio, event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) return;
    const estado = this.pasos.find(paso => paso.k === target.value)?.k;
    if (!estado) return;
    this.estadoSeleccionado.update(seleccionados => ({
      ...seleccionados,
      [envio.idEnvio]: estado
    }));
    this.errorEstado.set('');
  }

  actualizarEstado(envio: Envio): void {
    const estado = this.estadoSeleccionado()[envio.idEnvio] ?? envio.estado;
    if (estado === envio.estado) return;
    if (!this.esEstadoEditable(estado)) {
      this.errorEstado.set('Selecciona un estado válido.');
      return;
    }

    const fechaActual = this.fechaLocalActual();
    const fechas = {
      estado,
      fecha_envio: estado === 'PROCESANDO' ? null : envio.fechaEnvio ?? fechaActual,
      fecha_entrega: estado === 'ENTREGADO' ? envio.fechaEntrega ?? fechaActual : null
    };
    const solicitud = envio.tieneEnvio
      ? this.api.actualizarEnvio(envio.idEnvio, fechas)
      : this.api.crearEnvio({
        id_pedido: Number(envio.idPedido),
        id_direccion: Number(envio.idDireccion),
        ...fechas
      });

    this.estadoGuardando.set(envio.idEnvio);
    this.mensajeEstado.set('');
    this.errorEstado.set('');
    solicitud.subscribe({
      next: respuesta => {
        this.estadoGuardando.set(null);
        this.mensajeEstado.set(respuesta.mensaje);
        this.cargarEnvios();
      },
      error: error => {
        this.estadoGuardando.set(null);
        this.errorEstado.set(mensajeErrorApi(error, 'No se pudo actualizar el estado del pedido.'));
      }
    });
  }

  private esEstadoEditable(
    estado: string
  ): estado is 'PROCESANDO' | 'EN_TRANSITO' | 'EN_REPARTO' | 'ENTREGADO' {
    return estado === 'PROCESANDO' || estado === 'EN_TRANSITO'
      || estado === 'EN_REPARTO' || estado === 'ENTREGADO';
  }

  private fechaLocalActual(): string {
    const ahora = new Date();
    return new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 19);
  }

  verDetalles(envio: Envio): void {
    this.detalleSeleccionado.set(envio);
    this.direccionDetalle.set(null);
    this.clienteDetalle.set(null);
    this.errorDetalle.set('');
    this.cargandoDetalle.set(true);
    this.changeDetector.detectChanges();
    this.document.getElementById('shipment-details')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    this.api.direccion(Number(envio.idDireccion)).subscribe({
      next: direccion => {
        if (this.detalleSeleccionado()?.idEnvio !== envio.idEnvio) return;
        this.direccionDetalle.set(direccion);
        this.api.cliente(direccion.id_cliente).subscribe({
          next: cliente => {
            if (this.detalleSeleccionado()?.idEnvio !== envio.idEnvio) return;
            this.clienteDetalle.set(cliente);
            this.cargandoDetalle.set(false);
          },
          error: error => {
            if (this.detalleSeleccionado()?.idEnvio !== envio.idEnvio) return;
            this.errorDetalle.set(mensajeErrorApi(error, 'No se pudieron cargar los datos del cliente.'));
            this.cargandoDetalle.set(false);
          }
        });
      },
      error: error => {
        if (this.detalleSeleccionado()?.idEnvio !== envio.idEnvio) return;
        this.errorDetalle.set(mensajeErrorApi(error, 'No se pudo cargar la dirección del cliente.'));
        this.cargandoDetalle.set(false);
      }
    });
  }

  cerrarDetalles(): void {
    this.detalleSeleccionado.set(null);
    this.direccionDetalle.set(null);
    this.clienteDetalle.set(null);
    this.errorDetalle.set('');
  }
}
