import { Component, computed, inject, Input, signal } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { LogService } from '../../services/log';
import { GeneralTab } from './tabs/general-tab/general-tab.component';
import { ApiTab } from './tabs/api-tab/api-tab.component';
import { TournamentTab } from './tabs/tournament-tab/tournament-tab.component';
import { StreamerCommsTab } from './tabs/streamer-comms-tab/streamer-comms-tab.component';
import { CommBoxTab } from './tabs/comm-box-tab/comm-box-tab.component';
import { BrandingTab } from './tabs/branding-tab/branding-tab.component';
import { ColorsTab } from './tabs/colors-tab/colors-tab.component';
import { SocialsTab } from './tabs/socials-tab/socials-tab.component';

type SettingsCategory =
  | 'general'
  | 'api'
  | 'tournament'
  | 'streamer-comms'
  | 'comm-box'
  | 'branding'
  | 'colors'
  | 'socials';

interface SettingsCategoryInfo {
  id: SettingsCategory;
  labelKey: string;
}

/**
 * Unified settings dialog shell with multiple categories (Discord-style).
 * Keeps the category navigation rail and delegates each category's content
 * to a dedicated tab component.
 */
@Component({
  selector: 'app-settings-dialog',
  imports: [
    MatDialogModule,
    TranslocoDirective,
    GeneralTab,
    ApiTab,
    TournamentTab,
    StreamerCommsTab,
    CommBoxTab,
    BrandingTab,
    ColorsTab,
    SocialsTab,
  ],
  templateUrl: './settings-dialog.html',
  styleUrl: './settings-dialog.scss',
})
export class SettingsDialog {
  private readonly _dialogRef = inject(MatDialogRef<SettingsDialog>);
  private readonly _translocoService: TranslocoService = inject(TranslocoService);
  private readonly _log = inject(LogService);
  private readonly _scope = this._log.beginScope('SettingsDialog');

  /** The currently active settings category. */
  activeCategory = signal<SettingsCategory>('general');

  /** Initial category to open when the dialog is opened. */
  @Input() initialCategory: SettingsCategory = 'general';

  /** All available settings categories. */
  readonly categories: SettingsCategoryInfo[] = [
    { id: 'general', labelKey: 'text.settings' },
    { id: 'api', labelKey: 'text.api-settings' },
    { id: 'tournament', labelKey: 'text.tourney-settings' },
    { id: 'streamer-comms', labelKey: 'text.commentator-settings' },
    { id: 'comm-box', labelKey: 'text.show-hide-commbox' },
    { id: 'branding', labelKey: 'text.branding' },
    { id: 'colors', labelKey: 'text.color-settings' },
    { id: 'socials', labelKey: 'text.socials' },
  ];

  /** Whether the general category (language) is active. */
  isGeneralActive = computed(() => this.activeCategory() === 'general');
  /** Whether the API category is active. */
  isApiActive = computed(() => this.activeCategory() === 'api');
  /** Whether the tournament category is active. */
  isTournamentActive = computed(() => this.activeCategory() === 'tournament');
  /** Whether the streamer/comms category is active. */
  isStreamerCommsActive = computed(() => this.activeCategory() === 'streamer-comms');
  /** Whether the commentator box category is active. */
  isCommBoxActive = computed(() => this.activeCategory() === 'comm-box');
  /** Whether the branding category is active. */
  isBrandingActive = computed(() => this.activeCategory() === 'branding');
  /** Whether the colors category is active. */
  isColorsActive = computed(() => this.activeCategory() === 'colors');
  /** Whether the socials category is active. */
  isSocialsActive = computed(() => this.activeCategory() === 'socials');

  /** Angular lifecycle hook called on initialization. */
  ngOnInit(): void {
    this.activeCategory.set(this.initialCategory);
  }

  /** Angular lifecycle hook called when the component is destroyed. */
  ngOnDestroy(): void {
    this._log.trace('SettingsDialog destroyed');
    this._scope.dispose();
  }

  // ---------------------------------------------------------------
  // Category navigation
  // ---------------------------------------------------------------

  /** Selects the given settings category. */
  selectCategory(category: SettingsCategory): void {
    this.activeCategory.set(category);
  }

  /** Returns the translated label for a category. */
  categoryLabel(category: SettingsCategoryInfo): string {
    return this._translocoService.translate(category.labelKey);
  }
}
