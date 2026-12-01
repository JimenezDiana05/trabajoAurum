import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAppTestingDependencies } from '../../../testing/providers';
import { RecuperarContrasena } from './recuperar-contrasena';

describe('RecuperarContrasena', () => {
  let component: RecuperarContrasena;
  let fixture: ComponentFixture<RecuperarContrasena>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecuperarContrasena],
      providers: provideAppTestingDependencies()
    }).compileComponents();

    fixture = TestBed.createComponent(RecuperarContrasena);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
