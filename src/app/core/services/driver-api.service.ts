import { Injectable } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  DriverBus,
  DriverCredentials,
  DriverLocationPayload,
  DriverSession,
  TripRecord,
} from '../models/driver.models';

@Injectable({
  providedIn: 'root',
})
export class DriverApiService {
  private readonly apiBaseUrl = environment.apiBaseUrl;

  private readonly assignedBuses: DriverBus[] = [
    {
      id: 'bus-01',
      busCode: 'CAMPUS A1',
      plateNumber: 'WXY 2041',
      routeId: 'route-a',
      routeName: 'Library Loop',
      routePath: [
        { latitude: 3.1206, longitude: 101.6545 },
        { latitude: 3.1218, longitude: 101.6562 },
        { latitude: 3.1234, longitude: 101.6581 },
        { latitude: 3.1245, longitude: 101.6601 },
      ],
    },
    {
      id: 'bus-02',
      busCode: 'CAMPUS B2',
      plateNumber: 'VDD 1188',
      routeId: 'route-b',
      routeName: 'Hostel Express',
      routePath: [
        { latitude: 3.1271, longitude: 101.6624 },
        { latitude: 3.1288, longitude: 101.6642 },
        { latitude: 3.1302, longitude: 101.666 },
        { latitude: 3.132, longitude: 101.6683 },
      ],
    },
  ];

  login(credentials: DriverCredentials): Observable<DriverSession> {
    if (
      credentials.email !== 'driver@campus.edu' ||
      credentials.password !== 'password123'
    ) {
      return throwError(() => new Error('Invalid driver email or password.'));
    }

    const session: DriverSession = {
      id: 'driver-01',
      name: 'Amir Hassan',
      email: credentials.email,
      role: 'driver',
      assignedBuses: this.assignedBuses,
    };

    return of(session).pipe(delay(500));
  }

  startTrip(bus: DriverBus, driverId: string): Observable<TripRecord> {
    const trip: TripRecord = {
      id: `trip-${Date.now()}`,
      busId: bus.id,
      driverId,
      routeId: bus.routeId,
      startedAt: new Date().toISOString(),
      status: 'ACTIVE',
    };

    return of(trip).pipe(delay(400));
  }

  sendLocation(payload: DriverLocationPayload): Observable<{ success: true }> {
    void payload;
    void this.apiBaseUrl;
    return of({ success: true } as const).pipe(delay(150));
  }
}
