import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAppTestingDependencies } from '../../../testing/providers';
import { Inicio } from './inicio';

describe('Inicio', () => {
  let component: Inicio;
  let fixture: ComponentFixture<Inicio>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Inicio],
      providers: provideAppTestingDependencies()
    }).compileComponents();

    fixture = TestBed.createComponent(Inicio);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the home menu link on the customer home route', () => {
    const homeLink = fixture.nativeElement.querySelector('.menu-links a') as HTMLAnchorElement;

    expect(homeLink.textContent).toContain('Inicio');
    expect(homeLink.getAttribute('href')).toBe('/inicio-cliente#inicio');
  });

  it('keeps the catalog loading status outside product cards', () => {
    expect(fixture.nativeElement.querySelector('.product-grid .catalog-status')).toBeNull();
    expect(fixture.nativeElement.querySelector('.bestsellers > .catalog-status')).not.toBeNull();
  });
});
