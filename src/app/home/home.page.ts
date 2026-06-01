import { CommonModule } from '@angular/common';
import { Component, OnDestroy, inject } from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  IonBadge,
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonChip,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonSelect,
  IonSelectOption,
  IonText,
  IonTitle,
  IonToolbar,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  busOutline,
  locateOutline,
  logInOutline,
  logOutOutline,
  navigateOutline,
  mapOutline,
  pauseCircleOutline,
  pinOutline,
  playCircleOutline,
  refreshOutline,
  timeOutline,
} from 'ionicons/icons';
import { Subscription } from 'rxjs';
import {
  DriverBus,
  DriverLocationPayload,
  DriverSession,
  TripRecord,
} from '../core/models/driver.models';
import { DriverApiService } from '../core/services/driver-api.service';
import { DriverGpsService } from '../core/services/driver-gps.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    IonBadge,
    IonButton,
    IonCard,
    IonCardContent,
    IonCardHeader,
    IonCardSubtitle,
    IonCardTitle,
    IonChip,
    IonContent,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonNote,
    IonSelect,
    IonSelectOption,
    IonText,
    IonTitle,
    IonToolbar,
  ],
})
export class HomePage implements OnDestroy {
  private readonly fb = inject(FormBuilder);
  private readonly toastController = inject(ToastController);
  private readonly driverApi = inject(DriverApiService);
  private readonly driverGps = inject(DriverGpsService);
  private tripSubscription?: Subscription;

  readonly loginForm = this.fb.nonNullable.group({
    email: ['driver@campus.edu', [Validators.required, Validators.email]],
    password: ['password123', [Validators.required, Validators.minLength(6)]],
  });

  readonly tripForm = this.fb.nonNullable.group({
    busId: ['', Validators.required],
    updateInterval: [5, Validators.required],
  });

  session: DriverSession | null = null;
  buses: DriverBus[] = [];
  activeTrip: TripRecord | null = null;
  latestLocation: DriverLocationPayload | null = null;
  locationHistory: DriverLocationPayload[] = [];
  isLoggingIn = false;
  isStartingTrip = false;
  isTracking = false;
  trackerMode: 'gps' | 'simulation' | 'idle' = 'idle';
  gpsStatus = 'Ready to start trip';
  readonly demoCredentials = {
    email: 'driver@campus.edu',
    password: 'password123',
  };

  constructor() {
    addIcons({
      busOutline,
      locateOutline,
      logInOutline,
      logOutOutline,
      navigateOutline,
      mapOutline,
      pauseCircleOutline,
      pinOutline,
      playCircleOutline,
      refreshOutline,
      timeOutline,
    });
  }

  async login(): Promise<void> {
    if (this.loginForm.invalid || this.isLoggingIn) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoggingIn = true;
    const credentials = this.loginForm.getRawValue();

    this.driverApi.login(credentials).subscribe({
      next: async (session) => {
        this.session = session;
        this.buses = session.assignedBuses;
        if (this.buses.length > 0) {
          this.tripForm.patchValue({ busId: this.buses[0].id });
        }
        this.isLoggingIn = false;
        await this.presentToast(`Welcome back, ${session.name}.`);
      },
      error: async (error: Error) => {
        this.isLoggingIn = false;
        await this.presentToast(error.message, 'danger');
      },
    });
  }

  async logout(): Promise<void> {
    this.stopTracking();
    this.session = null;
    this.buses = [];
    this.activeTrip = null;
    this.latestLocation = null;
    this.locationHistory = [];
    this.trackerMode = 'idle';
    this.gpsStatus = 'Ready to start trip';
    this.tripForm.reset({ busId: '', updateInterval: 5 });
    await this.presentToast('Driver session cleared.');
  }

  async startTrip(): Promise<void> {
    if (!this.session || this.tripForm.invalid || this.isStartingTrip) {
      this.tripForm.markAllAsTouched();
      return;
    }

    this.isStartingTrip = true;
    const selectedBus = this.selectedBus;

    if (!selectedBus) {
      this.isStartingTrip = false;
      await this.presentToast('Select a bus before starting the trip.', 'warning');
      return;
    }

    this.driverApi.startTrip(selectedBus, this.session.id).subscribe({
      next: async (trip) => {
        this.activeTrip = trip;
        this.isStartingTrip = false;
        this.gpsStatus = 'Trip is active. Start location sharing.';
        await this.presentToast(`Trip started for ${selectedBus.busCode}.`, 'success');
      },
      error: async (error: Error) => {
        this.isStartingTrip = false;
        await this.presentToast(error.message, 'danger');
      },
    });
  }

  async beginTracking(): Promise<void> {
    if (!this.activeTrip || !this.selectedBus || this.isTracking) {
      return;
    }

    this.isTracking = true;
    this.gpsStatus = 'Requesting location permission...';
    this.tripSubscription = this.driverGps
      .startTracking(this.activeTrip, this.selectedBus, this.tripForm.getRawValue().updateInterval)
      .subscribe({
        next: async (event) => {
          this.trackerMode = event.mode;
          this.latestLocation = event.payload;
          this.locationHistory = [event.payload, ...this.locationHistory].slice(0, 6);
          this.gpsStatus =
            event.mode === 'gps'
              ? 'Live GPS updates are being sent.'
              : 'Simulation mode is active because device GPS is unavailable.';

          this.driverApi.sendLocation(event.payload).subscribe();
        },
        error: async (error: Error) => {
          this.isTracking = false;
          this.gpsStatus = 'Unable to send location updates.';
          await this.presentToast(error.message, 'danger');
        },
      });

    await this.presentToast('Location sharing started.', 'success');
  }

  stopTracking(): void {
    this.tripSubscription?.unsubscribe();
    this.tripSubscription = undefined;
    this.driverGps.stopTracking();
    this.isTracking = false;
    if (this.activeTrip) {
      this.gpsStatus = 'Trip active, location sharing paused.';
    }
  }

  get selectedBus(): DriverBus | undefined {
    const busId = this.tripForm.getRawValue().busId;
    return this.buses.find((bus) => bus.id === busId);
  }

  get canStartTrip(): boolean {
    return !!this.session && !this.activeTrip && this.tripForm.valid;
  }

  get canTrack(): boolean {
    return !!this.activeTrip && !this.isTracking;
  }

  get updatesSent(): number {
    return this.locationHistory.length;
  }

  trackByTimestamp(_: number, item: DriverLocationPayload): string {
    return item.recordedAt;
  }

  ngOnDestroy(): void {
    this.stopTracking();
  }

  private async presentToast(
    message: string,
    color: 'success' | 'warning' | 'danger' | 'primary' = 'primary'
  ): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 2200,
      color,
      position: 'top',
    });

    await toast.present();
  }
}
