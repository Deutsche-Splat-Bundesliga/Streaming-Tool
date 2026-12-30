import { Component, inject, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogModule } from '@angular/material/dialog';
import { SocialsService } from '../../../../services/socials';
import { Socials } from '../../../../models/socials';
import { TranslocoDirective } from '@jsverse/transloco';

/**
 * Tab for social media settings: X handle and Discord invite.
 */
@Component({
  selector: 'app-socials-tab',
  imports: [MatDialogModule, FormsModule, TranslocoDirective],
  templateUrl: './socials-tab.html',
  styleUrl: './socials-tab.scss',
})
export class SocialsTab {
  /** Service that manages social data for the sidebar. */
  socialsService: SocialsService = inject(SocialsService);

  /** Writable signal representing the current social data. */
  socials: WritableSignal<Socials> = this.socialsService.socials;
}




