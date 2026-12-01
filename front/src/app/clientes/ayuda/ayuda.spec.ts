import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAppTestingDependencies } from '../../../testing/providers';
import { Ayuda } from './ayuda';

describe('Ayuda', () => {
  let component: Ayuda;
  let fixture: ComponentFixture<Ayuda>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Ayuda],
      providers: provideAppTestingDependencies()
    }).compileComponents();

    fixture = TestBed.createComponent(Ayuda);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
