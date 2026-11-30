
"use client";

import { useState } from "react";
import {
  Gauge,
  Zap,
  Activity,
  Car,
  Settings2,
  Wrench,
  Wallet,
  AlertTriangle,
  Fuel,
  Wind,
} from "lucide-react";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

import { engines, kwToHp } from "../lib/engines";
import { simulate } from "../lib/simulation";

const chassis = [
  { name: "E30", weight: 1200 },
  { name: "E34", weight: 1550 },
  { name: "E36", weight: 1400 },
  { name: "E38", weight: 1900 },
  { name: "E39", weight: 1650 },
  { name: "E46", weight: 1500 },
  { name: "E53", weight: 2200 },
  { name: "E60", weight: 1750 },
  { name: "E90", weight: 1550 },
  { name: "F10", weight: 1800 },
  { name: "F11", weight: 1900 },
];

const turbos = [
  { name: "Factory configuration", spool: 1800, cost: 0 },
  { name: "GT2056V concept", spool: 1800, cost: 200 },
  { name: "GT2260V concept", spool: 2200, cost: 250 },
  { name: "GTB2260VK concept", spool: 2300, cost: 350 },
  { name: "GTB2566VK concept", spool: 2700, cost: 500 },
  { name: "GT28 concept", spool: 2500, cost: 250 },
  { name: "GT30 concept", spool: 3000, cost: 350 },
  { name: "GT35 concept", spool: 3800, cost: 450 },
  { name: "GT40 concept", spool: 4500, cost: 550 },
  { name: "HX35 concept", spool: 3500, cost: 300 },
  { name: "HX40 concept", spool: 4200, cost: 400 },
  { name: "Custom turbo", spool: 3000, cost: 500 },
];

const parts = [
  { name: "Turbo manifold", cost: 250 },
  { name: "Intercooler", cost: 150 },
  { name: "Charge piping", cost: 120 },
  { name: "Wastegate", cost: 120 },
  { name: "Oil feed and return", cost: 80 },
  { name: "Upgraded injectors", cost: 400 },
  { name: "Fuel pump upgrade", cost: 300 },
  { name: "ECU and tuning", cost: 650 },
  { name: "Custom exhaust", cost: 250 },
  { name: "Clutch upgrade", cost: 400 },
  { name: "Forged connecting rods", cost: 600 },
  { name: "Forged pistons", cost: 800 },
  { name: "Head studs", cost: 200 },
  { name: "Engine rebuild", cost: 1000 },
  { name: "Oil cooler", cost: 150 },
  { name: "Water-methanol system", cost: 350 },
];

const panel =
  "min-w-0 rounded-2xl border border-slate-800 bg-[#10141d] p-5 md:p-6";

const inputStyle =
  "mt-2 w-full rounded-lg border border-slate-700 bg-[#090c12] px-4 py-3 text-white outline-none focus:border-orange-500";

function RangeControl({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
  disabled = false,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-slate-400">{label}</span>
        <span className="text-sm font-bold text-orange-400">
          {display}
        </span>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={e => onChange(Number(e.target.value))}
        className="mt-4 w-full accent-orange-500 disabled:opacity-40"
      />
    </label>
  );
}

export default function Home() {
  const [car, setCar] = useState("E34");
  const [engineName, setEngineName] = useState("M30B30");
  const [turboName, setTurboName] = useState("GT35 concept");

  const [boost, setBoost] = useState(0.7);
  const [weight, setWeight] = useState(1550);
  const [efficiency, setEfficiency] = useState(0.85);
  const [spoolRpm, setSpoolRpm] = useState(3800);
  const [fuelMultiplier, setFuelMultiplier] = useState(1.5);
  const [drivetrainLoss, setDrivetrainLoss] = useState(0.15);
  const [budget, setBudget] = useState(3000);
  const [selectedParts, setSelectedParts] = useState<string[]>([]);

  const engine = engines.find(e => e.name === engineName)!;
  const turbo = turbos.find(t => t.name === turboName)!;

  const diesel = engine.fuel === "diesel";
  const factory = turboName === "Factory configuration";

  const targetBoost = factory ? engine.stockBoost : boost;

  const result = simulate({
    engine,
    boost: targetBoost,
    efficiency,
    spoolRpm,
    weight,
    fuelMultiplier: factory ? 1 : fuelMultiplier,
    drivetrainLoss,
  });

  const factoryHp = Math.round(kwToHp(engine.kw));

  const powerGain = result.hp - factoryHp;

  const partsCost = parts
    .filter(p => selectedParts.includes(p.name))
    .reduce((sum, p) => sum + p.cost, 0);

  const totalCost = turbo.cost + partsCost;

  const chartData = result.dyno.map(point => ({
    ...point,
    stockHp: Math.round(point.stockHp),
    modifiedHp: Math.round(point.modifiedHp),
    modifiedKw: Math.round(point.modifiedKw),
    torque: Math.round(point.torque),
  }));

  const metrics = [
    {
      label: "Engine horsepower",
      value: result.hp,
      unit: "HP",
      icon: Zap,
      detail: `Peak at ${result.powerRpm} RPM`,
    },
    {
      label: "Engine output",
      value: result.kw,
      unit: "kW",
      icon: Activity,
      detail: `Factory rating: ${engine.kw} kW`,
    },
    {
      label: "Peak torque",
      value: result.torque,
      unit: "Nm",
      icon: Gauge,
      detail: `Peak at ${result.torqueRpm} RPM`,
    },
    {
      label: "Wheel horsepower",
      value: result.wheelHp,
      unit: "WHP",
      icon: Settings2,
      detail: `${Math.round(drivetrainLoss * 100)}% assumed loss`,
    },
    {
      label: "Power to weight",
      value: result.powerToWeight,
      unit: "HP/t",
      icon: Car,
      detail: `${weight} kg vehicle weight`,
    },
    {
      label: "Relative pressure",
      value: result.pressureRatio.toFixed(2),
      unit: "×",
      icon: Wind,
      detail: "Compared with factory boost",
    },
  ];

  function changeEngine(name: string) {
    const next = engines.find(e => e.name === name);

    if (!next) return;

    setEngineName(name);
    setTurboName("Factory configuration");
    setBoost(next.stockBoost);
    setFuelMultiplier(1.5);
    setSpoolRpm(next.fuel === "diesel" ? 1800 : 3000);
  }

  function changeTurbo(name: string) {
    const next = turbos.find(t => t.name === name);

    if (!next) return;

    setTurboName(name);
    setSpoolRpm(next.spool);

    if (name === "Factory configuration") {
      setBoost(engine.stockBoost);
    } else {
      setBoost(Math.max(boost, engine.stockBoost));
    }
  }

  function togglePart(name: string) {
    setSelectedParts(previous =>
      previous.includes(name)
        ? previous.filter(p => p !== name)
        : [...previous, name]
    );
  }

  function resetBuild() {
    setCar("E34");
    setEngineName("M30B30");
    setTurboName("GT35 concept");
    setBoost(0.7);
    setWeight(1550);
    setEfficiency(0.85);
    setSpoolRpm(3800);
    setFuelMultiplier(1.5);
    setDrivetrainLoss(0.15);
    setBudget(3000);
    setSelectedParts([]);
  }

  return (
    <main className="min-h-screen bg-[#080b11] text-white">

      <header className="border-b border-slate-800 bg-[#10141d]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">

          <div className="flex items-center gap-3">
            <Gauge size={38} className="text-orange-500" />

            <div>
              <h1 className="text-2xl font-black italic tracking-wider">
                BOOST<span className="text-orange-500">LAB</span>
              </h1>

              <p className="text-[10px] tracking-[0.3em] text-slate-500">
                PERFORMANCE ENGINEERING
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">

            <button
              onClick={resetBuild}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-400 hover:text-white"
            >
              Reset build
            </button>

            <span className="rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-xs text-orange-400">
              SIMULATOR V2.0
            </span>

          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">

        <div className="mb-8">

          <p className="mb-3 text-xs font-bold tracking-[0.3em] text-orange-500">
            VIRTUAL PERFORMANCE WORKSHOP
          </p>

          <h2 className="text-4xl font-black uppercase italic md:text-6xl">
            Engineer your{" "}
            <span className="text-orange-500">machine.</span>
          </h2>

          <p className="mt-4 text-slate-400">
            Petrol and diesel engine modeling, forced induction,
            drivetrain estimates and build planning.
          </p>

        </div>

        <div className="mb-6 flex flex-wrap items-center gap-3">

          <span className="rounded-lg border border-slate-700 bg-[#10141d] px-4 py-2 text-sm font-bold">
            BMW {car}
          </span>

          <span className="rounded-lg border border-slate-700 bg-[#10141d] px-4 py-2 text-sm">
            {engine.name}
          </span>

          <span className={`rounded-lg px-4 py-2 text-xs font-bold ${
            diesel
              ? "bg-blue-500/10 text-blue-400"
              : "bg-orange-500/10 text-orange-400"
          }`}>
            {engine.fuel.toUpperCase()}
          </span>

          <span className="text-sm text-slate-500">
            {engine.litres.toFixed(1)} L · {engine.cylinders} cylinders
          </span>

        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

          {metrics.map(item => (
            <div key={item.label} className={panel}>

              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  {item.label}
                </p>

                <item.icon size={20} className="text-orange-500" />
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black tabular-nums">
                  {item.value}
                </span>

                <span className="text-sm font-bold text-orange-500">
                  {item.unit}
                </span>
              </div>

              <p className="mt-3 text-xs text-slate-500">
                {item.detail}
              </p>

            </div>
          ))}

        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">

          <section className={panel}>

            <h3 className="mb-6 flex items-center gap-2 text-lg font-bold">
              <Settings2 className="text-orange-500" />
              Build configuration
            </h3>

            <div className="space-y-6">

              <label className="block text-sm text-slate-400">
                BMW chassis

                <select
                  className={inputStyle}
                  value={car}
                  onChange={e => {
                    setCar(e.target.value);
                    setWeight(
                      chassis.find(c => c.name === e.target.value)!.weight
                    );
                  }}
                >
                  {chassis.map(c => (
                    <option key={c.name} value={c.name}>
                      BMW {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm text-slate-400">
                Engine platform

                <select
                  className={inputStyle}
                  value={engineName}
                  onChange={e => changeEngine(e.target.value)}
                >
                  <optgroup label="Petrol engines">
                    {engines.filter(e => e.fuel === "petrol").map(e => (
                      <option key={e.name} value={e.name}>
                        {e.name} — {Math.round(kwToHp(e.kw))} HP
                      </option>
                    ))}
                  </optgroup>

                  <optgroup label="Diesel engines">
                    {engines.filter(e => e.fuel === "diesel").map(e => (
                      <option key={e.name} value={e.name}>
                        {e.name} — {Math.round(kwToHp(e.kw))} HP
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>

              <label className="block text-sm text-slate-400">
                Turbocharger

                <select
                  className={inputStyle}
                  value={turboName}
                  onChange={e => changeTurbo(e.target.value)}
                >
                  {turbos.map(t => (
                    <option key={t.name} value={t.name}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="rounded-xl border border-slate-800 bg-[#090c12] p-4">
                <p className="text-xs text-slate-500">
                  Factory boost assumption
                </p>

                <p className="mt-1 text-xl font-bold">
                  {engine.stockBoost.toFixed(2)} bar
                </p>
              </div>

              <RangeControl
                label="Target boost"
                value={targetBoost}
                display={`${targetBoost.toFixed(2)} bar`}
                min={0}
                max={4}
                step={0.05}
                onChange={setBoost}
                disabled={factory}
              />

              <RangeControl
                label="Boost transition midpoint"
                value={spoolRpm}
                display={`${spoolRpm} RPM`}
                min={1000}
                max={6500}
                step={100}
                onChange={setSpoolRpm}
                disabled={factory}
              />

              <RangeControl
                label="Assumed power gain efficiency"
                value={efficiency}
                display={`${Math.round(efficiency * 100)}%`}
                min={0.5}
                max={1}
                step={0.05}
                onChange={setEfficiency}
                disabled={factory}
              />

              {diesel && (
                <div className="space-y-4 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">

                  <h4 className="flex items-center gap-2 text-sm font-bold text-blue-400">
                    <Fuel size={18} />
                    Diesel fueling
                  </h4>

                  <RangeControl
                    label="Relative fuel capacity"
                    value={factory ? 1 : fuelMultiplier}
                    display={`${Math.round((factory ? 1 : fuelMultiplier) * 100)}%`}
                    min={0.5}
                    max={4}
                    step={0.05}
                    onChange={setFuelMultiplier}
                    disabled={factory}
                  />

                  <p className="text-xs leading-relaxed text-slate-500">
                    Assumed fuel delivery relative to factory.
                    This is not an injector flow or injection
                    duration calculation.
                  </p>

                </div>
              )}

              <RangeControl
                label="Vehicle weight"
                value={weight}
                display={`${weight} kg`}
                min={800}
                max={2600}
                step={25}
                onChange={setWeight}
              />

              <RangeControl
                label="Drivetrain loss"
                value={drivetrainLoss}
                display={`${Math.round(drivetrainLoss * 100)}%`}
                min={0.05}
                max={0.35}
                step={0.01}
                onChange={setDrivetrainLoss}
              />

            </div>

          </section>

          <div className="min-w-0 space-y-6 lg:col-span-2">

            <section className={panel}>

              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

                <h3 className="flex items-center gap-2 text-lg font-bold">
                  <Activity className="text-orange-500" />
                  Virtual dyno
                </h3>

                <span className="text-xs text-slate-500">
                  ESTIMATED ENGINE CURVES
                </span>

              </div>

              <div className="h-[400px] w-full">

                <ResponsiveContainer width="100%" height="100%">

                  <LineChart data={chartData}>

                    <CartesianGrid
                      stroke="#252b36"
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      dataKey="rpm"
                      type="number"
                      domain={["dataMin", "dataMax"]}
                      stroke="#64748b"
                      tick={{ fontSize: 11 }}
                    />

                    <YAxis
                      yAxisId="power"
                      stroke="#f97316"
                      tick={{ fontSize: 11 }}
                    />

                    <YAxis
                      yAxisId="torque"
                      orientation="right"
                      stroke="#38bdf8"
                      tick={{ fontSize: 11 }}
                      unit=" Nm"
                    />

                    <Tooltip
                      contentStyle={{
                        background: "#10141d",
                        border: "1px solid #334155",
                        borderRadius: 8,
                        color: "#ffffff",
                      }}
                      labelFormatter={value => `${value} RPM`}
                    />

                    <Legend />

                    <Line
                      yAxisId="power"
                      type="linear"
                      dataKey="stockHp"
                      name="Stock HP"
                      stroke="#64748b"
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      dot={false}
                      isAnimationActive={false}
                    />

                    <Line
                      yAxisId="power"
                      type="linear"
                      dataKey="modifiedHp"
                      name="Modified HP"
                      stroke="#f97316"
                      strokeWidth={3}
                      dot={false}
                      isAnimationActive={false}
                    />

                    <Line
                      yAxisId="power"
                      type="linear"
                      dataKey="modifiedKw"
                      name="Modified kW"
                      stroke="#4ade80"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />

                    <Line
                      yAxisId="torque"
                      type="linear"
                      dataKey="torque"
                      name="Torque Nm"
                      stroke="#38bdf8"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />

                  </LineChart>

                </ResponsiveContainer>

              </div>

              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">

                <div className="rounded-xl bg-[#090c12] p-4">
                  <p className="text-xs text-slate-500">
                    Factory rating
                  </p>
                  <p className="mt-2 text-xl font-bold">
                    {factoryHp} HP
                  </p>
                </div>

                <div className="rounded-xl bg-orange-500/10 p-4">
                  <p className="text-xs text-orange-400">
                    Estimated change
                  </p>
                  <p className="mt-2 text-xl font-bold text-orange-500">
                    {powerGain >= 0 ? "+" : ""}{powerGain} HP
                  </p>
                </div>

                <div className="rounded-xl bg-[#090c12] p-4">
                  <p className="text-xs text-slate-500">
                    RPM limit assumption
                  </p>
                  <p className="mt-2 text-xl font-bold">
                    {engine.maxRpm}
                  </p>
                </div>

              </div>

              <p className="mt-4 text-xs leading-relaxed text-slate-500">
                Headline peaks are calculated from the same
                sampled curves shown above. HP means mechanical
                horsepower; 1 HP = 0.7457 kW.
              </p>

            </section>

            <section className={panel}>

              <h3 className="mb-5 flex items-center gap-2 text-lg font-bold">
                <Wind className="text-orange-500" />
                Engine analysis
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">

                {[
                  ["Engine type", diesel ? "Turbo diesel" : "Petrol"],
                  ["Displacement", `${engine.litres.toFixed(1)} L`],
                  ["Factory torque", `${engine.torque} Nm`],
                  ["Factory power RPM", `${engine.powerRpm} RPM`],
                  ["Target gauge boost", `${targetBoost.toFixed(2)} bar`],
                  ["Absolute manifold pressure", `${(1.01325 + targetBoost).toFixed(2)} bar`],
                  ["Relative pressure ratio", `${result.pressureRatio.toFixed(2)}×`],
                  ["Power gain assumption", `${Math.round(efficiency * 100)}%`],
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

              {diesel && !factory && fuelMultiplier < (
                1 + (result.pressureRatio - 1) * efficiency
              ) && (
                <div className="mt-4 rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-blue-400">
                  The simplified model is currently fuel-limited.
                  Increasing boost alone may not increase estimated power.
                </div>
              )}

              {!factory && spoolRpm >= engine.maxRpm && (
                <div className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-400">
                  The selected boost transition is beyond the
                  assumed engine RPM limit.
                </div>
              )}

            </section>

          </div>

        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">

          <section className={`${panel} lg:col-span-2`}>

            <h3 className="mb-2 flex items-center gap-2 text-lg font-bold">
              <Wrench className="text-orange-500" />
              Performance parts
            </h3>

            <p className="mb-6 text-xs text-slate-500">
              Budget planning only. Selected components do not
              automatically change engine output or validate compatibility.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">

              {parts.map(part => {

                const selected = selectedParts.includes(part.name);

                return (
                  <button
                    key={part.name}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => togglePart(part.name)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition ${
                      selected
                        ? "border-orange-500 bg-orange-500/10"
                        : "border-slate-800 bg-[#090c12] hover:border-slate-600"
                    }`}
                  >

                    <div className="flex items-center gap-3">

                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                        selected
                          ? "border-orange-500 bg-orange-500 text-black"
                          : "border-slate-600"
                      }`}>
                        {selected ? "✓" : ""}
                      </span>

                      <span className="text-sm">
                        {part.name}
                      </span>

                    </div>

                    <span className="text-sm font-bold text-orange-400">
                      €{part.cost}
                    </span>

                  </button>
                );
              })}

            </div>

          </section>

          <section className={panel}>

            <h3 className="mb-6 flex items-center gap-2 text-lg font-bold">
              <Wallet className="text-orange-500" />
              Build budget
            </h3>

            <label className="block text-sm text-slate-400">
              Target budget (€)

              <input
                type="number"
                min="0"
                value={budget}
                onChange={e =>
                  setBudget(Math.max(0, Number(e.target.value)))
                }
                className={inputStyle}
              />
            </label>

            <div className="mt-6 space-y-4">

              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Turbo estimate</span>
                <span>€{turbo.cost}</span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Selected parts</span>
                <span>€{partsCost}</span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Parts selected</span>
                <span>{selectedParts.length}</span>
              </div>

              <div className="border-t border-slate-800 pt-5">

                <p className="text-sm text-slate-400">
                  Selected build cost
                </p>

                <p className="mt-2 text-4xl font-black text-orange-500">
                  €{totalCost.toLocaleString("en-US")}
                </p>

              </div>

              <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    totalCost > budget ? "bg-red-500" : "bg-orange-500"
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      totalCost / Math.max(budget, 1) * 100
                    )}%`,
                  }}
                />
              </div>

              <p className={`text-sm ${
                totalCost > budget
                  ? "text-red-400"
                  : "text-green-400"
              }`}>
                {totalCost > budget
                  ? `€${totalCost - budget} over budget`
                  : `€${budget - totalCost} remaining`}
              </p>

              <p className="text-xs leading-relaxed text-slate-500">
                Illustrative component prices. Labor, shipping,
                machining and unexpected repairs are excluded.
              </p>

            </div>

          </section>

        </div>

        <section className="mt-6 rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">

          <div className="flex items-start gap-3">

            <AlertTriangle className="shrink-0 text-amber-500" />

            <div>
              <h3 className="font-bold text-amber-400">
                Engineering advisory
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                BOOSTLAB V2 is an experimental estimation tool.
                Factory boost, RPM limits, turbo response and
                drivetrain losses are assumptions. The model
                does not calculate cylinder pressure, exhaust
                temperature, compressor surge, knock or
                mechanical failure limits. No configuration
                is certified safe or compatible.
              </p>
            </div>

          </div>

        </section>

        <footer className="mt-12 border-t border-slate-800 py-6 text-center text-xs tracking-widest text-slate-600">
          BOOSTLAB V2.0 © 2026 — BUILT FOR ENTHUSIASTS
        </footer>

      </div>

    </main>
  );
}
