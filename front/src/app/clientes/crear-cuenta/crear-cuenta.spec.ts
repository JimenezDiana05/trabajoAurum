import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAppTestingDependencies } from '../../../testing/providers';
import { CrearCuenta } from './crear-cuenta';

describe('CrearCuenta', () => {
  let component: CrearCuenta;
  let fixture: ComponentFixture<CrearCuenta>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CrearCuenta],
      providers: provideAppTestingDependencies()
    }).compileComponents();

    fixture = TestBed.createComponent(CrearCuenta);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
