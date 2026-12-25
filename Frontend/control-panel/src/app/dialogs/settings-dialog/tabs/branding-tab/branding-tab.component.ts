import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { TranslocoDirective } from '@jsverse/transloco';
import { Branding } from '../../../../models/branding';
import { BrandingService } from '../../../../services/branding';

type BrandingImageField = 'logoUrl' | 'largeLogoUrl' | 'outlineLogoUrl';

/**
 * Tab for branding settings: organization info, image uploads, and colors.
 */
@Component({
  selector: 'app-branding-tab',
  imports: [MatDialogModule, FormsModule, TranslocoDirective],
  templateUrl: './branding-tab.html',
  styleUrl: './branding-tab.scss',
})
export class BrandingTab {
  private readonly _dialogRef = inject(MatDialogRef<BrandingTab>);
  readonly brandingService = inject(BrandingService);
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly draggingField = signal<BrandingImageField | null>(null);
  readonly uploadError = signal<string | null>(null);
  readonly imageFields: { key: BrandingImageField; label: string; hint: string }[] = [
    { key: 'logoUrl', label: 'text.logo-url', hint: 'text.logo-url-hint' },
    { key: 'largeLogoUrl', label: 'text.large-logo-url', hint: 'text.large-logo-url-hint' },
    { key: 'outlineLogoUrl', label: 'text.outline-logo-url', hint: 'text.outline-logo-url-hint' },
  ];
  draft: Branding = { ...this.brandingService.branding() };
  private _dirty = false;

  constructor() {
    effect(() => {
      const current = this.brandingService.branding();
      if (!this._dirty) {
        this.draft = { ...current };
      }
    });
  }

  /** Marks the branding draft as dirty (unsaved changes). */
  markDirty(): void {
    this._dirty = true;
  }

  /** Handles drag over on an image dropzone. */
  handleDragOver(event: DragEvent, field: BrandingImageField): void {
    event.preventDefault();
    this.draggingField.set(field);
  }

  /** Clears the dragged field state. */
  clearDraggingField(): void {
    this.draggingField.set(null);
  }

  /** Handles drop on an image dropzone. */
  handleDrop(event: DragEvent, field: BrandingImageField): void {
    event.preventDefault();
    this.clearDraggingField();
    const image = event.dataTransfer?.files.item(0);
    if (image) {
      this.uploadImage(image, field);
    }
  }

  /** Handles file selection from an image input. */
  handleFileSelection(event: Event, field: BrandingImageField): void {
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
  private uploadImage(image: File, field: BrandingImageField): void {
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
}




