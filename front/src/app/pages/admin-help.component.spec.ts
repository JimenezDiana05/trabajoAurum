import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminHelpComponent } from './admin-help.component';

describe('AdminHelpComponent', () => {
  let fixture: ComponentFixture<AdminHelpComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminHelpComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminHelpComponent);
    fixture.detectChanges();
  });

  it('shows help for staff tasks', () => {
    expect(fixture.nativeElement.textContent).toContain('Ayuda para el personal');
    expect(fixture.nativeElement.textContent).toContain('inventario');
  });

  it('filters the questions as the search term changes', () => {
    const search = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    search.value = 'envío';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const questions = fixture.nativeElement.querySelectorAll('details.faq-item');
    expect(questions.length).toBe(1);
    expect(questions[0].textContent).toContain('estado de un envío');
  });
});
