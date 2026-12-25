import { Component, inject, OnDestroy, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule } from '@angular/material/dialog';
import { BroadcastStateService } from '../../../../services/broadcast-state';
import { BroadcastState } from '../../../../models/broadcast-state';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { LogService } from '../../../../services/log';
import { LogScope } from '../../../../models/log-scope';
import { Ajv } from 'ajv';
import { MapState } from '../../../../models/map-state';
import { SetDataExportSchema } from '../../../../types/ajv-schemas/set-data-import-export';
import { NotificationManager } from '../../../../services/notification-manager';
import { NotificationType } from '../../../../enums/notification-type';

/**
 * Tab for tournament settings: format, start time, and set data import/export.
 */
@Component({
  selector: 'app-tournament-tab',
  imports: [MatDialogModule, FormsModule, TranslocoDirective],
  templateUrl: './tournament-tab.html',
  styleUrl: './tournament-tab.scss',
})
export class TournamentTab implements OnDestroy {
  private readonly _ajv = new Ajv();
  private readonly _translocoService: TranslocoService = inject(TranslocoService);
  private readonly _log: LogService = inject(LogService);
  private readonly _scope: LogScope = this._log.beginScope('TournamentTab');
  private _notificationManager: NotificationManager = inject(NotificationManager);

  /** Service that manages broadcast state and division data. */
  stateService: BroadcastStateService = inject(BroadcastStateService);

  /** Writable signal representing the current broadcast state. */
  state: WritableSignal<BroadcastState> = this.stateService.state;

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

  /** Angular lifecycle hook called when the component is destroyed. */
  ngOnDestroy(): void {
    this._log.trace('TournamentTab destroyed');
    this._scope.dispose();
  }
}




