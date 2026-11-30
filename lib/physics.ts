
export type PhysicsConfig = {
  displacement: number;
  cylinders: number;
  rpm: number;
  boost: number;
  ambientPressure: number;
  ambientTemperature: number;
  volumetricEfficiency: number;
  compressorEfficiency: number;
  intercoolerEfficiency: number;
  turboFlowLimit: number;
  fuelType: "petrol" | "diesel" | "e85";
  airFuelRatio: number;
  fuelCapacityKgH: number;
  thermalEfficiency: number;
};

export function calculatePhysics(config: PhysicsConfig) {
  const {
    displacement,
    cylinders,
    rpm,
    boost,
    ambientPressure,
    ambientTemperature,
    volumetricEfficiency,
    compressorEfficiency,
    intercoolerEfficiency,
    turboFlowLimit,
    fuelType,
    airFuelRatio,
    fuelCapacityKgH,
    thermalEfficiency,
  } = config;

  const clamp = (n: number, min: number, max: number) =>
    Math.min(max, Math.max(min, n));

  const ambientBar = Math.max(0.5, ambientPressure);
  const boostBar = Math.max(0, boost);

  const manifoldPressure = ambientBar + boostBar;

  const pressureRatio = manifoldPressure / ambientBar;

  const ambientKelvin = Math.max(
    200,
    ambientTemperature + 273.15
  );

  const gamma = 1.4;

  const compressorOutletKelvin =
    ambientKelvin *
    (
      1 +
      (
        Math.pow(pressureRatio, (gamma - 1) / gamma) - 1
      ) /
      clamp(compressorEfficiency, 0.4, 1)
    );

  const intakeKelvin =
    ambientKelvin +
    (compressorOutletKelvin - ambientKelvin) *
    (1 - clamp(intercoolerEfficiency, 0, 1));

  const airDensity =
    manifoldPressure * 100000 /
    (287.05 * intakeKelvin);

  // Four-stroke engine volume flow.
  const volumeFlow =
    Math.max(0, displacement) / 1000 *
    Math.max(0, rpm) / 120 *
    clamp(volumetricEfficiency, 0.1, 1.5);

  const requestedAirKgS = volumeFlow * airDensity;

  // Simplified compressor flow ceiling.
  const maxAirKgS =
    Math.max(0, turboFlowLimit) * 0.45359237 / 60;

  const airKgS = Math.min(
    requestedAirKgS,
    maxAirKgS
  );

  const requiredFuelKgH =
    airKgS / Math.max(1, airFuelRatio) * 3600;

  const actualFuelKgH = Math.min(
    requiredFuelKgH,
    Math.max(0, fuelCapacityKgH)
  );

  const fuelEnergyMJkg =
    fuelType === "diesel"
      ? 42.6
      : fuelType === "e85"
        ? 29.2
        : 43;

  const powerKw =
    actualFuelKgH *
    fuelEnergyMJkg /
    3.6 *
    clamp(thermalEfficiency, 0.1, 0.5);

  const powerHp = powerKw / 0.745699872;

  const torqueNm =
    rpm > 0
      ? powerKw * 9549.3 / rpm
      : 0;

  const bmepBar =
    displacement > 0
      ? 0.1256637 * torqueNm / displacement
      : 0;

  const fuelDensity =
    fuelType === "diesel"
      ? 0.835
      : fuelType === "e85"
        ? 0.785
        : 0.745;

  const fuelLitresHour =
    actualFuelKgH / fuelDensity;

  const injectorCcMin =
    fuelLitresHour * 1000 /
    (60 * Math.max(1, cylinders) * 0.8);

  return {
    powerHp: Math.round(powerHp),
    powerKw: Math.round(powerKw),
    torqueNm: Math.round(torqueNm),

    pressureRatio,
    manifoldPressure,

    compressorTemperature:
      compressorOutletKelvin - 273.15,

    intakeTemperature:
      intakeKelvin - 273.15,

    airDensity,

    requestedAirflowGs:
      requestedAirKgS * 1000,

    airflowGs:
      airKgS * 1000,

    airflowLbMin:
      airKgS * 60 / 0.45359237,

    requiredFuelKgH,
    actualFuelKgH,
    fuelLitresHour,

    injectorCcMin:
      fuelType === "diesel"
        ? null
        : injectorCcMin,

    bmepBar,

    turboLimited:
      requestedAirKgS > maxAirKgS,

    fuelLimited:
      requiredFuelKgH > fuelCapacityKgH,
  };
}
