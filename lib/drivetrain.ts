
export type TorquePoint = {
  rpm: number;
  torque: number;
};

export type VehicleConfig = {
  weight: number;
  gears: number[];
  finalDrive: number;
  tireWidth: number;
  tireProfile: number;
  wheelDiameter: number;
  drivetrainLoss: number;
  tractionCoefficient: number;
  dragCoefficient: number;
  frontalArea: number;
  rollingResistance: number;
  idleRpm: number;
  maxRpm: number;
  shiftTime: number;
  torqueCurve: TorquePoint[];
};

export function calculateDrivetrain(c: VehicleConfig) {
  const gravity = 9.81;
  const airDensity = 1.225;

  const tireDiameter =
    (
      c.wheelDiameter * 25.4 +
      2 * c.tireWidth * c.tireProfile / 100
    ) / 1000;

  const tireRadius = tireDiameter / 2;
  const circumference = Math.PI * tireDiameter;

  const curve = [...c.torqueCurve].sort(
    (a, b) => a.rpm - b.rpm
  );

  function torqueAt(rpm: number) {
    if (!curve.length) return 0;

    if (rpm <= curve[0].rpm) {
      return curve[0].torque;
    }

    for (let i = 0; i < curve.length - 1; i++) {
      const a = curve[i];
      const b = curve[i + 1];

      if (rpm >= a.rpm && rpm <= b.rpm) {
        const fraction =
          (rpm - a.rpm) / Math.max(1, b.rpm - a.rpm);

        return a.torque +
          (b.torque - a.torque) * fraction;
      }
    }

    return curve[curve.length - 1].torque;
  }

  function speedAtRpm(rpm: number, gear: number) {
    return rpm /
      (gear * c.finalDrive) *
      circumference *
      60 / 1000;
  }

  const gearSpeeds = c.gears.map((ratio, index) => ({
    gear: index + 1,
    ratio,
    speed: speedAtRpm(c.maxRpm, ratio),
    rpmAfterShift:
      index < c.gears.length - 1
        ? c.maxRpm * c.gears[index + 1] / ratio
        : null,
  }));

  const peakTorque = Math.max(
    0,
    ...curve.map(p => p.torque)
  );

  const peakKw = Math.max(
    0,
    ...curve.map(p => p.torque * p.rpm / 9549.3)
  );

  const peakHp = peakKw / 0.745699872;

  const tractionLimit =
    c.weight * gravity * c.tractionCoefficient;

  const dt = 0.02;

  let speed = 0;
  let distance = 0;
  let time = 0;
  let gearIndex = 0;
  let shiftRemaining = 0;

  let zeroTo100: number | null = null;
  let zeroTo200: number | null = null;
  let hundredTo200: number | null = null;
  let quarterMile: number | null = null;
  let quarterMileSpeed: number | null = null;

  let maximumSpeed = 0;

  const history: {
    time: number;
    speed: number;
    distance: number;
    gear: number;
    rpm: number;
    acceleration: number;
  }[] = [];

  for (let step = 0; step < 6000; step++) {
    const ratio = c.gears[gearIndex];

    let rpm =
      speed / circumference *
      60 *
      ratio *
      c.finalDrive;

    rpm = Math.max(c.idleRpm, rpm);

    if (
      rpm >= c.maxRpm &&
      gearIndex < c.gears.length - 1 &&
      shiftRemaining <= 0
    ) {
      gearIndex++;
      shiftRemaining = c.shiftTime;
    }

    const currentRatio = c.gears[gearIndex];

    rpm = Math.max(
      c.idleRpm,
      speed / circumference *
      60 *
      currentRatio *
      c.finalDrive
    );

    let wheelTorque =
      torqueAt(rpm) *
      currentRatio *
      c.finalDrive *
      (1 - c.drivetrainLoss);

    if (shiftRemaining > 0) {
      wheelTorque = 0;
      shiftRemaining -= dt;
    }

    if (rpm > c.maxRpm) {
      wheelTorque = 0;
    }

    const driveForce = Math.min(
      wheelTorque / tireRadius,
      tractionLimit
    );

    const aerodynamicDrag =
      0.5 *
      airDensity *
      c.dragCoefficient *
      c.frontalArea *
      speed * speed;

    const rollingDrag =
      c.rollingResistance *
      c.weight *
      gravity;

    const acceleration =
      (driveForce - aerodynamicDrag - rollingDrag) /
      c.weight;

    const previousSpeed = speed;
    const previousDistance = distance;

    speed = Math.max(0, speed + acceleration * dt);

    distance += (previousSpeed + speed) / 2 * dt;
    time += dt;

    const kmh = speed * 3.6;
    const previousKmh = previousSpeed * 3.6;

    maximumSpeed = Math.max(maximumSpeed, kmh);

    function crossing(target: number) {
      return time - dt +
        dt * (target - previousKmh) /
        Math.max(0.000001, kmh - previousKmh);
    }

    if (zeroTo100 === null && kmh >= 100) {
      zeroTo100 = crossing(100);
    }

    if (zeroTo200 === null && kmh >= 200) {
      zeroTo200 = crossing(200);

      if (zeroTo100 !== null) {
        hundredTo200 = zeroTo200 - zeroTo100;
      }
    }

    if (quarterMile === null && distance >= 402.336) {
      const fraction =
        (402.336 - previousDistance) /
        Math.max(0.000001, distance - previousDistance);

      quarterMile = time - dt + dt * fraction;

      quarterMileSpeed =
        previousKmh + (kmh - previousKmh) * fraction;
    }

    if (step % 10 === 0) {
      history.push({
        time: Number(time.toFixed(2)),
        speed: Number(kmh.toFixed(1)),
        distance: Number(distance.toFixed(1)),
        gear: gearIndex + 1,
        rpm: Math.round(rpm),
        acceleration: Number(acceleration.toFixed(2)),
      });
    }
  }

  return {
    tireDiameter,
    circumference,
    gearSpeeds,
    peakHp,
    peakKw,
    peakTorque,
    powerToWeight: peakHp / c.weight * 1000,
    zeroTo100,
    zeroTo200,
    hundredTo200,
    quarterMile,
    quarterMileSpeed,
    maximumSpeed,
    history,
  };
}
