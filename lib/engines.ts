
export type Engine = {
  name: string;
  fuel: "petrol" | "diesel";
  litres: number;
  cylinders: number;
  kw: number;
  torque: number;
  powerRpm: number;
  torqueRpm: number;
  maxRpm: number;
  stockBoost: number;
};

export const engines: Engine[] = [
  // PETROL
  { name: "M20B25", fuel: "petrol", litres: 2.5, cylinders: 6, kw: 125, torque: 222, powerRpm: 5800, torqueRpm: 4300, maxRpm: 6500, stockBoost: 0 },
  { name: "M30B30", fuel: "petrol", litres: 3.0, cylinders: 6, kw: 138, torque: 260, powerRpm: 5800, torqueRpm: 4000, maxRpm: 6200, stockBoost: 0 },
  { name: "M30B35", fuel: "petrol", litres: 3.4, cylinders: 6, kw: 155, torque: 305, powerRpm: 5700, torqueRpm: 4000, maxRpm: 6200, stockBoost: 0 },
  { name: "M50B20", fuel: "petrol", litres: 2.0, cylinders: 6, kw: 110, torque: 190, powerRpm: 6000, torqueRpm: 4700, maxRpm: 6500, stockBoost: 0 },
  { name: "M50B25", fuel: "petrol", litres: 2.5, cylinders: 6, kw: 141, torque: 245, powerRpm: 6000, torqueRpm: 4700, maxRpm: 6500, stockBoost: 0 },
  { name: "M52B28", fuel: "petrol", litres: 2.8, cylinders: 6, kw: 142, torque: 280, powerRpm: 5300, torqueRpm: 3950, maxRpm: 6500, stockBoost: 0 },
  { name: "M54B30", fuel: "petrol", litres: 3.0, cylinders: 6, kw: 170, torque: 300, powerRpm: 5900, torqueRpm: 3500, maxRpm: 6500, stockBoost: 0 },
  { name: "S50B32", fuel: "petrol", litres: 3.2, cylinders: 6, kw: 236, torque: 350, powerRpm: 7400, torqueRpm: 3250, maxRpm: 7600, stockBoost: 0 },
  { name: "S54B32", fuel: "petrol", litres: 3.2, cylinders: 6, kw: 252, torque: 365, powerRpm: 7900, torqueRpm: 4900, maxRpm: 8000, stockBoost: 0 },

  // DIESEL
  { name: "M51D25 TD", fuel: "diesel", litres: 2.5, cylinders: 6, kw: 85, torque: 222, powerRpm: 4800, torqueRpm: 1900, maxRpm: 5000, stockBoost: 0.8 },
  { name: "M51D25 TDS", fuel: "diesel", litres: 2.5, cylinders: 6, kw: 105, torque: 260, powerRpm: 4800, torqueRpm: 2200, maxRpm: 5000, stockBoost: 1.0 },
  { name: "M47D20", fuel: "diesel", litres: 2.0, cylinders: 4, kw: 100, torque: 280, powerRpm: 4000, torqueRpm: 1750, maxRpm: 4700, stockBoost: 1.1 },
  { name: "M47TU", fuel: "diesel", litres: 2.0, cylinders: 4, kw: 110, torque: 330, powerRpm: 4000, torqueRpm: 2000, maxRpm: 4700, stockBoost: 1.2 },
  { name: "M57D30", fuel: "diesel", litres: 2.9, cylinders: 6, kw: 135, torque: 390, powerRpm: 4000, torqueRpm: 1750, maxRpm: 4700, stockBoost: 1.2 },
  { name: "M57TU", fuel: "diesel", litres: 3.0, cylinders: 6, kw: 160, torque: 500, powerRpm: 4000, torqueRpm: 2000, maxRpm: 4800, stockBoost: 1.4 },
  { name: "M57TU2", fuel: "diesel", litres: 3.0, cylinders: 6, kw: 170, torque: 500, powerRpm: 4000, torqueRpm: 1750, maxRpm: 4800, stockBoost: 1.5 },
  { name: "M57TU2 TOP", fuel: "diesel", litres: 3.0, cylinders: 6, kw: 210, torque: 580, powerRpm: 4400, torqueRpm: 1750, maxRpm: 4900, stockBoost: 1.8 },
  { name: "N57D30", fuel: "diesel", litres: 3.0, cylinders: 6, kw: 180, torque: 540, powerRpm: 4000, torqueRpm: 1750, maxRpm: 4800, stockBoost: 1.5 },
  { name: "N57 TOP", fuel: "diesel", litres: 3.0, cylinders: 6, kw: 230, torque: 630, powerRpm: 4400, torqueRpm: 1500, maxRpm: 5000, stockBoost: 2.0 },
];

export const kwToHp = (kw: number) => kw / 0.745699872;
export const hpToKw = (hp: number) => hp * 0.745699872;
