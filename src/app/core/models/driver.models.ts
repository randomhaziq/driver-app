export interface DriverCredentials {
  email: string;
  password: string;
}

export interface DriverBus {
  id: string;
  busCode: string;
  plateNumber: string;
  routeId: string;
  routeName: string;
  routePath: Array<{ latitude: number; longitude: number }>;
}

export interface DriverSession {
  id: string;
  name: string;
  email: string;
  role: 'driver';
  assignedBuses: DriverBus[];
}

export interface TripRecord {
  id: string;
  busId: string;
  driverId: string;
  routeId: string;
  startedAt: string;
  status: 'ACTIVE';
}

export interface DriverLocationPayload {
  tripId: string;
  busId: string;
  latitude: number;
  longitude: number;
  recordedAt: string;
}

export interface TrackingEvent {
  mode: 'gps' | 'simulation';
  payload: DriverLocationPayload;
}
