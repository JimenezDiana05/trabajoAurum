import { Component, HostListener, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { ApiService, ClienteApi, mensajeErrorApi } from './core/api.service';
import { AUTH_ROLE_STORAGE_KEY, storedAuthRole } from './core/auth.guard';

@Component({
  selector: 'app-root', standalone: true, imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
  @if (isAdminRoute()) {
  <div class="shell">
    @if (mobileMenuOpen()) {
      <button class="mobile-menu-backdrop" type="button" aria-label="Cerrar menú" (click)="closeMobileMenu()"></button>
    }
    <aside id="admin-navigation" [class.mobile-open]="mobileMenuOpen()">
      <div class="logo"><span class="mark serif">A</span>
        <div><div class="serif brand">AURUM</div><div class="eyebrow" style="font-size:8px">Alta joyería</div></div>
        <button class="mobile-menu-close" type="button" aria-label="Cerrar menú" (click)="closeMobileMenu()">×</button>
      </div>
      <nav>
        @for (n of nav; track n.path) {
          <a [routerLink]="n.path" routerLinkActive="on" (click)="closeMobileMenu()"><span>{{n.icon}}</span>{{n.label}}</a>
        }
      </nav>
      <div class="foot"><div class="serif" style="font-size:18px;color:var(--gold)">Panel privado</div>
        <small>Administración de piezas excepcionales.</small></div>
    </aside>
    <main>
      <header class="admin-header">
        <div class="admin-header-left">
          <button class="mobile-menu-toggle" type="button" aria-controls="admin-navigation"
            [attr.aria-expanded]="mobileMenuOpen()" (click)="toggleMobileMenu()">
            <span class="header-hamburger" aria-hidden="true"><i></i><i></i></span>
            <span>Menú</span>
          </button>
          <div class="admin-header-title"><div class="eyebrow" style="color:var(--mute)">Panel administrativo</div></div>
        </div>
        <div class="admin-account-menu">
          <button class="user" type="button" aria-label="Abrir menú de administración"
            [attr.aria-expanded]="accountMenuOpen()" (click)="toggleAccountMenu($event)">
            <span class="av serif">{{adminInitials()}}</span>
            <span><span class="serif">{{adminDisplayName() || 'Cargando perfil…'}}</span>
              <span class="eyebrow" style="display:block;font-size:8px;color:var(--mute)">Administradora</span></span>
          </button>
          @if (accountMenuOpen()) {
            <nav class="admin-account-dropdown" aria-label="Menú de administración" (click)="$event.stopPropagation()">
              <p>Hola, {{adminDisplayName() || 'Cargando perfil…'}}</p>
              <a routerLink="/admin/perfil" (click)="closeAccountMenu()">Perfil</a>
              <a routerLink="/admin/ayuda" (click)="closeAccountMenu()">Ayuda</a>
              <a routerLink="/cerrar-sesion" (click)="closeAccountMenu()">Cerrar sesión</a>
            </nav>
          }
        </div>
      </header>
      <router-outlet />
    </main>
  </div>
  } @else {
    <router-outlet />
  }`,
  styles: [`
    .shell{display:grid;grid-template-columns:276px minmax(0,1fr);min-height:100vh}
    main{min-width:0}
    aside{background:var(--side);display:flex;flex-direction:column;border-right:1px solid var(--line)}
    .logo{display:flex;gap:14px;align-items:center;padding:36px 34px;border-bottom:1px solid var(--line)}
    .mobile-menu-close,.mobile-menu-toggle,.mobile-menu-backdrop{display:none}
    .mark{width:44px;height:44px;border:1px solid var(--gold);border-radius:50%;display:grid;place-items:center;color:var(--gold);font-size:22px}
    .brand{letter-spacing:.3em;font-size:22px}
    nav{padding:40px 20px;display:flex;flex-direction:column;gap:6px;flex:1}
    nav a{display:flex;gap:16px;padding:18px 20px;color:var(--ink);text-decoration:none;border-left:2px solid transparent}
    nav a.on{background:var(--sel);border-left-color:var(--gold)}
    .foot{padding:30px 34px;color:var(--mute)}
    header{display:flex;justify-content:space-between;align-items:center;padding:22px 60px;border-bottom:1px solid var(--line)}
    .admin-header-title{min-width:0}
    .admin-account-menu{position:relative}
    .user{display:flex;gap:12px;align-items:center;padding:0;border:0;background:transparent;color:inherit;cursor:pointer;font:inherit;text-align:left}
    .av{width:40px;height:40px;border-radius:50%;background:var(--sel);display:grid;place-items:center;color:var(--gold)}
    .admin-account-dropdown{position:absolute;z-index:10;top:calc(100% + 14px);right:0;display:block;flex:none;width:220px;padding:12px 0;border:1px solid var(--line);background:#fff;box-shadow:0 12px 30px #00000014}
    .admin-account-dropdown p{margin:8px 18px 12px;color:var(--mute);font:italic 14px var(--serif)}
    .admin-account-dropdown a{display:block;padding:12px 18px;color:var(--ink);font-size:11px;text-decoration:none}
    .admin-account-dropdown a:hover{background:var(--sel)}
    @media(max-width:900px){
      .shell{grid-template-columns:minmax(0,1fr)}
      aside{position:fixed;inset:0 auto 0 0;z-index:41;display:flex;width:min(300px,86vw);transform:translateX(-102%);transition:transform .35s ease;box-shadow:0 12px 40px #00000020}
      aside.mobile-open{transform:translateX(0)}
      .mobile-menu-backdrop{position:fixed;inset:0;z-index:40;display:block;border:0;background:#17171573}
      .mobile-menu-close{display:grid;place-items:center;margin-left:auto;border:0;background:transparent;color:var(--ink);font-size:28px;line-height:1;cursor:pointer}
      .mobile-menu-toggle{display:inline-flex;align-items:center;gap:10px;padding:8px 0;border:0;background:transparent;color:var(--ink);font:500 9px 'DM Sans',sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}
      .header-hamburger{width:18px;height:12px;display:flex;flex-direction:column;justify-content:space-between}
      .header-hamburger i{width:100%;height:1px;background:currentColor}
      header{padding:16px 24px}
      .admin-header-left{display:flex;align-items:center;gap:18px;min-width:0}
    }
    @media(max-width:600px){
      header{gap:12px;padding:14px 16px}
      .admin-header-left{gap:10px}
      .admin-header-title{display:none}
      .user{gap:8px}
      .user>span:last-child .serif{display:block;max-width:145px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px}
      .av{width:36px;height:36px}
      .admin-account-dropdown{right:0;width:min(220px,calc(100vw - 32px))}
    }
  `]
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  isAdminRoute = signal(false);
  accountMenuOpen = signal(false);
  mobileMenuOpen = signal(false);
  adminDisplayName = signal('');
  adminInitials = computed(() => this.adminDisplayName()
    .split(/\s+/).filter(Boolean).slice(0, 2).map(name => name[0]).join('').toLocaleUpperCase('es') || 'A');

  nav = [{ path: '/inicio', label: 'Inicio', icon: '⌂' }, { path: '/inventario', label: 'Inventario', icon: '▢' },
         { path: '/ventas', label: 'Ventas', icon: '▥' }, { path: '/envios', label: 'Envíos', icon: '⛟' }];

  constructor() {
    this.updateLayout(this.router.url);
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd)
    ).subscribe(event => {
      this.updateLayout(event.urlAfterRedirects);
      this.actualizarNombreCuenta();
    });
  }

  toggleAccountMenu(event: Event): void {
    event.stopPropagation();
    this.accountMenuOpen.update(open => !open);
  }

  closeAccountMenu(): void {
    this.accountMenuOpen.set(false);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update(open => !open);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.closeAccountMenu();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeAccountMenu();
    this.closeMobileMenu();
  }

  @HostListener('window:aurum-profile-updated')
  onProfileUpdated(): void {
    this.actualizarNombreCuenta();
  }

  @HostListener('window:storage', ['$event'])
  onStorage(event: StorageEvent): void {
    if (event.key === AUTH_ROLE_STORAGE_KEY && event.newValue === null) {
      void this.router.navigateByUrl('/login');
    }
  }

  private updateLayout(url: string): void {
    const path = url.split(/[?#]/, 1)[0];
    this.isAdminRoute.set(['/inicio', '/inventario', '/ventas', '/envios', '/admin/perfil', '/admin/ayuda'].includes(path));
  }

  private actualizarNombreCuenta(): void {
    const role = storedAuthRole();

    if (role === 'Administrador' && this.isAdminRoute()) {
      this.api.perfilAdministrador().subscribe({
        next: profile => this.adminDisplayName.set(this.nombreCompleto(profile)),
        error: error => this.adminDisplayName.set(
          mensajeErrorApi(error, 'No se pudo cargar el perfil')
        )
      });
      return;
    }

    if (role === 'Cliente' && typeof document !== 'undefined') {
      this.api.perfil().subscribe({
        next: profile => this.actualizarSaludoCliente(profile),
        error: error => {
          const message = mensajeErrorApi(error, 'No se pudo cargar el perfil');
          document.querySelectorAll<HTMLElement>('.account-greeting')
            .forEach(element => element.textContent = message);
        }
      });
    }
  }

  private actualizarSaludoCliente(profile: ClienteApi): void {
    const nombre = this.nombreCompleto(profile);
    const greeting = nombre ? `Hola, ${nombre}` : 'Perfil incompleto';
    document.querySelectorAll<HTMLElement>('.account-greeting')
      .forEach(element => element.textContent = greeting);
  }

  private nombreCompleto(profile: ClienteApi): string {
    return [profile.nombre, profile.apellido_paterno, profile.apellido_materno]
      .filter(Boolean).join(' ').trim();
  }
}
