
export type MechanicalConfig = {
  bore: number;
  stroke: number;
  cylinders: number;
  rodLength: number;
  chamberVolume: number;
  pistonVolume: number;
  gasketBore: number;
  gasketThickness: number;
  deckClearance: number;
  rpm: number;
};

export function calculateMechanical(c: MechanicalConfig) {
  const boreArea = Math.PI * Math.pow(c.bore, 2) / 4;

  const sweptVolume = boreArea * c.stroke / 1000;

  const displacementCc = sweptVolume * c.cylinders;

  const gasketVolume =
    Math.PI *
    Math.pow(c.gasketBore, 2) /
    4 *
    c.gasketThickness /
    1000;

  const deckVolume =
    boreArea * c.deckClearance / 1000;

  // Positive piston volume = dish.
  // Negative piston volume = dome.
  const clearanceVolume =
    c.chamberVolume +
    c.pistonVolume +
    gasketVolume +
    deckVolume;

  const compressionRatio =
    clearanceVolume > 0
      ? (sweptVolume + clearanceVolume) / clearanceVolume
      : null;

  const rodRatio = c.rodLength / c.stroke;

  const meanPistonSpeed =
    2 * (c.stroke / 1000) * c.rpm / 60;

  const boreStrokeRatio = c.bore / c.stroke;

  const geometry =
    boreStrokeRatio > 1.02
      ? "Oversquare"
      : boreStrokeRatio < 0.98
        ? "Undersquare"
        : "Square";

  const warnings: string[] = [];

  if (clearanceVolume <= 0) {
    warnings.push("Invalid combustion clearance volume.");
  }

  if (c.gasketBore < c.bore) {
    warnings.push("Gasket bore is smaller than cylinder bore.");
  }

  if (c.rodLength <= c.stroke / 2) {
    warnings.push("Invalid connecting rod geometry.");
  }

  if (c.deckClearance < 0) {
    warnings.push(
      "Piston protrusion requires physical clearance verification."
    );
  }

  if (meanPistonSpeed > 25) {
    warnings.push(
      "High mean piston speed. Mechanical suitability is unverified."
    );
  }

  return {
    sweptVolume,
    displacementCc,
    displacementLitres: displacementCc / 1000,
    gasketVolume,
    deckVolume,
    clearanceVolume,
    compressionRatio,
    rodRatio,
    meanPistonSpeed,
    boreStrokeRatio,
    geometry,
    warnings,
  };
}
