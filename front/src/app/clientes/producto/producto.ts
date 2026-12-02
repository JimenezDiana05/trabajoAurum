import { ChangeDetectorRef, Component, OnInit, AfterViewInit } from '@angular/core';
import { Location } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService, ProductoCliente, mensajeErrorApi } from '../../core/api.service';

interface ProductData {
  id: string;
  name: string;
  category: string;
  collection: string;
  description: string;
  price: string;
  amount: number;
  image: string;
  images: string[];
  specifications: { label: string; value: string }[];
  stock: number;
}

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  variant?: string;
  engraving?: string;
}

@Component({
  standalone: true,
  imports: [RouterLink],
  selector: 'app-producto',
  styleUrl: './producto.css',
  templateUrl: './producto.html'
})
export class Producto implements OnInit, AfterViewInit {
  product: ProductData | null = null;
  selectedImage = '';
  selectedOption = '';
  quantity = 1;
  engraving = '';
  returnUrl = '/catalogo';
  addMessage = '';
  addedToCart = false;
  productError = '';
  private productId = '';
  private productRequest = 0;
  private hasReturnHistory = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: ApiService,
    private readonly router: Router,
    private readonly location: Location,
    private readonly changeDetector: ChangeDetectorRef
  ) {}

  get totalPrice(): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0
    }).format((this.product?.amount ?? 0) * this.quantity);
  }

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const id = params.get('id');
      const navigationState = typeof history !== 'undefined' ? history.state : {};
      this.productError = '';

      const requestedReturn = params.get('back');
      const navigationReturn = typeof navigationState.returnUrl === 'string'
        ? navigationState.returnUrl
        : '';
      this.hasReturnHistory = Boolean(navigationReturn);
      this.returnUrl = this.safeReturnUrl(navigationReturn || requestedReturn || '/catalogo');

      if (!id) {
        this.productRequest++;
        this.product = null;
        this.selectedImage = '';
        this.selectedOption = '';
        this.productId = '';
        this.productError = 'Selecciona un producto del catálogo.';
        this.changeDetector.markForCheck();
        return;
      }

      this.productId = id;
      const navigationProduct = this.productFromNavigationState(navigationState.product, id);
      if (navigationProduct) {
        this.product = this.toProductData(navigationProduct);
        this.selectedImage = this.product.image;
        this.selectedOption = 'Pieza única';
        this.quantity = 1;
        this.engraving = '';
        this.addedToCart = false;
        this.addMessage = '';
        this.changeDetector.markForCheck();
      } else {
        this.cargarProducto(id);
      }
    });
  }

  volver(event: MouseEvent): void {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (this.hasReturnHistory) {
      this.location.back();
      return;
    }

    void this.router.navigateByUrl(this.returnUrl);
  }

  reintentarCarga(): void {
    if (this.productId) this.cargarProducto(this.productId);
  }

  private cargarProducto(id: string): void {
    const request = ++this.productRequest;
    this.product = null;
    this.selectedImage = '';
    this.selectedOption = '';
    this.productError = '';
    this.changeDetector.markForCheck();
    this.api.productoCliente(id).subscribe({
      next: product => {
        if (request !== this.productRequest) return;
        if (product.id !== id) {
          this.productError = 'Los datos recibidos no corresponden al producto seleccionado.';
          return;
        }
        this.product = this.toProductData(product);
        this.selectedImage = this.product.image;
        this.selectedOption = 'Pieza única';
        this.quantity = 1;
        this.engraving = '';
        this.addedToCart = false;
        this.addMessage = '';
        this.changeDetector.markForCheck();
      },
      error: error => {
        if (request !== this.productRequest) return;
        this.productError = mensajeErrorApi(error, 'No se pudo cargar el producto.');
        this.changeDetector.markForCheck();
      }
    });
  }

  ngAfterViewInit(): void {
    if (typeof document === 'undefined') return;

    const accountToggle = document.querySelector<HTMLButtonElement>('.account-link');
    const accountDropdown = document.querySelector<HTMLElement>('.account-dropdown');
    const setAccountMenu = (open: boolean) => {
      if (!accountToggle || !accountDropdown) return;
      accountDropdown.hidden = !open;
      accountToggle.setAttribute('aria-expanded', String(open));
    };
    accountToggle?.addEventListener('click', event => {
      event.stopPropagation();
      setAccountMenu(accountDropdown?.hidden !== false);
    });
    accountDropdown?.querySelectorAll('a').forEach(link =>
      link.addEventListener('click', () => setAccountMenu(false))
    );
    document.addEventListener('click', event => {
      if (!accountDropdown?.contains(event.target as Node) &&
          !accountToggle?.contains(event.target as Node)) setAccountMenu(false);
    });

    const menu = document.querySelector<HTMLElement>('.site-menu');
    const backdrop = document.querySelector<HTMLElement>('.menu-backdrop');
    const menuToggle = document.querySelector<HTMLButtonElement>('.menu-toggle');
    const menuClose = document.querySelector<HTMLButtonElement>('.menu-close');
    const setMenu = (open: boolean) => {
      if (!menu || !backdrop || !menuToggle) return;
      menu.classList.toggle('is-open', open);
      menu.setAttribute('aria-hidden', String(!open));
      menuToggle.setAttribute('aria-expanded', String(open));
      backdrop.hidden = !open;
      document.body.classList.toggle('no-scroll', open);
    };
    menuToggle?.addEventListener('click', () => setMenu(true));
    menuClose?.addEventListener('click', () => setMenu(false));
    backdrop?.addEventListener('click', () => setMenu(false));
    menu?.querySelectorAll('.menu-links a').forEach(link =>
      link.addEventListener('click', () => setMenu(false))
    );
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') setMenu(false);
    });

    try {
      const stored = JSON.parse(localStorage.getItem('aurum-cart') || '[]');
      const count = Array.isArray(stored)
        ? stored.reduce((total: number, item: { quantity?: number }) => total + (item.quantity || 0), 0)
        : 0;
      document.querySelectorAll('.cart-count').forEach(element => element.textContent = String(count));
    } catch (error) {
      console.error('No se pudo leer el carrito.', error);
    }
  }

  selectImage(image: string): void {
    this.selectedImage = image;
  }

  changeQuantity(change: number): void {
    if (!this.product) return;
    this.quantity = Math.max(1, Math.min(this.product.stock, this.quantity + change));
    this.addedToCart = false;
    this.addMessage = '';
    this.changeDetector.markForCheck();
  }

  addToCart(): void {
    const product = this.product;
    if (!product) {
      this.addMessage = 'No hay un producto seleccionado para agregar.';
      this.changeDetector.markForCheck();
      return;
    }

    if (product.stock < this.quantity) {
      this.addedToCart = false;
      this.addMessage = 'No hay existencias suficientes para esa cantidad.';
      this.changeDetector.markForCheck();
      return;
    }

    let items: CartItem[] = [];
    try {
      const stored: unknown = JSON.parse(localStorage.getItem('aurum-cart') || '[]');
      if (Array.isArray(stored)) {
        items = stored.filter((item): item is CartItem =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          Number.isFinite(item.price) &&
          Number.isInteger(item.quantity) &&
          item.quantity > 0
        );
      }

      const engraving = this.engraving.trim();
      const currentItem = items.find(item =>
        item.id === product.id &&
        item.variant === this.selectedOption &&
        item.engraving === engraving
      );
      if (currentItem) currentItem.quantity += this.quantity;
      else {
        items.push({
          id: product.id,
          name: product.name,
          price: product.amount,
          quantity: this.quantity,
          image: product.image,
          variant: this.selectedOption,
          ...(engraving ? { engraving } : {})
        });
      }

      localStorage.setItem('aurum-cart', JSON.stringify(items));
      const count = items.reduce((total, item) => total + item.quantity, 0);
      document.querySelectorAll('.cart-count').forEach(element => {
        element.textContent = String(count);
      });
      this.addedToCart = true;
      this.addMessage = 'La pieza se agregó correctamente a tu bolsa.';
      this.changeDetector.markForCheck();
    } catch (error) {
      console.error('No se pudo agregar el producto a la bolsa.', error);
      this.addedToCart = false;
      this.addMessage = 'No se pudo agregar la pieza. Intenta nuevamente.';
      this.changeDetector.markForCheck();
    }
  }

  private safeReturnUrl(url: string): string {
    if (!url.startsWith('/') || url.startsWith('//') || url.startsWith('/producto')) return '/catalogo';
    if (url === '/' || url.startsWith('/#')) return `/inicio-cliente${url.slice(1)}`;
    return url;
  }

  private toProductData(product: ProductoCliente): ProductData {
    const price = new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 0
    }).format(product.precio);
    return {
      id: product.id,
      name: product.nombre,
      category: product.categoria,
      collection: 'Aurum',
      description: product.descripcion?.trim() || '',
      price,
      amount: product.precio,
      image: product.imagen,
      images: [product.imagen],
      specifications: [
        ...(product.material ? [{ label: 'Material', value: product.material }] : []),
        ...(product.peso > 0 ? [{ label: 'Peso', value: `${product.peso} g` }] : []),
        ...(product.kilates ? [{ label: 'Kilataje', value: `${product.kilates} K` }] : [])
      ],
      stock: product.stock
    };
  }

  private productFromNavigationState(value: unknown, id: string): ProductoCliente | null {
    if (!value || typeof value !== 'object') return null;
    const product = value as Partial<ProductoCliente>;
    if (
      product.id !== id ||
      typeof product.nombre !== 'string' ||
      typeof product.categoria !== 'string' ||
      typeof product.descripcion !== 'string' ||
      typeof product.precio !== 'number' ||
      !Number.isFinite(product.precio) ||
      typeof product.peso !== 'number' ||
      typeof product.material !== 'string' ||
      typeof product.imagen !== 'string' ||
      typeof product.stock !== 'number' ||
      !Number.isInteger(product.stock) ||
      (product.kilates !== undefined &&
        product.kilates !== null &&
        (typeof product.kilates !== 'number' || !Number.isFinite(product.kilates)))
    ) return null;

    return {
      id: product.id,
      nombre: product.nombre,
      categoria: product.categoria,
      descripcion: product.descripcion,
      precio: product.precio,
      peso: product.peso,
      kilates: product.kilates,
      material: product.material,
      imagen: product.imagen,
      stock: product.stock
    };
  }
}
