"use client"
import React, { useState, useEffect } from "react";
import { Play, Pause, RotateCcw, Plus } from "lucide-react";

const ClosestPairVisualization = () => {
  const [points, setPoints] = useState([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [step, setStep] = useState(0);
  const [steps, setSteps] = useState([]);
  const [speed, setSpeed] = useState(1000);
  const canvasWidth = 600;
  const canvasHeight = 400;

  const generateRandomPoints = (count = 12) => {
    const newPoints = [];
    for (let i = 0; i < count; i++) {
      newPoints.push({
        x: Math.random() * (canvasWidth - 40) + 20,
        y: Math.random() * (canvasHeight - 40) + 20,
        id: i,
      });
    }
    setPoints(newPoints);
    setStep(0);
    setIsPlaying(false);
  };

  const distance = (p1, p2) => {
    return Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
  };

  const bruteForce = (pts) => {
    let minDist = Infinity;
    let pair = null;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = distance(pts[i], pts[j]);
        if (d < minDist) {
          minDist = d;
          pair = [pts[i], pts[j]];
        }
      }
    }
    return { minDist, pair };
  };

  const stripClosest = (strip, d) => {
    let minDist = d;
    let pair = null;
    strip.sort((a, b) => a.y - b.y);

    for (let i = 0; i < strip.length; i++) {
      for (
        let j = i + 1;
        j < strip.length && strip[j].y - strip[i].y < minDist;
        j++
      ) {
        const dist = distance(strip[i], strip[j]);
        if (dist < minDist) {
          minDist = dist;
          pair = [strip[i], strip[j]];
        }
      }
    }
    return { minDist, pair };
  };

  const closestPairRecursive = (pts, allSteps, depth = 0) => {
    const n = pts.length;

    allSteps.push({
      type: "divide",
      points: [...pts],
      depth,
      description: `Divide: Processing ${n} points`,
    });

    if (n <= 3) {
      const result = bruteForce(pts);
      allSteps.push({
        type: "base",
        points: [...pts],
        pair: result.pair,
        distance: result.minDist,
        depth,
        description: `Base case: Found pair with distance ${result.minDist.toFixed(
          2
        )}`,
      });
      return result;
    }

    const mid = Math.floor(n / 2);
    const midPoint = pts[mid];
    const midX = midPoint.x;

    allSteps.push({
      type: "split",
      points: [...pts],
      midX,
      depth,
      description: `Split at x = ${midX.toFixed(2)}`,
    });

    const left = pts.slice(0, mid);
    const right = pts.slice(mid);

    const leftResult = closestPairRecursive(left, allSteps, depth + 1);
    const rightResult = closestPairRecursive(right, allSteps, depth + 1);

    let minDist = leftResult.minDist;
    let closestPair = leftResult.pair;

    if (rightResult.minDist < minDist) {
      minDist = rightResult.minDist;
      closestPair = rightResult.pair;
    }

    allSteps.push({
      type: "merge",
      points: [...pts],
      midX,
      delta: minDist,
      currentPair: closestPair,
      depth,
      description: `Merge: Current min distance = ${minDist.toFixed(2)}`,
    });

    const strip = pts.filter((p) => Math.abs(p.x - midX) < minDist);

    if (strip.length > 0) {
      allSteps.push({
        type: "strip",
        points: [...pts],
        strip,
        midX,
        delta: minDist,
        depth,
        description: `Check strip: ${strip.length} points within distance`,
      });

      const stripResult = stripClosest(strip, minDist);
      if (stripResult.pair && stripResult.minDist < minDist) {
        minDist = stripResult.minDist;
        closestPair = stripResult.pair;

        allSteps.push({
          type: "strip_found",
          points: [...pts],
          pair: closestPair,
          distance: minDist,
          depth,
          description: `Strip found closer pair: ${minDist.toFixed(2)}`,
        });
      }
    }

    return { minDist, pair: closestPair };
  };

  const runAlgorithm = () => {
    if (points.length < 2) return;

    const sortedPoints = [...points].sort((a, b) => a.x - b.x);
    const allSteps = [];

    allSteps.push({
      type: "start",
      points: [...sortedPoints],
      description: "Start: Sort points by x-coordinate",
    });

    const result = closestPairRecursive(sortedPoints, allSteps);

    allSteps.push({
      type: "final",
      points: [...sortedPoints],
      pair: result.pair,
      distance: result.minDist,
      description: `Final: Closest pair distance = ${result.minDist.toFixed(
        2
      )}`,
    });

    setSteps(allSteps);
    setStep(0);
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target.result);
        let loadedPoints = [];

        // Handle different JSON formats
        if (Array.isArray(json)) {
          // Format 1: [{x: 10, y: 20}, ...]
          if (
            json.length > 0 &&
            typeof json[0] === "object" &&
            "x" in json[0] &&
            "y" in json[0]
          ) {
            loadedPoints = json.map((p, i) => ({ x: p.x, y: p.y, id: i }));
          }
          // Format 2: [[10, 20], [30, 40], ...]
          else if (
            json.length > 0 &&
            Array.isArray(json[0]) &&
            json[0].length >= 2
          ) {
            loadedPoints = json.map((p, i) => ({ x: p[0], y: p[1], id: i }));
          }
        }
        // Format 3: {points: [...]}
        else if (json.points && Array.isArray(json.points)) {
          if (json.points.length > 0 && typeof json.points[0] === "object") {
            loadedPoints = json.points.map((p, i) => ({
              x: p.x,
              y: p.y,
              id: i,
            }));
          } else if (json.points.length > 0 && Array.isArray(json.points[0])) {
            loadedPoints = json.points.map((p, i) => ({
              x: p[0],
              y: p[1],
              id: i,
            }));
          }
        }

        if (loadedPoints.length < 2) {
          alert("JSON must contain at least 2 points");
          return;
        }

        // Normalize points to fit canvas
        const xs = loadedPoints.map((p) => p.x);
        const ys = loadedPoints.map((p) => p.y);
        const minX = Math.min(...xs);
        const maxX = Math.max(...xs);
        const minY = Math.min(...ys);
        const maxY = Math.max(...ys);

        const padding = 40;
        const scaleX = (canvasWidth - 2 * padding) / (maxX - minX || 1);
        const scaleY = (canvasHeight - 2 * padding) / (maxY - minY || 1);
        const scale = Math.min(scaleX, scaleY);

        const normalizedPoints = loadedPoints.map((p) => ({
          x: (p.x - minX) * scale + padding,
          y: (p.y - minY) * scale + padding,
          id: p.id,
        }));

        setPoints(normalizedPoints);
        setStep(0);
        setIsPlaying(false);
      } catch (error) {
        alert("Error parsing JSON file: " + error.message);
      }
    };
    reader.readAsText(file);
  };

  useEffect(() => {
    generateRandomPoints();
  }, []);

  useEffect(() => {
    if (points.length > 0) {
      runAlgorithm();
    }
  }, [points]);

  useEffect(() => {
    if (isPlaying && step < steps.length - 1) {
      const timer = setTimeout(() => {
        setStep((s) => s + 1);
      }, speed);
      return () => clearTimeout(timer);
    } else if (step >= steps.length - 1) {
      setIsPlaying(false);
    }
  }, [isPlaying, step, steps, speed]);

  const currentStep = steps[step] || {};

  return (
    <div className="w-full  mx-auto p-6 bg-gradient-to-br from-slate-50 to-slate-100">
      <h2 className="text-3xl font-bold text-center mb-2 text-slate-800">
        Closest Pair of Points
      </h2>
      <p className="text-center text-slate-600 mb-6">
        Divide and Conquer Algorithm
      </p>

      <div className="bg-white flex flex-row justify-center mx-auto rounded-lg shadow-lg p-4 mb-4">
        <svg
          width={canvasWidth}
          height={canvasHeight}
          className="border-2 border-slate-200 rounded"
        >
          {/* Draw division line */}
          {(currentStep.type === "split" ||
            currentStep.type === "merge" ||
            currentStep.type === "strip") && (
            <line
              x1={currentStep.midX}
              y1={0}
              x2={currentStep.midX}
              y2={canvasHeight}
              stroke="#f59e0b"
              strokeWidth="2"
              strokeDasharray="5,5"
            />
          )}

          {/* Draw delta boundaries for strip */}
          {(currentStep.type === "strip" || currentStep.type === "merge") &&
            currentStep.delta && (
              <>
                <line
                  x1={currentStep.midX - currentStep.delta}
                  y1={0}
                  x2={currentStep.midX - currentStep.delta}
                  y2={canvasHeight}
                  stroke="#10b981"
                  strokeWidth="1"
                  strokeDasharray="3,3"
                  opacity="0.5"
                />
                <line
                  x1={currentStep.midX + currentStep.delta}
                  y1={0}
                  x2={currentStep.midX + currentStep.delta}
                  y2={canvasHeight}
                  stroke="#10b981"
                  strokeWidth="1"
                  strokeDasharray="3,3"
                  opacity="0.5"
                />
              </>
            )}

          {/* Draw closest pair line */}
          {(currentStep.pair || currentStep.currentPair) && (
            <line
              x1={(currentStep.pair || currentStep.currentPair)[0].x}
              y1={(currentStep.pair || currentStep.currentPair)[0].y}
              x2={(currentStep.pair || currentStep.currentPair)[1].x}
              y2={(currentStep.pair || currentStep.currentPair)[1].y}
              stroke="#ef4444"
              strokeWidth="3"
            />
          )}

          {/* Draw all points */}
          {points.map((p) => {
            const isInStrip =
              currentStep.type === "strip" &&
              currentStep.strip?.some((sp) => sp.id === p.id);
            const isInPair = (
              currentStep.pair || currentStep.currentPair
            )?.some((pp) => pp.id === p.id);
            const isActive = currentStep.points?.some((cp) => cp.id === p.id);

            return (
              <circle
                key={p.id}
                cx={p.x}
                cy={p.y}
                r={isInPair ? 8 : 6}
                fill={
                  isInPair
                    ? "#ef4444"
                    : isInStrip
                    ? "#10b981"
                    : isActive
                    ? "#3b82f6"
                    : "#94a3b8"
                }
                stroke={
                  isInPair ? "#991b1b" : isInStrip ? "#065f46" : "#475569"
                }
                strokeWidth="2"
              />
            );
          })}
        </svg>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-4 mb-4">
        <div className="text-lg font-semibold text-slate-700 mb-2">
          Step {step + 1} of {steps.length}: {currentStep.type?.toUpperCase()}
        </div>
        <div className="text-slate-600">{currentStep.description}</div>
        {currentStep.distance && (
          <div className="mt-2 text-blue-600 font-semibold">
            Distance: {currentStep.distance.toFixed(2)} pixels
          </div>
        )}
      </div>

      <div className="bg-white text-black rounded-lg shadow-lg p-4 mb-4">
        <div className="bg-white rounded-lg shadow-lg p-4 mb-10">
          <h3 className="font-semibold text-slate-800 mb-3">
            Upload Points from JSON:
          </h3>
          <div className="flex flex-col gap-2">
            <input
              type="file"
              accept=".json"
              onChange={handleFileUpload}
              className="px-4 py-2 border-2 border-slate-300 rounded hover:border-blue-400 transition-colors file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-500 file:text-white file:cursor-pointer hover:file:bg-blue-600"
            />
            <div className="text-sm text-slate-600">
              <p className="font-medium mb-1">Supported JSON formats:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>
                  <code>[{"{x: 10, y: 20}"}, ...]</code>
                </li>
                <li>
                  <code>[[10, 20], [30, 40], ...]</code>
                </li>
                <li>
                  <code>{"{points: [{x: 10, y: 20}, ...]}"}</code>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="bg-white text-black rounded-lg shadow-lg p-4 mb-10">
          <h3 className="font-semibold text-black mb-2">Legend:</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-blue-500 rounded-full"></div>
              <span>Active points</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-500 rounded-full"></div>
              <span>Closest pair</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded-full"></div>
              <span>Strip points</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-1 bg-amber-500"></div>
              <span>Division line</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap justify-center items-center">
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-2"
            disabled={steps.length === 0}
          >
            {isPlaying ? <Pause size={20} /> : <Play size={20} />}
            {isPlaying ? "Pause" : "Play"}
          </button>

          <button
            onClick={() => {
              setStep(0);
              setIsPlaying(false);
            }}
            className="px-4 py-2 bg-slate-500 text-white rounded hover:bg-slate-600 flex items-center gap-2"
            disabled={steps.length === 0}
          >
            <RotateCcw size={20} />
            Reset
          </button>

          <button
            onClick={() => generateRandomPoints()}
            className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 flex items-center gap-2"
          >
            <Plus size={20} />
            New Points
          </button>

          <div className="flex items-center text-black gap-2">
            <label className="text-slate-700">Speed:</label>
            <select
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="px-3 py-2 border border-slate-300 rounded"
            >
              <option value={2000}>Slow</option>
              <option value={1000}>Normal</option>
              <option value={500}>Fast</option>
            </select>
          </div>
        </div>

        <div className="mt-4">
          <input
            type="range"
            min="0"
            max={Math.max(0, steps.length - 1)}
            value={step}
            onChange={(e) => {
              setStep(Number(e.target.value));
              setIsPlaying(false);
            }}
            className="w-full"
            disabled={steps.length === 0}
          />
        </div>
      </div>

      
    </div>
  );
};

export default ClosestPairVisualization;
