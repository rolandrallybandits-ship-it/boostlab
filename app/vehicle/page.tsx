
"use client";

import { useState, useMemo } from "react";
import {
  Car,
  Gauge,
  Zap,
  Settings2,
  Activity,
  Timer,
  AlertTriangle,
} from "lucide-react";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import { engines } from "../../lib/engines";
import { calculateMechanical } from "../../lib/mechanical";
import { calculatePhysics } from "../../lib/physics";
import { calculateDrivetrain } from "../../lib/drivetrain";

const cars = [
  { name: "BMW E30", weight: 1200, cd: 0.38, area: 1.9 },
  { name: "BMW E34", weight: 1550, cd: 0.30, area: 2.1 },
  { name: "BMW E36", weight: 1400, cd: 0.32, area: 2.0 },
  { name: "BMW E39", weight: 1650, cd: 0.30, area: 2.2 },
  { name: "BMW E46", weight: 1500, cd: 0.30, area: 2.1 },
  { name: "BMW E60", weight: 1750, cd: 0.29, area: 2.3 },
  { name: "BMW E90", weight: 1550, cd: 0.29, area: 2.2 },
  { name: "BMW F10", weight: 1800, cd: 0.28, area: 2.3 },
];

const gearboxes = [
  {
    name: "5-speed manual concept",
    ratios: [3.83, 2.20, 1.40, 1.00, 0.81],
  },
  {
    name: "ZF 5-speed concept",
    ratios: [4.21, 2.49, 1.66, 1.24, 1.00],
  },
  {
    name: "6-speed manual concept",
    ratios: [4.35, 2.50, 1.66, 1.23, 1.00, 0.85],
  },
  {
    name: "Diesel 6-speed concept",
    ratios: [5.08, 2.80, 1.78, 1.26, 1.00, 0.84],
  },
  {
    name: "8-speed automatic concept",
    ratios: [4.71, 3.14, 2.11, 1.67, 1.29, 1.00, 0.84, 0.67],
  },
];

const geometry: Record<string, [number, number]> = {
  M20B25: [84, 75],
  M30B30: [89, 80],
  M30B35: [92, 86],
  M50B20: [80, 66],
  M50B25: [84, 75],
  M52B28: [84, 84],
  M54B30: [84, 89.6],
  S50B32: [86.4, 91],
  S54B32: [87, 91],
  "M51D25 TD": [80, 82.8],
  "M51D25 TDS": [80, 82.8],
  M47D20: [84, 88],
  M47TU: [84, 90],
  M57D30: [84, 88],
  M57TU: [84, 90],
  M57TU2: [84, 90],
  "M57TU2 TOP": [84, 90],
  N57D30: [84, 90],
  "N57 TOP": [84, 90],
};

const panel =
  "min-w-0 rounded-2xl border border-slate-800 bg-[#10141d] p-5";

const inputStyle =
  "mt-2 w-full rounded-lg border border-slate-700 bg-[#090c12] px-4 py-3 text-white outline-none focus:border-orange-500";

function Control({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <div className="flex justify-between gap-3 text-sm">
        <span className="text-slate-400">{label}</span>
        <span className="font-bold text-orange-400">
          {Number(value.toFixed(2))} {unit}
        </span>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        className="mt-3 w-full accent-orange-500"
      />
    </label>
  );
}

export default function VehiclePage() {
  const [carName, setCarName] = useState("BMW E34");
  const [engineName, setEngineName] = useState("M30B30");
  const [gearboxName, setGearboxName] =
    useState(gearboxes[0].name);

  const [weight, setWeight] = useState(1550);
  const [cd, setCd] = useState(0.30);
  const [area, setArea] = useState(2.1);

  const [bore, setBore] = useState(89);
  const [stroke, setStroke] = useState(80);
  const [chamber, setChamber] = useState(50);
  const [dish, setDish] = useState(5);
  const [rod, setRod] = useState(135);

  const [boost, setBoost] = useState(0.7);
  const [spool, setSpool] = useState(3500);
  const [maxRpm, setMaxRpm] = useState(6200);
  const [flowLimit, setFlowLimit] = useState(45);
  const [fuelCapacity, setFuelCapacity] = useState(100);

  const [ve, setVe] = useState(90);
  const [thermalEfficiency, setThermalEfficiency] = useState(28);

  const [finalDrive, setFinalDrive] = useState(3.46);
  const [tireWidth, setTireWidth] = useState(225);
  const [tireProfile, setTireProfile] = useState(40);
  const [wheelDiameter, setWheelDiameter] = useState(18);

  const [traction, setTraction] = useState(0.65);
  const [loss, setLoss] = useState(15);
  const [shiftTime, setShiftTime] = useState(0.35);

  const engine = engines.find(e => e.name === engineName)!;

  const gearbox = gearboxes.find(
    g => g.name === gearboxName
  )!;

  const diesel = engine.fuel === "diesel";

  function changeEngine(name: string) {
    const next = engines.find(e => e.name === name);

    if (!next) return;

    const dimensions = geometry[name] ?? [84, 84];

    setEngineName(name);
    setBore(dimensions[0]);
    setStroke(dimensions[1]);
    setMaxRpm(next.maxRpm);
    setBoost(next.stockBoost);
    setSpool(next.fuel === "diesel" ? 1800 : 3500);
    setThermalEfficiency(next.fuel === "diesel" ? 36 : 28);
  }

  const mechanical = calculateMechanical({
    bore,
    stroke,
    cylinders: engine.cylinders,
    rodLength: rod,
    chamberVolume: chamber,
    pistonVolume: dish,
    gasketBore: bore + 1,
    gasketThickness: 1.5,
    deckClearance: 0.2,
    rpm: maxRpm,
  });

  const dyno = useMemo(() => {
    const points = [];
    const rpms = new Set<number>();

    for (let rpm = 1000; rpm <= maxRpm; rpm += 100) {
      rpms.add(rpm);
    }

    rpms.add(maxRpm);

    for (const rpm of rpms) {
      const spoolFactor =
        1 / (1 + Math.exp(-(rpm - spool) / 350));

      const physics = calculatePhysics({
        displacement: mechanical.displacementLitres,
        cylinders: engine.cylinders,
        rpm,
        boost: boost * spoolFactor,
        ambientPressure: 1.01325,
        ambientTemperature: 20,
        volumetricEfficiency: ve / 100,
        compressorEfficiency: 0.72,
        intercoolerEfficiency: 0.75,
        turboFlowLimit: flowLimit,
        fuelType: engine.fuel,
        airFuelRatio: diesel ? 18 : 12,
        fuelCapacityKgH: fuelCapacity,
        thermalEfficiency: thermalEfficiency / 100,
      });

      points.push({
        rpm,
        hp: physics.powerHp,
        kw: physics.powerKw,
        torque: physics.torqueNm,
      });
    }

    return points;
  }, [
    mechanical.displacementLitres,
    engine.cylinders,
    engine.fuel,
    maxRpm,
    boost,
    spool,
    flowLimit,
    fuelCapacity,
    diesel,
    ve,
    thermalEfficiency,
  ]);

  const result = useMemo(() =>
    calculateDrivetrain({
      weight,
      gears: gearbox.ratios,
      finalDrive,
      tireWidth,
      tireProfile,
      wheelDiameter,
      drivetrainLoss: loss / 100,
      tractionCoefficient: traction,
      dragCoefficient: cd,
      frontalArea: area,
      rollingResistance: 0.015,
      idleRpm: 1000,
      maxRpm,
      shiftTime,
      torqueCurve: dyno,
    }),
    [
      weight,
      gearbox,
      finalDrive,
      tireWidth,
      tireProfile,
      wheelDiameter,
      loss,
      traction,
      cd,
      area,
      maxRpm,
      shiftTime,
      dyno,
    ]
  );

  function seconds(value: number | null) {
    return value === null
      ? "Not reached"
      : `${value.toFixed(2)} s`;
  }

  const metrics = [
    {
      label: "Engine power",
      value: `${Math.round(result.peakHp)} HP`,
      icon: Zap,
    },
    {
      label: "Engine output",
      value: `${Math.round(result.peakKw)} kW`,
      icon: Activity,
    },
    {
      label: "Peak torque",
      value: `${Math.round(result.peakTorque)} Nm`,
      icon: Gauge,
    },
    {
      label: "0–100 km/h",
      value: seconds(result.zeroTo100),
      icon: Timer,
    },
    {
      label: "100–200 km/h",
      value: seconds(result.hundredTo200),
      icon: Timer,
    },
    {
      label: "Quarter mile",
      value: seconds(result.quarterMile),
      icon: Timer,
    },
    {
      label: "Maximum modeled speed",
      value: `${Math.round(result.maximumSpeed)} km/h`,
      icon: Gauge,
    },
    {
      label: "Power to weight",
      value: `${Math.round(result.powerToWeight)} HP/t`,
      icon: Car,
    },
  ];

  return (
    <main className="min-h-screen bg-[#080b11] text-white">

      <header className="border-b border-slate-800 bg-[#10141d]">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-6 py-5">

          <Car size={36} className="text-orange-500" />

          <div>
            <h1 className="text-2xl font-black italic">
              BOOST<span className="text-orange-500">LAB</span>
            </h1>

            <p className="text-[10px] tracking-[0.3em] text-slate-500">
              COMPLETE VEHICLE SIMULATOR
            </p>
          </div>

        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">

        <p className="mb-3 text-xs font-bold tracking-[0.3em] text-orange-500">
          VEHICLE SIMULATOR V5.0
        </p>

        <h2 className="text-4xl font-black uppercase italic md:text-6xl">
          Build. Tune.{" "}
          <span className="text-orange-500">Simulate.</span>
        </h2>

        <p className="mb-8 mt-4 text-slate-400">
          Engine geometry, turbo physics, transmission
          and virtual vehicle performance.
        </p>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          {metrics.map(metric => (
            <div key={metric.label} className={panel}>

              <div className="flex justify-between gap-2">
                <p className="text-xs text-slate-400">
                  {metric.label}
                </p>

                <metric.icon size={18} className="text-orange-500" />
              </div>

              <p className="mt-4 text-2xl font-black tabular-nums">
                {metric.value}
              </p>

            </div>
          ))}

        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">

          <div className="space-y-6">

            <section className={panel}>

              <h3 className="mb-6 flex items-center gap-2 font-bold">
                <Car className="text-orange-500" />
                Vehicle setup
              </h3>

              <div className="space-y-6">

                <label className="block text-sm text-slate-400">
                  Chassis

                  <select
                    className={inputStyle}
                    value={carName}
                    onChange={e => {
                      const car = cars.find(
                        c => c.name === e.target.value
                      )!;

                      setCarName(car.name);
                      setWeight(car.weight);
                      setCd(car.cd);
                      setArea(car.area);
                    }}
                  >
                    {cars.map(car => (
                      <option key={car.name}>{car.name}</option>
                    ))}
                  </select>

                </label>

                <Control label="Vehicle weight" value={weight}
                  min={800} max={2800} step={25}
                  unit="kg" onChange={setWeight} />

                <Control label="Drag coefficient" value={cd}
                  min={0.20} max={0.65} step={0.01}
                  unit="" onChange={setCd} />

                <Control label="Frontal area" value={area}
                  min={1.5} max={3.5} step={0.1}
                  unit="m²" onChange={setArea} />

                <Control label="Effective traction coefficient"
                  value={traction}
                  min={0.2} max={1.3} step={0.05}
                  unit="" onChange={setTraction} />

              </div>

            </section>

            <section className={panel}>

              <h3 className="mb-6 font-bold">
                Engine geometry
              </h3>

              <div className="space-y-6">

                <label className="block text-sm text-slate-400">
                  Engine platform

                  <select
                    className={inputStyle}
                    value={engineName}
                    onChange={e => changeEngine(e.target.value)}
                  >
                    {engines.map(e => (
                      <option key={e.name}>{e.name}</option>
                    ))}
                  </select>

                </label>

                <Control label="Bore" value={bore}
                  min={65} max={110} step={0.1}
                  unit="mm" onChange={setBore} />

                <Control label="Stroke" value={stroke}
                  min={55} max={120} step={0.1}
                  unit="mm" onChange={setStroke} />

                <Control label="Rod length" value={rod}
                  min={100} max={200} step={0.5}
                  unit="mm" onChange={setRod} />

                <Control label="Chamber volume" value={chamber}
                  min={5} max={100} step={0.5}
                  unit="cc" onChange={setChamber} />

                <Control label="Piston dish / dome" value={dish}
                  min={-30} max={60} step={0.5}
                  unit="cc" onChange={setDish} />

                <div className="rounded-xl bg-[#090c12] p-4">

                  <p className="text-xs text-slate-500">
                    Calculated displacement
                  </p>

                  <p className="mt-2 text-3xl font-black text-orange-500">
                    {mechanical.displacementLitres.toFixed(3)} L
                  </p>

                  <p className="mt-3 text-sm text-slate-400">
                    Compression:{" "}
                    {mechanical.compressionRatio?.toFixed(2) ?? "Invalid"}
                    :1
                  </p>

                </div>

              </div>

            </section>

            <section className={panel}>

              <h3 className="mb-6 font-bold">
                Engine performance
              </h3>

              <div className="space-y-6">

                <Control label="Target boost" value={boost}
                  min={0} max={4} step={0.05}
                  unit="bar" onChange={setBoost} />

                <Control label="Boost transition midpoint" value={spool}
                  min={1000} max={7000} step={100}
                  unit="RPM" onChange={setSpool} />

                <Control label="RPM limit" value={maxRpm}
                  min={3000} max={10000} step={100}
                  unit="RPM" onChange={setMaxRpm} />

                <Control label="Turbo airflow ceiling" value={flowLimit}
                  min={10} max={150} step={1}
                  unit="lb/min" onChange={setFlowLimit} />

                <Control label="Fuel capacity" value={fuelCapacity}
                  min={10} max={300} step={5}
                  unit="kg/h" onChange={setFuelCapacity} />

                <Control label="Volumetric efficiency" value={ve}
                  min={50} max={120} step={1}
                  unit="%" onChange={setVe} />

                <Control label="Thermal efficiency"
                  value={thermalEfficiency}
                  min={15} max={45} step={1}
                  unit="%" onChange={setThermalEfficiency} />

              </div>

            </section>

            <section className={panel}>

              <h3 className="mb-6 flex items-center gap-2 font-bold">
                <Settings2 className="text-orange-500" />
                Transmission and tires
              </h3>

              <div className="space-y-6">

                <label className="block text-sm text-slate-400">
                  Gearbox

                  <select
                    className={inputStyle}
                    value={gearboxName}
                    onChange={e => setGearboxName(e.target.value)}
                  >
                    {gearboxes.map(g => (
                      <option key={g.name}>{g.name}</option>
                    ))}
                  </select>

                </label>

                <Control label="Final drive" value={finalDrive}
                  min={2} max={5} step={0.01}
                  unit=":1" onChange={setFinalDrive} />

                <Control label="Tire width" value={tireWidth}
                  min={165} max={355} step={5}
                  unit="mm" onChange={setTireWidth} />

                <Control label="Tire profile" value={tireProfile}
                  min={25} max={70} step={5}
                  unit="%" onChange={setTireProfile} />

                <Control label="Wheel diameter" value={wheelDiameter}
                  min={14} max={22} step={1}
                  unit="in" onChange={setWheelDiameter} />

                <Control label="Drivetrain loss" value={loss}
                  min={5} max={35} step={1}
                  unit="%" onChange={setLoss} />

                <Control label="Shift interruption" value={shiftTime}
                  min={0.05} max={1.5} step={0.05}
                  unit="s" onChange={setShiftTime} />

              </div>

            </section>

          </div>

          <div className="min-w-0 space-y-6 lg:col-span-2">

            <section className={panel}>

              <h3 className="mb-6 font-bold">
                Virtual acceleration run
              </h3>

              <div className="h-[380px] w-full">

                <ResponsiveContainer width="100%" height="100%">

                  <LineChart data={result.history}>

                    <CartesianGrid stroke="#252b36" strokeDasharray="3 3" />

                    <XAxis
                      dataKey="time"
                      type="number"
                      domain={[0, "dataMax"]}
                      stroke="#64748b"
                      unit="s"
                    />

                    <YAxis stroke="#f97316" unit=" km/h" />

                    <Tooltip
                      contentStyle={{
                        background: "#10141d",
                        border: "1px solid #334155",
                        borderRadius: 8,
                      }}
                    />

                    <Legend />

                    <Line
                      dataKey="speed"
                      name="Vehicle speed"
                      stroke="#f97316"
                      strokeWidth={3}
                      dot={false}
                      isAnimationActive={false}
                    />

                  </LineChart>

                </ResponsiveContainer>

              </div>

              <p className="mt-4 text-xs text-slate-500">
                Simulated full-throttle run over 120 seconds.
                Launch behavior and tire grip are simplified.
              </p>

            </section>

            <section className={panel}>

              <h3 className="mb-6 font-bold">
                Integrated engine dyno
              </h3>

              <div className="h-[350px] w-full">

                <ResponsiveContainer width="100%" height="100%">

                  <LineChart data={dyno}>

                    <CartesianGrid stroke="#252b36" strokeDasharray="3 3" />

                    <XAxis dataKey="rpm" stroke="#64748b" />

                    <YAxis yAxisId="power" stroke="#f97316" />

                    <YAxis
                      yAxisId="torque"
                      orientation="right"
                      stroke="#38bdf8"
                    />

                    <Tooltip
                      contentStyle={{
                        background: "#10141d",
                        border: "1px solid #334155",
                        borderRadius: 8,
                      }}
                    />

                    <Legend />

                    <Line yAxisId="power" dataKey="hp"
                      name="HP" stroke="#f97316" strokeWidth={3}
                      dot={false} isAnimationActive={false} />

                    <Line yAxisId="power" dataKey="kw"
                      name="kW" stroke="#4ade80" strokeWidth={2}
                      dot={false} isAnimationActive={false} />

                    <Line yAxisId="torque" dataKey="torque"
                      name="Nm" stroke="#38bdf8" strokeWidth={2}
                      dot={false} isAnimationActive={false} />

                  </LineChart>

                </ResponsiveContainer>

              </div>

            </section>

            <section className={panel}>

              <h3 className="mb-6 font-bold">
                Gearbox analysis
              </h3>

              <div className="space-y-5">

                {result.gearSpeeds.map(gear => (
                  <div key={gear.gear}>

                    <div className="mb-2 flex justify-between text-sm">

                      <span>
                        Gear {gear.gear} — {gear.ratio.toFixed(2)}
                      </span>

                      <span className="font-bold text-orange-400">
                        {Math.round(gear.speed)} km/h
                      </span>

                    </div>

                    <div className="h-4 overflow-hidden rounded-full bg-slate-800">

                      <div
                        className="h-full rounded-full bg-orange-500"
                        style={{
                          width: `${gear.speed /
                            Math.max(...result.gearSpeeds.map(g => g.speed))
                            * 100}%`,
                        }}
                      />

                    </div>

                    {gear.rpmAfterShift !== null && (
                      <p className="mt-2 text-xs text-slate-500">
                        Next gear: {Math.round(gear.rpmAfterShift)} RPM
                      </p>
                    )}

                  </div>
                ))}

              </div>

              <p className="mt-5 text-xs text-slate-500">
                Gear speeds are theoretical RPM-limited speeds,
                not guaranteed achievable road speeds.
              </p>

            </section>

            <section className={panel}>

              <h3 className="mb-6 font-bold">
                Complete build report
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">

                {[
                  ["Chassis", carName],
                  ["Engine", engineName],
                  ["Displacement", `${mechanical.displacementLitres.toFixed(3)} L`],
                  ["Compression", mechanical.compressionRatio?.toFixed(2) ?? "Invalid"],
                  ["Piston speed", `${mechanical.meanPistonSpeed.toFixed(2)} m/s`],
                  ["Rod ratio", mechanical.rodRatio.toFixed(3)],
                  ["Gearbox", gearboxName],
                  ["Final drive", finalDrive.toFixed(2)],
                  ["Tires", `${tireWidth}/${tireProfile} R${wheelDiameter}`],
                  ["Weight", `${weight} kg`],
                  ["0–200 km/h", seconds(result.zeroTo200)],
                  [
                    "Quarter-mile trap speed",
                    result.quarterMileSpeed === null
                      ? "Not reached"
                      : `${result.quarterMileSpeed.toFixed(1)} km/h`,
                  ],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-3 rounded-lg bg-[#090c12] p-4"
                  >
                    <span className="text-xs text-slate-400">
                      {label}
                    </span>

                    <span className="text-right text-sm font-bold">
                      {value}
                    </span>
                  </div>
                ))}

              </div>

            </section>

            <section className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">

              <h3 className="flex items-center gap-2 font-bold text-amber-400">
                <AlertTriangle size={20} />
                Simulation limitations
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-slate-400">
                Results are experimental estimates. Launch clutch
                behavior, weight transfer, turbo transients,
                rotational inertia, tire deformation and real
                transmission control are not modeled.
                Compression and rod geometry are calculated for
                inspection but do not modify combustion efficiency.
                Reference vehicle and gearbox data are provisional.
              </p>

              {mechanical.warnings.map(warning => (
                <p key={warning} className="mt-3 text-sm text-amber-400">
                  {warning}
                </p>
              ))}

            </section>

          </div>

        </div>

        <footer className="mt-12 border-t border-slate-800 py-6 text-center text-xs tracking-widest text-slate-600">
          BOOSTLAB V5.0 — COMPLETE VEHICLE SIMULATION
        </footer>

      </div>

    </main>
  );
}
