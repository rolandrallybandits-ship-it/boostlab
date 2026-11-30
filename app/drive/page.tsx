
"use client";

import { useState, useEffect, useRef } from "react";
import {
  Gauge,
  Car,
  RotateCcw,
  Flag,
  Keyboard,
} from "lucide-react";

import { engines } from "../../lib/engines";
import { calculatePhysics } from "../../lib/physics";

const gears = [3.83, 2.20, 1.40, 1.00, 0.81];

const initial = {
  speed: 0,
  rpm: 850,
  gear: 1,
  throttle: 0,
  brake: 0,
  boost: 0,
  hp: 0,
  torque: 0,
  distance: 0,
  time: 0,
  zeroTo100: null as number | null,
  zeroTo200: null as number | null,
  quarterMile: null as number | null,
};

const panel =
  "rounded-2xl border border-slate-800 bg-[#10141d] p-5";

function Dial({
  value,
  max,
  label,
  unit,
  redline,
}: {
  value: number;
  max: number;
  label: string;
  unit: string;
  redline?: number;
}) {
  const angle =
    -135 + Math.min(1, Math.max(0, value / max)) * 270;

  return (
    <div className="relative mx-auto w-full max-w-[330px]">
      <svg viewBox="0 0 300 280" className="w-full">

        <circle
          cx="150"
          cy="145"
          r="130"
          fill="#090c12"
          stroke="#334155"
          strokeWidth="2"
        />

        <path
          d="M65 230 A120 120 0 1 1 235 230"
          fill="none"
          stroke="#1e293b"
          strokeWidth="10"
        />

        {Array.from({ length: 41 }, (_, i) => {
          const a =
            (-135 + i / 40 * 270) * Math.PI / 180;

          const major = i % 5 === 0;
          const tickValue = i / 40 * max;

          const color =
            redline && tickValue >= redline
              ? "#ef4444"
              : major
                ? "#e2e8f0"
                : "#475569";

          return (
            <g key={i}>
              <line
                x1={(150 + Math.sin(a) * 112).toFixed(4)}
                y1={(145 - Math.cos(a) * 112).toFixed(4)}
                x2={(150 + Math.sin(a) * (major ? 98 : 105)).toFixed(4)}
                y2={(145 - Math.cos(a) * (major ? 98 : 105)).toFixed(4)}
                stroke={color}
                strokeWidth={major ? 3 : 1}
              />

              {major && (
                <text
                  x={(150 + Math.sin(a) * 82).toFixed(4)}
                  y={(149 - Math.cos(a) * 82).toFixed(4)}
                  fill={color}
                  textAnchor="middle"
                  fontSize="11"
                >
                  {Math.round(tickValue)}
                </text>
              )}
            </g>
          );
        })}

        <g transform={`rotate(${angle.toFixed(4)} 150 145)`}>
          <path
            d="M146 158 L150 38 L154 158 Z"
            fill="#f97316"
          />
        </g>

        <circle cx="150" cy="145" r="10" fill="#f97316" />
        <circle cx="150" cy="145" r="5" fill="#111827" />

        <text
          x="150"
          y="198"
          fill="white"
          textAnchor="middle"
          fontSize="34"
          fontWeight="bold"
        >
          {Math.round(value)}
        </text>

        <text
          x="150"
          y="219"
          fill="#94a3b8"
          textAnchor="middle"
          fontSize="12"
        >
          {unit}
        </text>

        <text
          x="150"
          y="253"
          fill="#64748b"
          textAnchor="middle"
          fontSize="11"
          letterSpacing="3"
        >
          {label}
        </text>

      </svg>
    </div>
  );
}

export default function DrivePage() {
  const [engineName, setEngineName] = useState("M30B30");
  const [targetBoost, setTargetBoost] = useState(0.7);
  const [weight, setWeight] = useState(1550);
  const [finalDrive, setFinalDrive] = useState(3.46);
  const [automatic, setAutomatic] = useState(true);

  const [running, setRunning] = useState(false);
  const [display, setDisplay] = useState(initial);

  const state = useRef({ ...initial });
  const keys = useRef(new Set<string>());
  const shiftDelay = useRef(0);

  const engine = engines.find(e => e.name === engineName)!;

  function reset() {
    state.current = { ...initial };
    shiftDelay.current = 0;
    keys.current.clear();
    setDisplay({ ...initial });
    setRunning(false);
  }

  useEffect(() => {
    function keyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;

      if (
        target?.closest(
          "input, select, textarea, [contenteditable]"
        )
      ) return;

      if (!running) return;

      const key = e.key.toLowerCase();

      if (
        ["w", "s", "q", "e", "arrowup", "arrowdown"].includes(key)
      ) {
        e.preventDefault();
        keys.current.add(key);
      }

      if (e.repeat || automatic) return;

      if (key === "e" && state.current.gear < gears.length) {
        state.current.gear++;
        shiftDelay.current = 0.3;
      }

      if (key === "q" && state.current.gear > 1) {
        state.current.gear--;
        shiftDelay.current = 0.3;
      }
    }

    function keyUp(e: KeyboardEvent) {
      keys.current.delete(e.key.toLowerCase());
    }

    function clearKeys() {
      keys.current.clear();
    }

    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", clearKeys);
    document.addEventListener("visibilitychange", clearKeys);

    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clearKeys);
      document.removeEventListener("visibilitychange", clearKeys);
    };
  }, [automatic, running]);

  useEffect(() => {
    if (!running) return;

    let frame = 0;
    let previous = performance.now();

    const circumference = Math.PI * 0.6372;
    const radius = 0.6372 / 2;

    function update(now: number) {
      const dt = Math.min(
        Math.max(0, (now - previous) / 1000),
        0.05
      );

      previous = now;

      const s = state.current;

      const throttlePressed =
        keys.current.has("w") ||
        keys.current.has("arrowup");

      const brakePressed =
        keys.current.has("s") ||
        keys.current.has("arrowdown");

      const throttleTarget =
        throttlePressed && !brakePressed ? 1 : 0;

      s.throttle +=
        (throttleTarget - s.throttle) *
        Math.min(1, dt * 5);

      s.brake +=
        ((brakePressed ? 1 : 0) - s.brake) *
        Math.min(1, dt * 8);

      let ratio = gears[s.gear - 1];

      let coupledRpm =
        (s.speed / 3.6) /
        circumference *
        60 *
        ratio *
        finalDrive;

      shiftDelay.current =
        Math.max(0, shiftDelay.current - dt);

      if (automatic && shiftDelay.current === 0) {
        if (
          coupledRpm >= engine.maxRpm - 150 &&
          s.gear < gears.length
        ) {
          s.gear++;
          shiftDelay.current = 0.25;
        } else if (
          coupledRpm < 1400 &&
          s.gear > 1
        ) {
          s.gear--;
          shiftDelay.current = 0.25;
        }
      }

      ratio = gears[s.gear - 1];

      coupledRpm =
        (s.speed / 3.6) /
        circumference *
        60 *
        ratio *
        finalDrive;

      const launchRpm = 850 + s.throttle * 1000;

      const requestedRpm =
        Math.max(launchRpm, coupledRpm);

      s.rpm +=
        (Math.min(requestedRpm, engine.maxRpm) - s.rpm) *
        Math.min(1, dt * 12);

      const spoolRpm =
        engine.fuel === "diesel" ? 2000 : 3500;

      const spool =
        1 / (1 + Math.exp(-(s.rpm - spoolRpm) / 350));

      const desiredBoost =
        targetBoost * spool * s.throttle;

      s.boost +=
        (desiredBoost - s.boost) *
        Math.min(1, dt * 3);

      const physics = calculatePhysics({
        displacement: engine.litres,
        cylinders: engine.cylinders,
        rpm: s.rpm,
        boost: s.boost,
        ambientPressure: 1.01325,
        ambientTemperature: 20,
        volumetricEfficiency: 0.9,
        compressorEfficiency: 0.72,
        intercoolerEfficiency: 0.75,
        turboFlowLimit: 60,
        fuelType: engine.fuel,
        airFuelRatio: engine.fuel === "diesel" ? 18 : 12,
        fuelCapacityKgH: 150,
        thermalEfficiency:
          engine.fuel === "diesel" ? 0.36 : 0.28,
      });

      const limiter = coupledRpm >= engine.maxRpm;

      const transmitting =
        shiftDelay.current === 0 && !limiter;

      s.torque = transmitting
        ? physics.torqueNm * s.throttle
        : 0;

      s.hp =
        s.torque * s.rpm / 9549.3 / 0.745699872;

      const wheelTorque =
        s.torque * ratio * finalDrive * 0.85;

      const driveForce = Math.min(
        wheelTorque / radius,
        weight * 9.81 * 0.65
      );

      const velocity = s.speed / 3.6;

      const drag =
        0.5 * 1.225 * 0.30 * 2.1 *
        velocity * velocity;

      const rollingResistance =
        weight * 9.81 * 0.015;

      const brakeForce =
        s.brake * weight * 9.81 * 0.85;

      const acceleration =
        (
          driveForce -
          drag -
          rollingResistance -
          brakeForce
        ) / weight;

      const oldSpeed = s.speed;
      const oldDistance = s.distance;
      const oldTime = s.time;

      s.speed = Math.max(
        0,
        s.speed + acceleration * dt * 3.6
      );

      s.distance +=
        (oldSpeed + s.speed) / 2 / 3.6 * dt;

      if (throttlePressed || s.time > 0) {
        s.time += dt;
      }

      function crossing(target: number) {
        return oldTime + dt *
          (target - oldSpeed) /
          Math.max(0.000001, s.speed - oldSpeed);
      }

      if (s.zeroTo100 === null && s.speed >= 100) {
        s.zeroTo100 = crossing(100);
      }

      if (s.zeroTo200 === null && s.speed >= 200) {
        s.zeroTo200 = crossing(200);
      }

      if (s.quarterMile === null && s.distance >= 402.336) {
        s.quarterMile =
          oldTime + dt *
          (402.336 - oldDistance) /
          Math.max(0.000001, s.distance - oldDistance);
      }

      setDisplay({ ...s });

      frame = requestAnimationFrame(update);
    }

    frame = requestAnimationFrame(update);

    return () => cancelAnimationFrame(frame);

  }, [
    running,
    engine,
    targetBoost,
    weight,
    finalDrive,
    automatic,
  ]);

  function formatTime(value: number | null) {
    return value === null
      ? "--"
      : `${value.toFixed(2)} s`;
  }

  const progress =
    Math.min(100, display.distance / 402.336 * 100);

  return (
    <main className="min-h-screen bg-[#080b11] text-white">

      <header className="border-b border-slate-800 bg-[#10141d]">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-6 py-5">

          <Gauge size={36} className="text-orange-500" />

          <div>
            <h1 className="text-2xl font-black italic">
              BOOST<span className="text-orange-500">LAB</span>
            </h1>

            <p className="text-[10px] tracking-[0.3em] text-slate-500">
              INTERACTIVE DRIVING SIMULATOR
            </p>
          </div>

        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

          <div>
            <p className="text-xs font-bold tracking-widest text-orange-500">
              DRIVING SIMULATOR V6.0.1
            </p>

            <h2 className="mt-2 text-4xl font-black italic uppercase">
              Virtual <span className="text-orange-500">drag strip.</span>
            </h2>
          </div>

          <div className="flex gap-3">

            <button
              onClick={e => {
                e.currentTarget.blur();
                keys.current.clear();
                setRunning(!running);
              }}
              className="rounded-xl bg-orange-500 px-6 py-3 font-black text-black hover:bg-orange-400"
            >
              {running ? "PAUSE" : "START ENGINE"}
            </button>

            <button
              onClick={reset}
              aria-label="Reset simulation"
              className="rounded-xl border border-slate-700 px-4 py-3"
            >
              <RotateCcw size={20} />
            </button>

          </div>

        </div>

        <section className={panel}>

          <div className="grid items-center gap-3 md:grid-cols-[1fr_0.5fr_1fr]">

            <Dial
              value={display.rpm}
              max={engine.maxRpm + 1000}
              label="ENGINE SPEED"
              unit="RPM"
              redline={engine.maxRpm}
            />

            <div className="text-center">

              <p className="text-xs tracking-widest text-slate-500">
                CURRENT GEAR
              </p>

              <p className="my-3 text-8xl font-black text-orange-500">
                {display.gear}
              </p>

              <p className="text-xs text-slate-400">
                {automatic ? "AUTOMATIC" : "MANUAL"}
              </p>

              <div className="mt-5 rounded-xl bg-[#090c12] p-4">

                <p className="text-xs text-slate-500">
                  BOOST
                </p>

                <p className="mt-1 text-3xl font-black">
                  {display.boost.toFixed(2)}
                  <span className="ml-1 text-sm text-orange-500">
                    bar
                  </span>
                </p>

              </div>

              <p className={`mt-4 text-xs font-bold ${
                running ? "text-green-400" : "text-slate-500"
              }`}>
                {running ? "ENGINE RUNNING" : "ENGINE STOPPED"}
              </p>

              {display.rpm >= engine.maxRpm - 300 && (
                <p className="mt-3 animate-pulse font-black text-red-500">
                  SHIFT
                </p>
              )}

            </div>

            <Dial
              value={display.speed}
              max={400}
              label="VEHICLE SPEED"
              unit="km/h"
            />

          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">

            {[
              ["Power", `${Math.round(display.hp)} HP`],
              ["Output", `${Math.round(display.hp * 0.745699872)} kW`],
              ["Torque", `${Math.round(display.torque)} Nm`],
              ["Run time", `${display.time.toFixed(2)} s`],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-xl bg-[#090c12] p-4 text-center"
              >

                <p className="text-xs text-slate-500">{label}</p>

                <p className="mt-2 text-2xl font-black">
                  {value}
                </p>

              </div>
            ))}

          </div>

        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-3">

          <section className={panel}>

            <h3 className="mb-5 flex items-center gap-2 font-bold">
              <Car className="text-orange-500" />
              Vehicle configuration
            </h3>

            <div className="space-y-5">

              <label className="block text-sm text-slate-400">
                Engine

                <select
                  disabled={running}
                  value={engineName}
                  onChange={e => {
                    const next = engines.find(
                      x => x.name === e.target.value
                    )!;

                    reset();
                    setEngineName(next.name);
                    setTargetBoost(next.stockBoost);
                  }}
                  className="mt-2 w-full rounded-lg border border-slate-700 bg-[#090c12] p-3 text-white"
                >
                  {engines.map(e => (
                    <option key={e.name}>{e.name}</option>
                  ))}
                </select>
              </label>

              {[
                {
                  label: "Target boost",
                  value: targetBoost,
                  min: 0,
                  max: 4,
                  step: 0.05,
                  unit: "bar",
                  setter: setTargetBoost,
                },
                {
                  label: "Vehicle weight",
                  value: weight,
                  min: 800,
                  max: 2800,
                  step: 25,
                  unit: "kg",
                  setter: setWeight,
                },
                {
                  label: "Final drive",
                  value: finalDrive,
                  min: 2,
                  max: 5,
                  step: 0.01,
                  unit: ":1",
                  setter: setFinalDrive,
                },
              ].map(item => (
                <label key={item.label} className="block">

                  <div className="flex justify-between text-sm">

                    <span className="text-slate-400">
                      {item.label}
                    </span>

                    <span className="font-bold text-orange-400">
                      {Number(item.value.toFixed(2))} {item.unit}
                    </span>

                  </div>

                  <input
                    type="range"
                    disabled={running}
                    min={item.min}
                    max={item.max}
                    step={item.step}
                    value={item.value}
                    onChange={e => {
                      reset();
                      item.setter(Number(e.target.value));
                    }}
                    className="mt-3 w-full accent-orange-500"
                  />

                </label>
              ))}

              <div className="grid grid-cols-2 gap-2">

                {["Automatic", "Manual"].map(mode => (
                  <button
                    key={mode}
                    onClick={e => {
                      e.currentTarget.blur();
                      setAutomatic(mode === "Automatic");
                    }}
                    className={`rounded-lg border p-3 text-sm font-bold ${
                      automatic === (mode === "Automatic")
                        ? "border-orange-500 bg-orange-500/10 text-orange-400"
                        : "border-slate-700 text-slate-400"
                    }`}
                  >
                    {mode}
                  </button>
                ))}

              </div>

            </div>

          </section>

          <section className={panel}>

            <h3 className="mb-5 flex items-center gap-2 font-bold">
              <Keyboard className="text-orange-500" />
              Driver controls
            </h3>

            <div className="space-y-6">

              {[
                {
                  label: "Throttle",
                  value: display.throttle,
                  color: "bg-green-500",
                  key: "W",
                },
                {
                  label: "Brake",
                  value: display.brake,
                  color: "bg-red-500",
                  key: "S",
                },
              ].map(item => (
                <div key={item.label}>

                  <div className="mb-2 flex justify-between text-sm">
                    <span>{item.label}</span>
                    <span>{Math.round(item.value * 100)}%</span>
                  </div>

                  <div className="h-4 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${item.value * 100}%` }}
                    />
                  </div>

                  <button
                    disabled={!running}
                    onPointerDown={e => {
                      e.preventDefault();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      keys.current.add(item.key.toLowerCase());
                    }}
                    onPointerUp={() =>
                      keys.current.delete(item.key.toLowerCase())
                    }
                    onPointerCancel={() =>
                      keys.current.delete(item.key.toLowerCase())
                    }
                    onLostPointerCapture={() =>
                      keys.current.delete(item.key.toLowerCase())
                    }
                    className="mt-3 w-full touch-none select-none rounded-lg border border-slate-700 bg-[#090c12] p-4 font-black active:bg-orange-500/20 disabled:opacity-40"
                  >
                    HOLD {item.key} — {item.label.toUpperCase()}
                  </button>

                </div>
              ))}

              <div className="grid grid-cols-2 gap-3">

                <button
                  disabled={automatic || !running}
                  onClick={e => {
                    e.currentTarget.blur();

                    if (state.current.gear > 1) {
                      state.current.gear--;
                      shiftDelay.current = 0.3;
                    }
                  }}
                  className="rounded-lg border border-slate-700 p-3 font-bold disabled:opacity-30"
                >
                  Q — GEAR -
                </button>

                <button
                  disabled={automatic || !running}
                  onClick={e => {
                    e.currentTarget.blur();

                    if (state.current.gear < gears.length) {
                      state.current.gear++;
                      shiftDelay.current = 0.3;
                    }
                  }}
                  className="rounded-lg border border-slate-700 p-3 font-bold disabled:opacity-30"
                >
                  E — GEAR +
                </button>

              </div>

              <div className="rounded-lg bg-[#090c12] p-3 text-xs leading-relaxed text-slate-500">
                W / Up arrow: accelerate<br />
                S / Down arrow: brake<br />
                Q / E: manual gear shifting
              </div>

            </div>

          </section>

          <section className={panel}>

            <h3 className="mb-5 flex items-center gap-2 font-bold">
              <Flag className="text-orange-500" />
              Drag strip results
            </h3>

            <div className="space-y-3">

              {[
                ["0–100 km/h", formatTime(display.zeroTo100)],
                ["0–200 km/h", formatTime(display.zeroTo200)],
                [
                  "100–200 km/h",
                  display.zeroTo100 !== null &&
                  display.zeroTo200 !== null
                    ? formatTime(display.zeroTo200 - display.zeroTo100)
                    : "--"
                ],
                ["Quarter mile", formatTime(display.quarterMile)],
                ["Distance", `${display.distance.toFixed(1)} m`],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between rounded-lg bg-[#090c12] p-4"
                >
                  <span className="text-sm text-slate-400">
                    {label}
                  </span>

                  <span className="font-black text-orange-400">
                    {value}
                  </span>
                </div>
              ))}

            </div>

          </section>

        </div>

        <section className={`${panel} mt-6`}>

          <div className="mb-4 flex justify-between">

            <h3 className="font-bold">
              Quarter-mile track
            </h3>

            <span className="text-sm text-orange-400">
              {progress.toFixed(1)}%
            </span>

          </div>

          <div className="relative h-28 overflow-hidden rounded-xl border-y-4 border-slate-600 bg-[#242831]">

            <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-slate-500" />

            <div className="absolute bottom-0 right-2 top-0 w-3 bg-white" />

            <div
              className="absolute top-1/2 -translate-y-1/2"
              style={{ left: `${progress * 0.90}%` }}
            >
              <Car size={48} className="text-orange-500" />
            </div>

          </div>

          <div className="mt-3 flex justify-between text-xs text-slate-500">
            <span>START</span>
            <span>201 m</span>
            <span>402.336 m</span>
          </div>

        </section>

        <p className="mt-6 text-xs leading-relaxed text-slate-500">
          Experimental browser driving simulation. Engine output,
          clutch behavior, boost response, tire grip and transmission
          dynamics are simplified. Timings are illustrative and
          are not measured vehicle performance.
        </p>

        <footer className="mt-10 border-t border-slate-800 py-6 text-center text-xs tracking-widest text-slate-600">
          BOOSTLAB V6.0.1 — VIRTUAL MOTORSPORT
        </footer>

      </div>

    </main>
  );
}
