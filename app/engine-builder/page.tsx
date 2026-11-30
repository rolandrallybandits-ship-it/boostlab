
"use client";

import { useState } from "react";
import {
  Wrench,
  Settings2,
  Gauge,
  Cpu,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";

import {
  calculateMechanical,
  type MechanicalConfig,
} from "../../lib/mechanical";

const presets = [
  { name: "M20B25", bore: 84, stroke: 75, cylinders: 6, rod: 135, rpm: 6500 },
  { name: "M30B30", bore: 89, stroke: 80, cylinders: 6, rod: 135, rpm: 6200 },
  { name: "M30B35", bore: 92, stroke: 86, cylinders: 6, rod: 135, rpm: 6200 },
  { name: "M50B25", bore: 84, stroke: 75, cylinders: 6, rod: 135, rpm: 6500 },
  { name: "M52B28", bore: 84, stroke: 84, cylinders: 6, rod: 135, rpm: 6500 },
  { name: "M54B30", bore: 84, stroke: 89.6, cylinders: 6, rod: 135, rpm: 6500 },
  { name: "S54B32", bore: 87, stroke: 91, cylinders: 6, rod: 139, rpm: 8000 },
  { name: "M51D25", bore: 80, stroke: 82.8, cylinders: 6, rod: 135, rpm: 5000 },
  { name: "M57D30", bore: 84, stroke: 88, cylinders: 6, rod: 135, rpm: 4700 },
  { name: "M57TU", bore: 84, stroke: 90, cylinders: 6, rod: 135, rpm: 4800 },
  { name: "N57D30", bore: 84, stroke: 90, cylinders: 6, rod: 135, rpm: 4800 },
];

const initial: MechanicalConfig = {
  bore: 89,
  stroke: 80,
  cylinders: 6,
  rodLength: 135,
  chamberVolume: 50,
  pistonVolume: 5,
  gasketBore: 90,
  gasketThickness: 1.5,
  deckClearance: 0.2,
  rpm: 6200,
};

const panel =
  "min-w-0 rounded-2xl border border-slate-800 bg-[#10141d] p-5 md:p-6";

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
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-slate-400">{label}</span>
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

export default function EngineBuilder() {
  const [preset, setPreset] = useState("M30B30");
  const [config, setConfig] = useState(initial);

  const [pistons, setPistons] = useState("Stock cast");
  const [rods, setRods] = useState("Stock");
  const [crankshaft, setCrankshaft] = useState("Factory");
  const [headStuds, setHeadStuds] = useState("Factory bolts");

  const result = calculateMechanical(config);

  function update(key: keyof MechanicalConfig, value: number) {
    setConfig(previous => ({
      ...previous,
      [key]: value,
    }));
  }

  function changePreset(name: string) {
    const next = presets.find(p => p.name === name);

    if (!next) return;

    setPreset(name);

    setConfig({
      ...initial,
      bore: next.bore,
      stroke: next.stroke,
      cylinders: next.cylinders,
      rodLength: next.rod,
      gasketBore: next.bore + 1,
      rpm: next.rpm,
    });
  }

  function reset() {
    setPreset("M30B30");
    setConfig(initial);
    setPistons("Stock cast");
    setRods("Stock");
    setCrankshaft("Factory");
    setHeadStuds("Factory bolts");
  }

  const metrics = [
    {
      label: "Engine displacement",
      value: result.displacementLitres.toFixed(3),
      unit: "L",
    },
    {
      label: "Static compression",
      value: result.compressionRatio?.toFixed(2) ?? "Invalid",
      unit: result.compressionRatio === null ? "" : ":1",
    },
    {
      label: "Mean piston speed",
      value: result.meanPistonSpeed.toFixed(2),
      unit: "m/s",
    },
    {
      label: "Rod-to-stroke ratio",
      value: result.rodRatio.toFixed(3),
      unit: "",
    },
    {
      label: "Cylinder displacement",
      value: result.sweptVolume.toFixed(1),
      unit: "cc",
    },
    {
      label: "Engine geometry",
      value: result.geometry,
      unit: "",
    },
  ];

  const geometryControls = [
    { key: "bore", label: "Cylinder bore", min: 65, max: 110, step: 0.1, unit: "mm" },
    { key: "stroke", label: "Crankshaft stroke", min: 55, max: 120, step: 0.1, unit: "mm" },
    { key: "cylinders", label: "Cylinder count", min: 1, max: 12, step: 1, unit: "" },
    { key: "rodLength", label: "Connecting rod length", min: 100, max: 200, step: 0.5, unit: "mm" },
    { key: "rpm", label: "Inspection engine speed", min: 1000, max: 12000, step: 100, unit: "RPM" },
  ] as const;

  const compressionControls = [
    { key: "chamberVolume", label: "Combustion chamber", min: 5, max: 100, step: 0.5, unit: "cc" },
    { key: "pistonVolume", label: "Piston dish (+) / dome (-)", min: -30, max: 60, step: 0.5, unit: "cc" },
    { key: "gasketBore", label: "Head gasket bore", min: 65, max: 115, step: 0.1, unit: "mm" },
    { key: "gasketThickness", label: "Compressed gasket thickness", min: 0.5, max: 4, step: 0.1, unit: "mm" },
    { key: "deckClearance", label: "Piston deck clearance", min: -2, max: 3, step: 0.1, unit: "mm" },
  ] as const;

  const componentOptions = [
    {
      label: "Pistons",
      value: pistons,
      setter: setPistons,
      options: ["Stock cast", "Forged 4032", "Forged 2618", "Custom"],
    },
    {
      label: "Connecting rods",
      value: rods,
      setter: setRods,
      options: ["Stock", "Forged H-beam", "Forged I-beam", "Custom"],
    },
    {
      label: "Crankshaft",
      value: crankshaft,
      setter: setCrankshaft,
      options: ["Factory", "Stroker", "Forged", "Billet"],
    },
    {
      label: "Cylinder head fastening",
      value: headStuds,
      setter: setHeadStuds,
      options: ["Factory bolts", "Aftermarket studs", "Custom"],
    },
  ];

  return (
    <main className="min-h-screen bg-[#080b11] text-white">

      <header className="border-b border-slate-800 bg-[#10141d]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">

          <div className="flex items-center gap-3">
            <Wrench size={36} className="text-orange-500" />

            <div>
              <h1 className="text-2xl font-black italic">
                BOOST<span className="text-orange-500">LAB</span>
              </h1>

              <p className="text-[10px] tracking-[0.3em] text-slate-500">
                MECHANICAL ENGINEERING
              </p>
            </div>
          </div>

          <button
            onClick={reset}
            className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm hover:border-orange-500"
          >
            <RotateCcw size={16} />
            Reset build
          </button>

        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">

        <p className="mb-3 text-xs font-bold tracking-[0.3em] text-orange-500">
          ENGINE BUILDER V4.0
        </p>

        <h2 className="text-4xl font-black uppercase italic md:text-6xl">
          Built from <span className="text-orange-500">the block.</span>
        </h2>

        <p className="mb-8 mt-4 text-slate-400">
          Configure custom engine geometry, stroker combinations,
          compression and internal components.
        </p>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {metrics.map(metric => (
            <div key={metric.label} className={panel}>

              <p className="text-sm text-slate-400">
                {metric.label}
              </p>

              <div className="mt-3 flex items-baseline gap-2">
                <span className="text-3xl font-black tabular-nums">
                  {metric.value}
                </span>

                <span className="text-sm font-bold text-orange-500">
                  {metric.unit}
                </span>
              </div>

            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">

          <section className={panel}>

            <h3 className="mb-6 flex items-center gap-2 font-bold">
              <Settings2 className="text-orange-500" />
              Block and crankshaft
            </h3>

            <label className="block text-sm text-slate-400">
              Reference engine

              <select
                className={inputStyle}
                value={preset}
                onChange={e => changePreset(e.target.value)}
              >
                {presets.map(p => (
                  <option key={p.name}>{p.name}</option>
                ))}
              </select>

            </label>

            <p className="mb-6 mt-3 text-xs text-slate-500">
              Presets use provisional dimensions. Rod lengths,
              chamber and piston volumes are editable assumptions,
              not verified factory specifications.
            </p>

            <div className="space-y-6">
              {geometryControls.map(control => (
                <Control
                  key={control.key}
                  label={control.label}
                  value={config[control.key]}
                  min={control.min}
                  max={control.max}
                  step={control.step}
                  unit={control.unit}
                  onChange={value => update(control.key, value)}
                />
              ))}
            </div>

          </section>

          <section className={panel}>

            <h3 className="mb-6 flex items-center gap-2 font-bold">
              <Gauge className="text-orange-500" />
              Compression geometry
            </h3>

            <div className="space-y-6">
              {compressionControls.map(control => (
                <Control
                  key={control.key}
                  label={control.label}
                  value={config[control.key]}
                  min={control.min}
                  max={control.max}
                  step={control.step}
                  unit={control.unit}
                  onChange={value => update(control.key, value)}
                />
              ))}
            </div>

            <div className="mt-6 rounded-xl bg-[#090c12] p-4">

              <p className="text-xs text-slate-500">
                Total clearance volume
              </p>

              <p className="mt-2 text-3xl font-black text-orange-500">
                {result.clearanceVolume.toFixed(2)} cc
              </p>

            </div>

          </section>

          <section className={panel}>

            <h3 className="mb-6 flex items-center gap-2 font-bold">
              <Wrench className="text-orange-500" />
              Internal components
            </h3>

            <div className="space-y-5">

              {componentOptions.map(component => (
                <label
                  key={component.label}
                  className="block text-sm text-slate-400"
                >
                  {component.label}

                  <select
                    className={inputStyle}
                    value={component.value}
                    onChange={e => component.setter(e.target.value)}
                  >
                    {component.options.map(option => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>

                </label>
              ))}

            </div>

            <div className="mt-6 rounded-xl border border-orange-500/20 bg-orange-500/5 p-4 text-xs leading-relaxed text-slate-400">
              Material and construction selections are planning
              inputs only. They do not establish component strength,
              compatibility or maximum safe horsepower.
            </div>

          </section>

        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">

          <section className={panel}>

            <h3 className="mb-6 flex items-center gap-2 font-bold">
              <Cpu className="text-orange-500" />
              Cylinder geometry
            </h3>

            <svg
              viewBox="0 0 360 340"
              className="mx-auto w-full max-w-md"
              role="img"
              aria-label="Illustrative cylinder and piston diagram"
            >

              <rect
                x="100" y="35" width="160" height="200"
                rx="4" fill="#090c12" stroke="#64748b"
                strokeWidth="4"
              />

              <rect
                x="100" y="25" width="160" height="10"
                fill="#f97316"
              />

              <rect
                x="105" y="38" width="150" height="42"
                fill="#f97316" opacity="0.15"
              />

              <rect
                x="108" y="80" width="144" height="42"
                rx="4" fill="#94a3b8"
              />

              <path
                d="M108 88 H252 M108 96 H252"
                stroke="#334155" strokeWidth="3"
              />

              <circle cx="180" cy="106" r="10" fill="#334155" />

              <path
                d="M180 106 L200 265"
                stroke="#94a3b8"
                strokeWidth="20"
                strokeLinecap="round"
              />

              <circle
                cx="180" cy="280" r="37"
                fill="#1e293b" stroke="#64748b"
                strokeWidth="3"
              />

              <circle cx="200" cy="265" r="11" fill="#f97316" />
              <circle cx="180" cy="280" r="8" fill="#64748b" />

              <path
                d="M100 15 H260 M100 9 V21 M260 9 V21"
                stroke="#f97316"
              />

              <text
                x="180" y="10" textAnchor="middle"
                fill="#f97316" fontSize="12"
              >
                Bore {config.bore} mm
              </text>

              <path
                d="M275 80 V235 M269 80 H281 M269 235 H281"
                stroke="#f97316"
              />

              <text
                x="287" y="150"
                fill="#f97316" fontSize="11"
              >
                Stroke
              </text>

              <text
                x="287" y="166"
                fill="#f97316" fontSize="11"
              >
                {config.stroke} mm
              </text>

              <text
                x="15" y="190"
                fill="#94a3b8" fontSize="11"
              >
                Rod
              </text>

              <text
                x="15" y="205"
                fill="#94a3b8" fontSize="11"
              >
                {config.rodLength} mm
              </text>

              <path
                d="M65 190 H145"
                stroke="#64748b"
                strokeDasharray="4 4"
              />

              <text
                x="180" y="335"
                textAnchor="middle"
                fill="#64748b" fontSize="10"
              >
                SCHEMATIC — NOT TO SCALE
              </text>

            </svg>

          </section>

          <section className={panel}>

            <h3 className="mb-6 flex items-center gap-2 font-bold">
              <Gauge className="text-orange-500" />
              Engineering report
            </h3>

            <div className="space-y-3">

              {[
                ["Reference platform", preset],
                ["Total displacement", `${result.displacementCc.toFixed(1)} cc`],
                ["Swept volume per cylinder", `${result.sweptVolume.toFixed(2)} cc`],
                ["Combustion chamber", `${config.chamberVolume} cc`],
                ["Piston crown volume", `${config.pistonVolume} cc`],
                ["Head gasket volume", `${result.gasketVolume.toFixed(2)} cc`],
                ["Deck volume", `${result.deckVolume.toFixed(2)} cc`],
                ["Clearance volume", `${result.clearanceVolume.toFixed(2)} cc`],
                ["Bore/stroke ratio", result.boreStrokeRatio.toFixed(3)],
                ["Inspection speed", `${config.rpm} RPM`],
                ["Piston construction", pistons],
                ["Rod construction", rods],
                ["Crankshaft", crankshaft],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-3 rounded-lg bg-[#090c12] p-3"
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

        </div>

        <section className="mt-6 rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">

          <h3 className="flex items-center gap-2 font-bold text-amber-400">
            <AlertTriangle size={20} />
            Geometry advisories
          </h3>

          <div className="mt-4 space-y-3">

            {result.warnings.length === 0 ? (
              <p className="text-sm text-slate-400">
                No basic geometry warnings triggered.
                This does not establish mechanical compatibility.
              </p>
            ) : (
              result.warnings.map(warning => (
                <p key={warning} className="text-sm text-amber-400">
                  {warning}
                </p>
              ))
            )}

            <p className="text-xs leading-relaxed text-slate-500">
              Physical builds require measured block dimensions,
              piston compression height, valve clearance, bearing
              compatibility, cylinder wall thickness and component
              manufacturer specifications. Static compression is not
              a prediction of knock resistance or cylinder pressure.
            </p>

          </div>

        </section>

        <footer className="mt-12 border-t border-slate-800 py-6 text-center text-xs tracking-widest text-slate-600">
          BOOSTLAB V4.0 — MECHANICAL ENGINEERING
        </footer>

      </div>

    </main>
  );
}
