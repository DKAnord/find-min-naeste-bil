import type { CarTrim } from '../../types/car';
import { EV_CARS } from './ev';
import { ICE_HYBRID_CARS } from './ice-hybrid';

/**
 * Abstraction layer for car data access.
 * Currently backed by curated local static datasets; designed so a future
 * Capacitor/offline SQLite cache or remote Danish car API can be swapped in
 * without touching the matching engine or UI components.
 */
export interface CarDataProvider {
  readonly sourceName: string;
  getAllCars(): CarTrim[];
  getCarById(id: string): CarTrim | undefined;
}

export const ALL_CARS: CarTrim[] = [...EV_CARS, ...ICE_HYBRID_CARS];

export class StaticCarDataProvider implements CarDataProvider {
  readonly sourceName = 'Kurateret dansk bildatabase (2025/2026)';
  private readonly cars: CarTrim[];
  private readonly byId: Map<string, CarTrim>;

  constructor(cars: CarTrim[] = ALL_CARS) {
    this.cars = cars;
    this.byId = new Map(cars.map((car) => [car.id, car]));
  }

  getAllCars(): CarTrim[] {
    return this.cars;
  }

  getCarById(id: string): CarTrim | undefined {
    return this.byId.get(id);
  }
}

export const defaultCarDataProvider: CarDataProvider = new StaticCarDataProvider(ALL_CARS);
export { EV_CARS, ICE_HYBRID_CARS };
