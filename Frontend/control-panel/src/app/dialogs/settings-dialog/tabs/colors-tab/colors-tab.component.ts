import { Component, inject, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule } from '@angular/material/dialog';
import { ToggleSlider } from '../../../../features/toggle-slider/toggle-slider';
import { TranslocoDirective } from '@jsverse/transloco';
import { BroadcastStateService } from '../../../../services/broadcast-state';
import { BroadcastState } from '../../../../models/broadcast-state';

/**
 * Tab for color settings: color lock and color palettes.
 */
@Component({
  selector: 'app-colors-tab',
  imports: [MatDialogModule, FormsModule, ToggleSlider, TranslocoDirective],
  templateUrl: './colors-tab.html',
  styleUrl: './colors-tab.scss',
})
export class ColorsTab {
  /** Service that manages broadcast state and division data. */
  stateService: BroadcastStateService = inject(BroadcastStateService);

  /** Writable signal representing the current broadcast state. */
  state: WritableSignal<BroadcastState> = this.stateService.state;
}




