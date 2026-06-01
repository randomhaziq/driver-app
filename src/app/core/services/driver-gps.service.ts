import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  DriverBus,
  DriverLocationPayload,
  TrackingEvent,
  TripRecord,
} from '../models/driver.models';

@Injectable({
  providedIn: 'root',
})
export class DriverGpsService {
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private simulatedIndex = 0;

  startTracking(
    trip: TripRecord,
    bus: DriverBus,
    updateIntervalSeconds: number
  ): Observable<TrackingEvent> {
    return new Observable<TrackingEvent>((subscriber) => {
      const emitLocation = async () => {
        const event = await this.resolveTrackingEvent(trip, bus);
        subscriber.next(event);
      };

      void emitLocation();
      this.intervalId = setInterval(() => {
        void emitLocation();
      }, updateIntervalSeconds * 1000);

      return () => this.stopTracking();
    });
  }

  stopTracking(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  private async resolveTrackingEvent(
    trip: TripRecord,
    bus: DriverBus
  ): Promise<TrackingEvent> {
    try {
      const position = await this.getCurrentPosition();
      return {
        mode: 'gps',
        payload: this.createPayload(
          trip,
          bus.id,
          position.coords.latitude,
          position.coords.longitude
        ),
      };
    } catch {
      const nextPoint = bus.routePath[this.simulatedIndex % bus.routePath.length];
      this.simulatedIndex += 1;

      return {
        mode: 'simulation',
        payload: this.createPayload(
          trip,
          bus.id,
          nextPoint.latitude,
          nextPoint.longitude
        ),
      };
    }
  }

  private createPayload(
    trip: TripRecord,
    busId: string,
    latitude: number,
    longitude: number
  ): DriverLocationPayload {
    return {
      tripId: trip.id,
      busId,
      latitude,
      longitude,
      recordedAt: new Date().toISOString(),
    };
  }

  private getCurrentPosition(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported on this device.'));
        return;
      }

      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 5000,
        maximumAge: 0,
      });
    });
  }
}
