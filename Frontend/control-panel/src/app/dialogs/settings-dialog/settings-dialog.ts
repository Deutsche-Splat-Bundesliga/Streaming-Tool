import { Component, computed, effect, inject, Input, OnDestroy, OnInit, signal, WritableSignal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ToggleSlider } from '../../features/toggle-slider/toggle-slider';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { ApiManagementService } from '../../services/api-management';
import { ApiKey } from '../../models/api-key';
import { ApiKeyCreated } from '../../models/api-key-created';
import { ApiKeyAccessLevel } from '../../enums/api-key-access-level';
import { Branding } from '../../models/branding';
import { BrandingService } from '../../services/branding';
import { BroadcastState } from '../../models/broadcast-state';
import { BroadcastStateService } from '../../services/broadcast-state';
import { CommentatorBoxTimeData } from '../../models/commentator-box-time-data';
import { CommentatorBoxTimeDataService } from '../../services/commentator-box-time-data';
import { CommBoxDisplayMode } from '../../enums/comm-box-display-modes';
import { LogService } from '../../services/log';
import { LogScope } from '../../models/log-scope';
import { MapState } from '../../models/map-state';
import { SetDataExportSchema } from '../../types/ajv-schemas/set-data-import-export';
import { NotificationManager } from '../../services/notification-manager';
import { NotificationType } from '../../enums/notification-type';
import { Socials } from '../../models/socials';
import { SocialsService } from '../../services/socials';
import { Ajv } from 'ajv';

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
 * Unified settings dialog with multiple categories (Discord-style).
 * Combines all individual settings dialogs into a single dialog with a
 * category navigation rail on the left and content area on the right.
 */
@Component({
  selector: 'app-settings-dialog',
  imports: [MatDialogModule, FormsModule, ToggleSlider, DatePipe, TranslocoDirective],
  templateUrl: './settings-dialog.html',
  styleUrl: './settings-dialog.scss',
})
export class SettingsDialog implements OnInit, OnDestroy {
  private readonly _dialogRef = inject(MatDialogRef<SettingsDialog>);
  private readonly _translocoService: TranslocoService = inject(TranslocoService);
  private readonly _log: LogService = inject(LogService);
  private readonly _scope: LogScope = this._log.beginScope('SettingsDialog');
  private readonly _ajv = new Ajv();
  private readonly _notificationManager: NotificationManager = inject(NotificationManager);

  /** Service managing API settings, keys and the live request log. */
  apiService: ApiManagementService = inject(ApiManagementService);

  /** Service managing branding. */
  brandingService: BrandingService = inject(BrandingService);

  /** Service that manages broadcast state and division data. */
  stateService: BroadcastStateService = inject(BroadcastStateService);

  /** Service that manages commentator box time data. */
  commentatorBoxTimeDataService: CommentatorBoxTimeDataService = inject(
    CommentatorBoxTimeDataService,
  );

  /** Service that manages social data for the sidebar. */
  socialsService: SocialsService = inject(SocialsService);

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

  // ---------------------------------------------------------------
  // General (language) state
  // ---------------------------------------------------------------
  /** Currently available languages, formatted as a string array. */
  availableLanguages: string[] = this._translocoService.getAvailableLangs() as string[];

  /** Currently active language. */
  currentLanguage: string = this._translocoService.getActiveLang();

  // ---------------------------------------------------------------
  // API state
  // ---------------------------------------------------------------
  /** The name entered for a new API key. */
  newKeyName: WritableSignal<string> = signal<string>('');

  /** The access level selected for a new API key. */
  newKeyAccessLevel: WritableSignal<number> = signal<number>(ApiKeyAccessLevel.ReadWrite);

  /** The plaintext key that was just created, shown exactly once, or null. */
  createdKey: WritableSignal<ApiKeyCreated | null> = signal<ApiKeyCreated | null>(null);

  /** Whether the just-created key was copied to the clipboard. */
  copied: WritableSignal<boolean> = signal<boolean>(false);

  /** The live API request log, newest entries last, reversed for newest-first display. */
  reversedLog = computed(() => [...this.apiService.log$()].reverse());

  /** Getter exposing the access level enum to the template. */
  get accessLevel(): typeof ApiKeyAccessLevel {
    return ApiKeyAccessLevel;
  }

  // ---------------------------------------------------------------
  // Tournament state
  // ---------------------------------------------------------------
  /** Writable signal representing the current broadcast state. */
  state: WritableSignal<BroadcastState> = this.stateService.state;

  // ---------------------------------------------------------------
  // Streamer & commentators state
  // ---------------------------------------------------------------
  /** Getter that returns property of `CommBoxDisplayMode` type to access enum on HTML. */
  get commBoxDisplayMode(): typeof CommBoxDisplayMode {
    return CommBoxDisplayMode;
  }

  // ---------------------------------------------------------------
  // Commentator box state
  // ---------------------------------------------------------------
  /** Writable signal representing the commentator box time data. */
  commentatorBoxTimeData: WritableSignal<CommentatorBoxTimeData> =
    this.commentatorBoxTimeDataService.commentatorBoxTimeData;

  // ---------------------------------------------------------------
  // Branding state
  // ---------------------------------------------------------------
  /** Branding draft being edited. */
  draft: Branding = { ...this.brandingService.branding() };

  /** Whether a save is in progress. */
  saving = signal(false);

  /** Whether an upload is in progress. */
  uploading = signal(false);

  /** The currently dragged image dropzone field. */
  draggingField = signal<'logoUrl' | 'largeLogoUrl' | 'outlineLogoUrl' | null>(null);

  /** Upload error message key, if any. */
  uploadError = signal<string | null>(null);

  /** Whether the branding draft has unsaved changes. */
  private _dirty = false;

  /** Image upload field definitions. */
  readonly imageFields: {
    key: 'logoUrl' | 'largeLogoUrl' | 'outlineLogoUrl';
    label: string;
    hint: string;
  }[] = [
    { key: 'logoUrl', label: 'text.logo-url', hint: 'text.logo-url-hint' },
    { key: 'largeLogoUrl', label: 'text.large-logo-url', hint: 'text.large-logo-url-hint' },
    { key: 'outlineLogoUrl', label: 'text.outline-logo-url', hint: 'text.outline-logo-url-hint' },
  ];

  /** Socials data. */
  socials: WritableSignal<Socials> = this.socialsService.socials;

  constructor() {
    effect(() => {
      const current = this.brandingService.branding();
      if (!this._dirty) {
        this.draft = { ...current };
      }
    });
  }

  /** Angular lifecycle hook called on initialization. */
  ngOnInit(): void {
    this.activeCategory.set(this.initialCategory);
    this.apiService.loadInitialState();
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

  // ---------------------------------------------------------------
  // General (language)
  // ---------------------------------------------------------------

  /**
   * Handles a language change from the select.
   * @param language {string} New active language
   */
  onLanguageChange(language: string): void {
    localStorage.setItem('currentLanguage', language);
    this._translocoService.setActiveLang(language);
  }

  // ---------------------------------------------------------------
  // API
  // ---------------------------------------------------------------

  /** Toggles whether unauthenticated API requests are allowed. */
  toggleAllowUnauthenticated(): void {
    this.apiService.setAllowUnauthenticatedRequests(
      !this.apiService.settings().allowUnauthenticatedRequests,
    );
  }

  /** Creates a new API key from the current form values. */
  createKey(): void {
    const name = this.newKeyName().trim();

    if (!name) {
      this._log.warn('Cannot create API key without a name');
      return;
    }

    this.apiService.createKey(name, this.newKeyAccessLevel()).subscribe({
      next: (created) => {
        this.createdKey.set(created);
        this.copied.set(false);
        this.newKeyName.set('');
      },
      error: (err) => this._log.error('Failed to create API key', err),
    });
  }

  /** Copies the just-created plaintext key to the clipboard. */
  async copyCreatedKey(): Promise<void> {
    const created = this.createdKey();

    if (!created) return;

    try {
      await navigator.clipboard.writeText(created.key);
      this.copied.set(true);
    } catch (err) {
      this._log.error('Failed to copy API key to clipboard', err);
    }
  }

  /** Dismisses the one-time reveal of the created key. */
  dismissCreatedKey(): void {
    this.createdKey.set(null);
    this.copied.set(false);
  }

  /** Revokes (deletes) an API key. */
  revokeKey(key: ApiKey): void {
    this.apiService.deleteKey(key.id);
  }

  /** Clears the API request log. */
  clearLog(): void {
    this.apiService.clearLog();
  }

  /** Returns a human-readable label for the given access level. */
  accessLevelLabel(accessLevel: number): string {
    return accessLevel === ApiKeyAccessLevel.ReadOnly
      ? this._translocoService.translate('text.read-only-permissions')
      : this._translocoService.translate('text.read-write-permissions');
  }

  // ---------------------------------------------------------------
  // Tournament
  // ---------------------------------------------------------------

  /** Export set data in JSON format and download it to the user's drive. */
  async exportSetData(): Promise<void> {
    const currentState = this.state();
    const setData: Partial<BroadcastState> = {
      tournamentName: currentState.tournamentName,
      bracketName: currentState.bracketName,
      teamAlphaName: currentState.teamAlphaName,
      teamBravoName: currentState.teamBravoName,
      division: currentState.division,
      week: currentState.week,
      season: currentState.season,
      isLeague: currentState.isLeague,
      maps: this.resetMapWinners(currentState),
    };
    const setDataBlob = new Blob([JSON.stringify(setData, null, 2)], { type: 'application/json' });
    const blobUrl = window.URL.createObjectURL(setDataBlob);

    this._log.trace('Exporting set data as json to drive', setData);

    const tempAnchor = document.createElement('a');
    tempAnchor.style.display = 'none';
    tempAnchor.download = 'dsb-tool-set-data.json';
    tempAnchor.href = blobUrl;

    document.body.appendChild(tempAnchor);
    tempAnchor.click();
    window.URL.revokeObjectURL(blobUrl);
    tempAnchor.remove();

    this._notificationManager.createTempNotification(
      NotificationType.Success,
      'notification.set-data-export-successful',
    );
  }

  /**
   * Import set data from a JSON file on the user's drive.
   * @param e {Event} `change` event from file input
   */
  async importSetData(e: Event): Promise<void> {
    const fileInput = e.target as HTMLInputElement;
    if (!fileInput.files?.length) {
      this._notificationManager.createTempNotification(
        NotificationType.Error,
        'notification.set-data-import-error',
      );
      this._log.error('ImportSetData: No files were uploaded!');
      return;
    }

    const file = fileInput.files[0];

    try {
      fileInput.value = '';

      const setData = JSON.parse(await file.text()) as BroadcastState;
      if (!this._ajv.validate(SetDataExportSchema, setData)) {
        this._notificationManager.createTempNotification(
          NotificationType.Error,
          'notification.set-data-import-error',
        );
        this._log.error(`ImportSetData: Validation of data failed!`, this._ajv.errorsText());
        return;
      }

      this._log.trace(
        'Successfully imported set data json file, writing to BroadcastState',
        setData,
      );

      const newData: BroadcastState = {
        ...this.state(),
        ...setData,
        scoreAlpha: 0,
        scoreBravo: 0,
        maps: this.resetMapWinners(setData),
      };
      this.stateService.update(newData);

      this._notificationManager.createTempNotification(
        NotificationType.Success,
        'notification.set-data-import-successful',
      );
    } catch (error) {
      this._log.error('Error during import of set data json file!', error);

      this._notificationManager.createTempNotification(
        NotificationType.Error,
        'notification.set-data-import-error',
      );
    }
  }

  /**
   * Sets all `winner` properties in `BroadcastState.maps` to `null`.
   * @param state {BroadcastState} Current state during export, or imported data
   * @returns `MapState[]` with all `winner` properties set to `null`
   */
  private resetMapWinners(state: BroadcastState): MapState[] {
    return state.maps.map((map) => {
      return { ...map, winner: null };
    });
  }

  // ---------------------------------------------------------------
  // Branding
  // ---------------------------------------------------------------

  /** Marks the branding draft as dirty (unsaved changes). */
  markDirty(): void {
    this._dirty = true;
  }

  /** Handles drag over on an image dropzone. */
  handleDragOver(event: DragEvent, field: 'logoUrl' | 'largeLogoUrl' | 'outlineLogoUrl'): void {
    event.preventDefault();
    this.draggingField.set(field);
  }

  /** Clears the dragged field state. */
  clearDraggingField(): void {
    this.draggingField.set(null);
  }

  /** Handles drop on an image dropzone. */
  handleDrop(event: DragEvent, field: 'logoUrl' | 'largeLogoUrl' | 'outlineLogoUrl'): void {
    event.preventDefault();
    this.clearDraggingField();
    const image = event.dataTransfer?.files.item(0);
    if (image) {
      this.uploadImage(image, field);
    }
  }

  /** Handles file selection from an image input. */
  handleFileSelection(event: Event, field: 'logoUrl' | 'largeLogoUrl' | 'outlineLogoUrl'): void {
    const input = event.currentTarget as HTMLInputElement;
    const image = input.files?.item(0);
    input.value = '';
    if (image) {
      this.uploadImage(image, field);
    }
  }

  /** Handles keydown on an image dropzone for accessibility. */
  handleDropzoneKeydown(event: Event): void {
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.key === 'Enter' || keyboardEvent.key === ' ') {
      event.preventDefault();
      const input = event.currentTarget as HTMLElement;
      const fileInput = input.querySelector('input[type="file"]') as HTMLInputElement;
      fileInput?.click();
    }
  }

  /** Saves the branding draft to the backend. */
  save(): void {
    this.saving.set(true);
    this.brandingService.updateBranding(this.draft).subscribe({
      next: () => {
        this._dirty = false;
        this.saving.set(false);
        this._dialogRef.close();
      },
      error: () => this.saving.set(false),
    });
  }

  /** Uploads an image asset for a branding field. */
  private uploadImage(image: File, field: 'logoUrl' | 'largeLogoUrl' | 'outlineLogoUrl'): void {
    if (this.uploading()) {
      return;
    }

    this.uploadError.set(null);
    this.uploading.set(true);

    this.brandingService.uploadAsset(image).subscribe({
      next: ({ assetUrl }) => {
        this.draft[field] = assetUrl;
        this.markDirty();
        this.uploading.set(false);
      },
      error: () => {
        this.uploadError.set('text.image-upload-failed');
        this.uploading.set(false);
      },
    });
  }

  // ---------------------------------------------------------------
  // Socials
  // ---------------------------------------------------------------

  // All socials logic is handled via the injected `socialsService` signal
  // directly in the template using two-way binding.
}
