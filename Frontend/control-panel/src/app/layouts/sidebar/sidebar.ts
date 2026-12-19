import {
  Component,
  inject,
  WritableSignal,
  OnInit,
  OnDestroy,
  Output,
  EventEmitter,
  Input,
  signal,
  computed,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BroadcastState } from '../../models/broadcast-state';
import { BroadcastStateService } from '../../services/broadcast-state';
import { CommentatorBoxTimeData } from '../../models/commentator-box-time-data';
import { CommentatorBoxTimeDataService } from '../../services/commentator-box-time-data';
import { LogService } from '../../services/log';
import { LogScope } from '../../models/log-scope';
import { CommBoxDisplayEvents } from '../../enums/comm-box-display-events';
import { SignalrEvents } from '../../services/signalr-events';
import { CommBoxDisplayMode } from '../../enums/comm-box-display-modes';
import { ToggleSlider } from '../../features/toggle-slider/toggle-slider';
import { MatDialog } from '@angular/material/dialog';
import { ChangeColorsDialog } from '../../dialogs/change-colors-dialog/change-colors-dialog';
import { SocialsDialog } from '../../dialogs/socials-dialog/socials-dialog';
import { TourneySettingsDialog } from '../../dialogs/tourney-settings-dialog/tourney-settings-dialog';
import { StreamerCommsDialog } from '../../dialogs/streamer-comms-dialog/streamer-comms-dialog';
import { CommBoxSettingsDialog } from '../../dialogs/comm-box-settings-dialog/comm-box-settings-dialog';
import { ApiSettingsDialog } from '../../dialogs/api-settings-dialog/api-settings-dialog';
import { SettingsDialog } from '../../dialogs/settings-dialog/settings-dialog';
import { TranslocoDirective } from '@jsverse/transloco';
import { BrandingService } from '../../services/branding';
import { BrandingDialog } from '../../dialogs/branding-dialog/branding-dialog';
import { NotificationManager } from '../../services/notification-manager';
import { NotificationType } from '../../enums/notification-type';
import { Notification as NotificationInterface } from '../../models/notification';

@Component({
  selector: 'app-sidebar',
  imports: [FormsModule, ToggleSlider, TranslocoDirective],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.scss',
})
export class Sidebar implements OnInit, OnDestroy {
  @Input() open = false;
  @Output() closeSidebar = new EventEmitter<void>();

  /**
   * Instance for transmitting SignalrEvents
   */
  private _signalrEvents: SignalrEvents = inject(SignalrEvents);

  /**
   * Logger instance for sidebar lifecycle and actions.
   */
  private readonly _log: LogService = inject(LogService);

  /**
   * Scoped logger instance used for sidebar-specific logs.
   */
  private readonly _scope: LogScope = this._log.beginScope('Sidebar');

  /**
   * Dialog material instance that handles opening and closing of dialogs
   */
  private readonly _dialog: MatDialog = inject(MatDialog);

  /**
   * Service that manages broadcast state and division data.
   */
  stateService: BroadcastStateService = inject(BroadcastStateService);
  brandingService: BrandingService = inject(BrandingService);

  /**
   * Service that manages commentator box time data.
   */
  commentatorBoxTimeDataService: CommentatorBoxTimeDataService = inject(
    CommentatorBoxTimeDataService,
  );

  /**
   * Service for managing toast notifications.
   */
  notificationManager: NotificationManager = inject(NotificationManager);

  /**
   * Writable signal representing the commentator box time data.
   */
  commentatorBoxTimeData: WritableSignal<CommentatorBoxTimeData> =
    this.commentatorBoxTimeDataService.commentatorBoxTimeData;

  /**
   * Writable signal representing the current broadcast state.
   */
  state: WritableSignal<BroadcastState> = this.stateService.state;

  /**
   * Local signal tracking whether the commentator box is manually hidden (via sidebar buttons).
   * This is separate from broadcast state - the sidebar only controls overlay visibility via SignalR,
   * not the broadcast state itself.
   */
  commBoxManualHidden: WritableSignal<boolean> = signal<boolean>(false);

  /**
   * Derived signal: true when commentator box should be highlighted as "visible/hide-able"
   * (Hide button highlighted when box is currently hidden)
   */
  commBoxIsVisibleForHighlight = computed(() => {
    return this.commBoxManualHidden();
  });

  /**
   * Derived signal: true when commentator box should be highlighted as "show-able"
   * (Show button highlighted when box is currently visible)
   */
  commBoxIsVisibleForShowHighlight = computed(() => {
    return !this.commBoxManualHidden();
  });

  /**
   * Handle click event for next color button that advances the current color id by one
   */
  handleNextColorButtonClick(): void {
    let currentColorsId = this.state().currentColorsId + 1;
    if (currentColorsId >= this.stateService.matchColors.length) {
      currentColorsId = 0;
    }

    this._log.trace('Updating match colors to next color in list', {
      previousColorsId: this.state().currentColorsId,
      currentColorsId,
    });
    this.stateService.update({ currentColorsId: currentColorsId });
  }

  /**
   * Handle click event for color settings button that opens the dialog
   */
  handleColorSettingsButtonClick(): void {
    this._dialog.closeAll();
    this._log.trace('Opening dialog for colors settings');
    this._dialog.open(ChangeColorsDialog, { panelClass: 'color-settings-dialog' });
  }

  /**
   * Handle click event for socials settings button that opens the dialog
   */
  handleSocialsSettingsButtonClick(): void {
    this._dialog.closeAll();
    this._log.trace('Opening dialog for socials settings');
    this._dialog.open(SocialsDialog, { panelClass: 'socials-dialog' });
  }

  /**
   * Handle click event for tourney settings button that opens the dialog
   */
  handleTourneySettingsButtonClick(): void {
    this._dialog.closeAll();
    this._log.trace('Opening dialog for tourney settings');
    this._dialog.open(TourneySettingsDialog, { panelClass: 'tourney-settings-dialog' });
  }

  /**
   * Handle click event for streamer and commentators button that opens the dialog
   */
  handleStreamerCommsButtonClick(): void {
    this._dialog.closeAll();
    this._log.trace('Opening dialog for setting streamer and commentators');
    this._dialog.open(StreamerCommsDialog, { panelClass: 'streamer-comms-dialog' });
  }

  /**
   * Handle click event for commentator box display settings button that opens the dialog
   */
  handleCommBoxSettingsButtonClick(): void {
    this._dialog.closeAll();
    this._log.trace('Opening dialog for commentator box display settings');
    this._dialog.open(CommBoxSettingsDialog, { panelClass: 'comm-box-settings-dialog' });
  }

  /**
   * Handle click event for API settings button that opens the dialog
   */
  handleApiSettingsButtonClick(): void {
    this._dialog.closeAll();
    this._log.trace('Opening dialog for API settings');
    this._dialog.open(ApiSettingsDialog, { panelClass: 'api-settings-dialog' });
  }

  /**
   * Handle click event for settings button that opens the dialog
   */
  handleSettingsButtonClick(): void {
    this._dialog.closeAll();
    this._log.trace('Opening dialog for settings');
    this._dialog.open(SettingsDialog, { panelClass: 'settings-dialog' });
  }

  handleBrandingSettingsButtonClick(): void {
    this._dialog.closeAll();
    this._dialog.open(BrandingDialog, { panelClass: 'branding-dialog' });
  }

  /**
   * Handle click event for the hide commentator box button
   * Only hides the commentator box in the overlay via SignalR event,
   * without changing the broadcast state.
   */
  handleHideButtonClick(): void {
    this._log.trace('Firing click event for commentator box display button to Signalr EventHub', {
      type: CommBoxDisplayEvents.CommBoxHideButtonClicked,
    });

    // Hide the commentator box in the overlay only via SignalR event.
    // Do not change broadcast state, so the box is not disabled altogether.
    this._signalrEvents.connection?.invoke(CommBoxDisplayEvents.CommBoxHideButtonClicked);

    // Update local highlight state for button toggling
    this.commBoxManualHidden.set(true);
  }

  /**
   * Handle click event for the show commentator box button
   * Only shows the commentator box in the overlay via SignalR event,
   * without changing the broadcast state.
   */
  handleShowButtonClick(): void {
    this._log.trace('Firing click event for commentator box display button to Signalr EventHub', {
      type: CommBoxDisplayEvents.CommBoxShowButtonClicked,
    });

    // Show the commentator box in the overlay only via SignalR event.
    // Do not change broadcast state, so the box is not disabled altogether.
    this._signalrEvents.connection?.invoke(CommBoxDisplayEvents.CommBoxShowButtonClicked);

    // Update local highlight state for button toggling
    this.commBoxManualHidden.set(false);
  }

  /**
   * Click event handling for the show commentator box temporarily button
   */
  handleShowTempButtonClick(): void {
    this._log.trace('Firing click event for commentator box display button to Signalr EventHub', {
      type: CommBoxDisplayEvents.CommBoxHideButtonClicked,
    });

    // Show the commentator box temporarily via SignalR
    this._signalrEvents.connection?.invoke(CommBoxDisplayEvents.CommBoxShowTempButtonClicked);

    // Show success toast notification
    this.notificationManager.createTempNotification(
      NotificationType.Success,
      'notification.commentator-box-shown-temporarily',
      5000,
    );
  }

  /**
   * Initialize the sidebar and load initial service state.
   * @returns void
   */
  ngOnInit(): void {
    this._log.info('Sidebar initializing');

    try {
      this.stateService.loadInitialState();
      this.commentatorBoxTimeDataService.loadInitialState();

      this._log.debug('Initial state load triggered', {
        hasStateService: !!this.stateService,
        hasTimeDataService: !!this.commentatorBoxTimeDataService,
      });
    } catch (err) {
      this._log.error('Sidebar initialization failed', err);
    }
  }

  /**
   * Angular lifecycle hook called when the component is destroyed.
   * @returns void
   */
  ngOnDestroy(): void {
    this._log.trace('Sidebar destroyed');
    this._scope.dispose();
  }

  /**
   * Getter that returns property of `CommBoxDisplayMode` type to access enum on HTML
   */
  get commBoxDisplayMode(): typeof CommBoxDisplayMode {
    return CommBoxDisplayMode;
  }
}
