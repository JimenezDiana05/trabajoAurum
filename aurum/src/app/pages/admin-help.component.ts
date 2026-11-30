import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-admin-help',
  standalone: true,
  template: `
    <main class="account-main help-main admin-help-main">
      <section class="account-intro help-intro">
        <p class="eyebrow">Asistencia al equipo AURUM</p>
        <h1>Ayuda para el personal</h1>
        <p>Guías rápidas para las tareas diarias de administración.</p>
      </section>

      <section class="faq-content" aria-label="Preguntas frecuentes para el personal">
        <label class="faq-search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>
          <span class="visually-hidden">Buscar una pregunta</span>
          <input type="search" placeholder="Buscar una pregunta" autocomplete="off" (input)="buscar($event)">
        </label>
        <div class="faq-list">
          @for (faq of preguntasFiltradas(); track faq.numero) {
            <details class="faq-item">
              <summary class="faq-question">
                <span class="faq-number">{{ faq.numero }}</span>
                <strong>{{ faq.pregunta }}</strong>
                <span class="faq-toggle" aria-hidden="true"></span>
              </summary>
              <p class="faq-answer">{{ faq.respuesta }}</p>
            </details>
          }
        </div>
        @if (preguntasFiltradas().length === 0) {
          <p class="faq-empty" role="status">No encontramos preguntas que coincidan con tu búsqueda.</p>
        }
      </section>
    </main>
  `,
  styleUrl: './admin-help.component.css'
})
export class AdminHelpComponent {
  private readonly consulta = signal('');

  readonly preguntas = [
    {
      numero: '01',
      pregunta: '¿Cómo doy de alta una pieza en el inventario?',
      respuesta: 'Abre Inventario desde el panel, elige la opción para crear un producto y completa sus datos, categoría, precio y existencias antes de guardarlo.'
    },
    {
      numero: '02',
      pregunta: '¿Dónde reviso las ventas registradas?',
      respuesta: 'Entra a Ventas para consultar los pedidos y sus importes. Desde esa vista también puedes exportar el reporte disponible.'
    },
    {
      numero: '03',
      pregunta: '¿Cómo consulto el estado de un envío?',
      respuesta: 'Abre Envíos y localiza el pedido para consultar su guía, paquetería y estado de seguimiento.'
    },
    {
      numero: '04',
      pregunta: '¿Qué hago si el inventario o los datos de un pedido no coinciden?',
      respuesta: 'Verifica primero la información del producto o pedido en el panel. Si la diferencia continúa, notifícala a la persona responsable de administración antes de confirmar cambios.'
    },
    {
      numero: '05',
      pregunta: '¿Cómo protejo la información de los clientes?',
      respuesta: 'Consulta únicamente los datos necesarios para atender cada pedido y evita compartir información personal fuera de los canales de trabajo autorizados.'
    },
    {
      numero: '06',
      pregunta: '¿Cómo cierro mi sesión al terminar?',
      respuesta: 'Abre el menú de tu cuenta en la parte superior derecha y selecciona Cerrar sesión.'
    }
  ];

  readonly preguntasFiltradas = computed(() => {
    const consulta = this.consulta();
    return this.preguntas.filter(({ pregunta, respuesta }) =>
      `${pregunta} ${respuesta}`.toLocaleLowerCase('es').includes(consulta)
    );
  });

  buscar(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.consulta.set(event.target.value.trim().toLocaleLowerCase('es'));
    }
  }
}
