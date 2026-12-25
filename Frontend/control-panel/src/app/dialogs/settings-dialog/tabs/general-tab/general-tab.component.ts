import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

@Component({
  selector: 'app-general-tab',
  imports: [FormsModule, TranslocoDirective],
  templateUrl: './general-tab.html',
  styleUrl: './general-tab.scss',
})
export class GeneralTab {
  private readonly _translocoService: TranslocoService = inject(TranslocoService);

  /** Currently available languages, formatted as a string array. */
  availableLanguages: string[] = this._translocoService.getAvailableLangs() as string[];

  /** Currently active language. */
  currentLanguage: string = this._translocoService.getActiveLang();

  /**
   * Handles a language change from the select.
   * @param language {string} New active language
   */
  onLanguageChange(language: string): void {
    localStorage.setItem('currentLanguage', language);
    this._translocoService.setActiveLang(language);
  }
}




