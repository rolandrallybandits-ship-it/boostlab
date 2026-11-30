
import { Engine, kwToHp } from "./engines";

export type SimulationConfig = {
  engine: Engine;
  boost: number;
  efficiency: number;
  spoolRpm: number;
  weight: number;
  fuelMultiplier: number;
  drivetrainLoss: number;
};

export function simulate(config: SimulationConfig) {
  const {
    engine,
    boost,
    efficiency,
    spoolRpm,
    weight,
    fuelMultiplier,
    drivetrainLoss,
  } = config;

  const atmosphericPressure = 1.01325;

  const pressureRatio =
    (atmosphericPressure + Math.max(0, boost)) /
    (atmosphericPressure + engine.stockBoost);

  const airMultiplier =
    1 + (pressureRatio - 1) * efficiency;

  const gain = Math.max(
    0,
    engine.fuel === "diesel"
      ? Math.min(airMultiplier, fuelMultiplier)
      : airMultiplier
  );

  const torqueAtPowerRpm =
    engine.kw * 9549.3 / engine.powerRpm;

  const points = [
    { rpm: 800, torque: engine.torque * 0.35 },
    {
      rpm: engine.torqueRpm,
      torque: engine.torque,
    },
    {
      rpm: engine.powerRpm,
      torque: torqueAtPowerRpm,
    },
    {
      rpm: engine.maxRpm,
      torque: Math.min(
        torqueAtPowerRpm * 0.75,
        engine.kw * 9549.3 / engine.maxRpm
      ),
    },
  ];

  function stockTorqueAt(rpm: number) {
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];

      if (rpm >= a.rpm && rpm <= b.rpm) {
        const t = (rpm - a.rpm) / (b.rpm - a.rpm);

        return a.torque + (b.torque - a.torque) * t;
      }
    }

    return 0;
  }

  const rpmValues = new Set<number>();

  for (let rpm = 1000; rpm <= engine.maxRpm; rpm += 100) {
    rpmValues.add(rpm);
  }

  rpmValues.add(engine.torqueRpm);
  rpmValues.add(engine.powerRpm);
  rpmValues.add(engine.maxRpm);

  const dyno = [...rpmValues]
    .sort((a, b) => a - b)
    .map(rpm => {
      const stockTorque = stockTorqueAt(rpm);

      const spool =
        1 / (1 + Math.exp(-(rpm - spoolRpm) / 350));

      const modifiedTorque =
        stockTorque * (1 + (gain - 1) * spool);

      const stockKw = stockTorque * rpm / 9549.3;
      const modifiedKw = modifiedTorque * rpm / 9549.3;

      return {
        rpm,
        stockHp: kwToHp(stockKw),
        modifiedHp: kwToHp(modifiedKw),
        modifiedKw,
        torque: modifiedTorque,
      };
    });

  const peakPower = dyno.reduce((a, b) =>
    b.modifiedKw > a.modifiedKw ? b : a
  );

  const peakTorque = dyno.reduce((a, b) =>
    b.torque > a.torque ? b : a
  );

  const hp = peakPower.modifiedHp;
  const kw = peakPower.modifiedKw;

  const wheelHp =
    hp * (1 - Math.min(0.5, Math.max(0, drivetrainLoss)));

  return {
    hp: Math.round(hp),
    kw: Math.round(kw),
    torque: Math.round(peakTorque.torque),
    powerRpm: peakPower.rpm,
    torqueRpm: peakTorque.rpm,
    wheelHp: Math.round(wheelHp),
    powerToWeight: Math.round(hp / Math.max(weight, 1) * 1000),
    pressureRatio,
    dyno,
  };
}
