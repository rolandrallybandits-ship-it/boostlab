
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Gauge,
  Cpu,
  Wind,
  Fuel,
  Thermometer,
  Activity,
  AlertTriangle,
  ArrowLeft,
  Settings2,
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

import { engines, kwToHp } from "../../lib/engines";
import { calculatePhysics } from "../../lib/physics";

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
      <div className="flex justify-between gap-3">
        <span className="text-sm text-slate-400">
          {label}
        </span>

        <span className="text-sm font-bold text-orange-400">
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

export default function AdvancedPage() {
  const [engineName, setEngineName] = useState("M30B30");
  const [fuelType, setFuelType] =
    useState<"petrol" | "diesel" | "e85">("petrol");

  const [boost, setBoost] = useState(0.7);
  const [rpm, setRpm] = useState(5800);
  const [maxRpm, setMaxRpm] = useState(6200);
  const [spoolRpm, setSpoolRpm] = useState(3500);

  const [ambientTemp, setAmbientTemp] = useState(20);
  const [ambientPressure, setAmbientPressure] = useState(1.01);

  const [ve, setVe] = useState(90);
  const [compressor, setCompressor] = useState(72);
  const [intercooler, setIntercooler] = useState(75);

  const [flowLimit, setFlowLimit] = useState(45);
  const [afr, setAfr] = useState(12);
  const [fuelCapacity, setFuelCapacity] = useState(100);
  const [thermalEfficiency, setThermalEfficiency] = useState(28);

  const [drivetrainLoss, setDrivetrainLoss] = useState(15);

  const engine = engines.find(e => e.name === engineName)!;

  function changeFuel(value: "petrol" | "diesel" | "e85") {
    setFuelType(value);

    if (value === "diesel") {
      setAfr(18);
      setThermalEfficiency(36);
    } else if (value === "e85") {
      setAfr(8);
      setThermalEfficiency(28);
    } else {
      setAfr(12);
      setThermalEfficiency(28);
    }
  }

  function changeEngine(name: string) {
    const next = engines.find(e => e.name === name);

    if (!next) return;

    setEngineName(name);
    setBoost(next.stockBoost);
    setRpm(next.powerRpm);
    setMaxRpm(next.maxRpm);
    setSpoolRpm(next.fuel === "diesel" ? 1800 : 3500);

    changeFuel(next.fuel);
  }

  function calculateAt(engineRpm: number) {
    const spool =
      1 / (1 + Math.exp(-(engineRpm - spoolRpm) / 350));

    const effectiveBoost = boost * spool;

    const result = calculatePhysics({
      displacement: engine.litres,
      cylinders: engine.cylinders,
      rpm: engineRpm,
      boost: effectiveBoost,
      ambientPressure,
      ambientTemperature: ambientTemp,
      volumetricEfficiency: ve / 100,
      compressorEfficiency: compressor / 100,
      intercoolerEfficiency: intercooler / 100,
      turboFlowLimit: flowLimit,
      fuelType,
      airFuelRatio: afr,
      fuelCapacityKgH: fuelCapacity,
      thermalEfficiency: thermalEfficiency / 100,
    });

    return {
      ...result,
      rpm: engineRpm,
      effectiveBoost,
      wheelHp: Math.round(
        result.powerHp * (1 - drivetrainLoss / 100)
      ),
    };
  }

  const result = calculateAt(rpm);

  const rpmValues = new Set<number>();

  for (let r = 1000; r <= maxRpm; r += 100) {
    rpmValues.add(r);
  }

  rpmValues.add(maxRpm);
  rpmValues.add(rpm);

  const dyno = [...rpmValues]
    .sort((a, b) => a - b)
    .map(calculateAt);

  const peakPower = dyno.reduce((a, b) =>
    b.powerKw > a.powerKw ? b : a
  );

  const peakTorque = dyno.reduce((a, b) =>
    b.torqueNm > a.torqueNm ? b : a
  );

  const flowUtilization =
    result.requestedAirflowGs /
    (flowLimit * 0.45359237 / 60 * 1000) * 100;

  const fuelUtilization =
    result.requiredFuelKgH / fuelCapacity * 100;

  const metrics = [
    {
      label: "Estimated peak power",
      value: peakPower.powerHp,
      unit: "HP",
      detail: `${peakPower.rpm} RPM`,
      icon: Gauge,
    },
    {
      label: "Peak engine output",
      value: peakPower.powerKw,
      unit: "kW",
      detail: "Estimated crankshaft output",
      icon: Activity,
    },
    {
      label: "Estimated peak torque",
      value: peakTorque.torqueNm,
      unit: "Nm",
      detail: `${peakTorque.rpm} RPM`,
      icon: Settings2,
    },
    {
      label: "Peak wheel horsepower",
      value: peakPower.wheelHp,
      unit: "WHP",
      detail: `${drivetrainLoss}% assumed loss`,
      icon: Gauge,
    },
    {
      label: "Current airflow",
      value: Math.round(result.airflowGs),
      unit: "g/s",
      detail: `${result.airflowLbMin.toFixed(1)} lb/min`,
      icon: Wind,
    },
    {
      label: "Current intake temperature",
      value: Math.round(result.intakeTemperature),
      unit: "°C",
      detail: "Estimated after intercooler",
      icon: Thermometer,
    },
  ];

  return (
    <main className="min-h-screen bg-[#080b11] text-white">

      <header className="border-b border-slate-800 bg-[#10141d]">

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5">

          <div className="flex items-center gap-3">
            <Cpu size={36} className="text-orange-500" />

            <div>
              <h1 className="text-2xl font-black italic tracking-wider">
                BOOST<span className="text-orange-500">LAB</span>
              </h1>

              <p className="text-[10px] tracking-[0.3em] text-slate-500">
                ADVANCED ENGINEERING
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-3">

            <Link
              href="/"
              className="flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white"
            >
              <ArrowLeft size={16} />
              Quick Builder
            </Link>

            <span className="rounded-lg border border-orange-500/30 bg-orange-500/10 px-4 py-2 text-xs font-bold text-orange-400">
              V3.0
            </span>

          </nav>

        </div>

      </header>

      <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">

        <div className="mb-8">

          <p className="mb-3 text-xs font-bold tracking-[0.3em] text-orange-500">
            THERMODYNAMIC ENGINE MODEL
          </p>

          <h2 className="text-4xl font-black uppercase italic md:text-6xl">
            Beyond <span className="text-orange-500">boost.</span>
          </h2>

          <p className="mt-4 text-slate-400">
            Explore airflow, fuel delivery, charge temperatures
            and estimated engine performance.
          </p>

        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

          {metrics.map(item => (
            <div key={item.label} className={panel}>

              <div className="mb-3 flex justify-between gap-3">
                <p className="text-sm text-slate-400">
                  {item.label}
                </p>

                <item.icon size={20} className="text-orange-500" />
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black tabular-nums">
                  {item.value}
                </span>

                <span className="font-bold text-orange-500">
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

          <div className="space-y-6">

            <section className={panel}>

              <h3 className="mb-6 flex items-center gap-2 font-bold">
                <Settings2 className="text-orange-500" />
                Engine configuration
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
                      <option key={e.name} value={e.name}>
                        {e.name} — {Math.round(kwToHp(e.kw))} HP
                      </option>
                    ))}
                  </select>

                </label>

                <div className="rounded-xl bg-[#090c12] p-4 text-sm">
                  {engine.litres} L · {engine.cylinders} cylinders

                  <p className="mt-2 text-slate-500">
                    Factory rating: {engine.kw} kW /{" "}
                    {engine.torque} Nm
                  </p>
                </div>

                <Control
                  label="Inspection RPM"
                  value={rpm}
                  min={1000}
                  max={maxRpm}
                  step={100}
                  unit="RPM"
                  onChange={setRpm}
                />

                <Control
                  label="Modeled RPM limit"
                  value={maxRpm}
                  min={3000}
                  max={10000}
                  step={100}
                  unit="RPM"
                  onChange={value => {
                    setMaxRpm(value);
                    setRpm(previous => Math.min(previous, value));
                  }}
                />

                <Control
                  label="Volumetric efficiency"
                  value={ve}
                  min={50}
                  max={120}
                  step={1}
                  unit="%"
                  onChange={setVe}
                />

                <Control
                  label="Drivetrain loss"
                  value={drivetrainLoss}
                  min={5}
                  max={35}
                  step={1}
                  unit="%"
                  onChange={setDrivetrainLoss}
                />

              </div>

            </section>

            <section className={panel}>

              <h3 className="mb-6 flex items-center gap-2 font-bold">
                <Wind className="text-orange-500" />
                Turbocharger model
              </h3>

              <div className="space-y-6">

                <Control
                  label="Target boost"
                  value={boost}
                  min={0}
                  max={4}
                  step={0.05}
                  unit="bar"
                  onChange={setBoost}
                />

                <Control
                  label="Boost transition midpoint"
                  value={spoolRpm}
                  min={1000}
                  max={7000}
                  step={100}
                  unit="RPM"
                  onChange={setSpoolRpm}
                />

                <Control
                  label="Airflow ceiling"
                  value={flowLimit}
                  min={10}
                  max={150}
                  step={1}
                  unit="lb/min"
                  onChange={setFlowLimit}
                />

                <Control
                  label="Compressor efficiency"
                  value={compressor}
                  min={40}
                  max={85}
                  step={1}
                  unit="%"
                  onChange={setCompressor}
                />

                <Control
                  label="Intercooler effectiveness"
                  value={intercooler}
                  min={0}
                  max={95}
                  step={1}
                  unit="%"
                  onChange={setIntercooler}
                />

                <Control
                  label="Ambient temperature"
                  value={ambientTemp}
                  min={-20}
                  max={45}
                  step={1}
                  unit="°C"
                  onChange={setAmbientTemp}
                />

                <Control
                  label="Atmospheric pressure"
                  value={ambientPressure}
                  min={0.7}
                  max={1.05}
                  step={0.01}
                  unit="bar"
                  onChange={setAmbientPressure}
                />

              </div>

            </section>

            <section className={panel}>

              <h3 className="mb-6 flex items-center gap-2 font-bold">
                <Fuel className="text-orange-500" />
                Fuel and combustion
              </h3>

              <div className="space-y-6">

                <label className="block text-sm text-slate-400">
                  Fuel type

                  <select
                    className={inputStyle}
                    value={fuelType}
                    onChange={e =>
                      changeFuel(
                        e.target.value as "petrol" | "diesel" | "e85"
                      )
                    }
                  >
                    {engine.fuel === "diesel" ? (
                      <option value="diesel">Diesel</option>
                    ) : (
                      <>
                        <option value="petrol">Petrol</option>
                        <option value="e85">E85</option>
                      </>
                    )}
                  </select>

                </label>

                <Control
                  label="Assumed air-fuel mass ratio"
                  value={afr}
                  min={6}
                  max={35}
                  step={0.1}
                  unit=":1"
                  onChange={setAfr}
                />

                <Control
                  label="Fuel delivery capacity"
                  value={fuelCapacity}
                  min={10}
                  max={300}
                  step={5}
                  unit="kg/h"
                  onChange={setFuelCapacity}
                />

                <Control
                  label="Brake thermal efficiency"
                  value={thermalEfficiency}
                  min={15}
                  max={45}
                  step={1}
                  unit="%"
                  onChange={setThermalEfficiency}
                />

              </div>

            </section>

          </div>

          <div className="min-w-0 space-y-6 lg:col-span-2">

            <section className={panel}>

              <h3 className="mb-6 flex items-center gap-2 font-bold">
                <Activity className="text-orange-500" />
                Advanced virtual dyno
              </h3>

              <div className="h-[400px] w-full">

                <ResponsiveContainer width="100%" height="100%">

                  <LineChart data={dyno}>

                    <CartesianGrid
                      stroke="#252b36"
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      dataKey="rpm"
                      type="number"
                      domain={["dataMin", "dataMax"]}
                      stroke="#64748b"
                    />

                    <YAxis
                      yAxisId="power"
                      stroke="#f97316"
                    />

                    <YAxis
                      yAxisId="torque"
                      orientation="right"
                      stroke="#38bdf8"
                      unit=" Nm"
                    />

                    <Tooltip
                      contentStyle={{
                        background: "#10141d",
                        border: "1px solid #334155",
                        borderRadius: 8,
                      }}
                      labelFormatter={value => `${value} RPM`}
                    />

                    <Legend />

                    <Line
                      yAxisId="power"
                      type="linear"
                      dataKey="powerHp"
                      name="Engine HP"
                      stroke="#f97316"
                      strokeWidth={3}
                      dot={false}
                      isAnimationActive={false}
                    />

                    <Line
                      yAxisId="power"
                      type="linear"
                      dataKey="powerKw"
                      name="Engine kW"
                      stroke="#4ade80"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />

                    <Line
                      yAxisId="power"
                      type="linear"
                      dataKey="wheelHp"
                      name="Wheel HP"
                      stroke="#a78bfa"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />

                    <Line
                      yAxisId="torque"
                      type="linear"
                      dataKey="torqueNm"
                      name="Torque Nm"
                      stroke="#38bdf8"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={false}
                    />

                  </LineChart>

                </ResponsiveContainer>

              </div>

              <p className="mt-4 text-xs leading-relaxed text-slate-500">
                Curves use the same airflow and fuel-energy model
                as the headline estimates. Constant efficiency
                assumptions can produce unrealistic high-RPM behavior.
              </p>

            </section>

            <section className={panel}>

              <h3 className="mb-2 flex items-center gap-2 font-bold">
                <Thermometer className="text-orange-500" />
                Charge air temperature
              </h3>

              <p className="mb-6 text-xs text-slate-500">
                At {rpm} RPM
              </p>

              <div className="grid grid-cols-3 gap-3">

                {[
                  {
                    label: "Ambient",
                    value: ambientTemp,
                    color: "text-blue-400",
                  },
                  {
                    label: "Compressor",
                    value: result.compressorTemperature,
                    color: "text-orange-500",
                  },
                  {
                    label: "After intercooler",
                    value: result.intakeTemperature,
                    color: "text-teal-400",
                  },
                ].map(item => (
                  <div
                    key={item.label}
                    className="rounded-xl bg-[#090c12] p-4 text-center"
                  >
                    <p className="text-xs text-slate-500">
                      {item.label}
                    </p>

                    <p className={`mt-3 text-2xl font-black md:text-4xl ${item.color}`}>
                      {Math.round(item.value)}°
                    </p>
                  </div>
                ))}

              </div>

            </section>

            <section className={panel}>

              <h3 className="mb-2 flex items-center gap-2 font-bold">
                <Cpu className="text-orange-500" />
                Engineering telemetry
              </h3>

              <p className="mb-6 text-xs text-slate-500">
                Operating point: {rpm} RPM
              </p>

              <div className="grid gap-3 sm:grid-cols-2">

                {[
                  ["Current output", `${result.powerHp} HP`],
                  ["Current torque", `${result.torqueNm} Nm`],
                  ["Modeled boost", `${result.effectiveBoost.toFixed(2)} bar`],
                  ["Manifold pressure", `${result.manifoldPressure.toFixed(2)} bar abs`],
                  ["Pressure ratio", result.pressureRatio.toFixed(2)],
                  ["Air density", `${result.airDensity.toFixed(2)} kg/m³`],
                  ["Requested airflow", `${result.requestedAirflowGs.toFixed(1)} g/s`],
                  ["Capped airflow", `${result.airflowGs.toFixed(1)} g/s`],
                  ["Fuel demand", `${result.requiredFuelKgH.toFixed(1)} kg/h`],
                  ["Modeled fuel delivery", `${result.actualFuelKgH.toFixed(1)} kg/h`],
                  ["Full-load fuel use", `${result.fuelLitresHour.toFixed(1)} L/h`],
                  ["BMEP", `${result.bmepBar.toFixed(1)} bar`],
                  [
                    "Injector equivalent at 80% duty",
                    result.injectorCcMin === null
                      ? "Not modeled for diesel"
                      : `${Math.round(result.injectorCcMin)} cc/min`,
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

            <section className={panel}>

              <h3 className="mb-6 flex items-center gap-2 font-bold">
                <AlertTriangle className="text-orange-500" />
                Capacity analysis
              </h3>

              <div className="space-y-6">

                {[
                  {
                    label: "Requested turbo airflow",
                    value: flowUtilization,
                    limited: result.turboLimited,
                  },
                  {
                    label: "Requested fuel delivery",
                    value: fuelUtilization,
                    limited: result.fuelLimited,
                  },
                ].map(item => (
                  <div key={item.label}>

                    <div className="mb-3 flex justify-between gap-3 text-sm">

                      <span className="text-slate-400">
                        {item.label}
                      </span>

                      <span className={
                        item.limited
                          ? "font-bold text-red-400"
                          : "font-bold text-orange-400"
                      }>
                        {item.value.toFixed(1)}%
                      </span>

                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-slate-800">

                      <div
                        className={`h-full rounded-full ${
                          item.limited
                            ? "bg-red-500"
                            : "bg-orange-500"
                        }`}
                        style={{
                          width: `${Math.min(100, item.value)}%`,
                        }}
                      />

                    </div>

                    <p className="mt-2 text-xs text-slate-500">
                      {item.limited
                        ? "Demand exceeds assumed capacity."
                        : "Demand within assumed capacity."}
                    </p>

                  </div>
                ))}

                {result.turboLimited && (
                  <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
                    Airflow ceiling reached. The requested manifold
                    pressure may not be achievable. Pressure and
                    temperature results are not a solved operating point.
                  </div>
                )}

                {result.fuelLimited && (
                  <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
                    Fuel capacity reached. Power is capped by
                    available fuel in this simplified model.
                    Actual combustion behavior is not simulated.
                  </div>
                )}

                {maxRpm > engine.maxRpm && (
                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-400">
                    Modeled RPM limit exceeds the reference engine
                    limit. Mechanical suitability is not established.
                  </div>
                )}

              </div>

            </section>

          </div>

        </div>

        <section className="mt-6 rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">

          <h3 className="flex items-center gap-2 font-bold text-amber-400">
            <AlertTriangle size={20} />
            Experimental engineering model
          </h3>

          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            BOOSTLAB V3 estimates theoretical performance using
            simplified airflow and fuel-energy equations. It does
            not validate compressor maps, knock resistance,
            exhaust temperatures, engine strength or actual
            achievable boost. Engine reference data and component
            capacities are provisional. Results are not tuning
            instructions or mechanical safety certifications.
          </p>

        </section>

        <footer className="mt-12 border-t border-slate-800 py-6 text-center text-xs tracking-widest text-slate-600">
          BOOSTLAB V3.0 © 2026 — ADVANCED ENGINEERING
        </footer>

      </div>

    </main>
  );
}
