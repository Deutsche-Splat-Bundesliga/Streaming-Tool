import { Component, inject, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule } from '@angular/material/dialog';
import { BroadcastStateService } from '../../../../services/broadcast-state';
import { BroadcastState } from '../../../../models/broadcast-state';
import { TranslocoDirective } from '@jsverse/transloco';

/**
 * Tab for streamer and commentator settings.
 */
@Component({
  selector: 'app-streamer-comms-tab',
  imports: [MatDialogModule, FormsModule, TranslocoDirective],
  templateUrl: './streamer-comms-tab.html',
  styleUrl: './streamer-comms-tab.scss',
})
export class StreamerCommsTab {
  /** Service that manages broadcast state and division data. */
  stateService: BroadcastStateService = inject(BroadcastStateService);

  /** Writable signal representing the current broadcast state. */
  state: WritableSignal<BroadcastState> = this.stateService.state;
}




