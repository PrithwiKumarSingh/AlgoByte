"use client";

import React, { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";

interface SortStep {
  array: number[];
  comparing: [number, number] | null;
  swapped: boolean;
  sortedFrom: number;
  activeLine: number;
}

const INITIAL_ARRAY = [42, 18, 65, 29, 84, 14, 53, 37];

const BUBBLE_SORT_CODE = [
  "function bubbleSort(arr: number[]) {",
  "  for (let i = 0; i < arr.length - 1; i++) {",
  "    for (let j = 0; j < arr.length - i - 1; j++) {",
  "      if (arr[j] > arr[j + 1]) {",
  "        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];",
  "      }",
  "    }",
  "  }",
  "  return arr;",
  "}",
];

function generateBubbleSortSteps(input: number[]): SortStep[] {
  const arr = [...input];
  const steps: SortStep[] = [
    {
      array: [...arr],
      comparing: null,
      swapped: false,
      sortedFrom: arr.length,
      activeLine: 0,
    },
  ];

  for (let i = 0; i < arr.length - 1; i++) {
    for (let j = 0; j < arr.length - i - 1; j++) {
      steps.push({
        array: [...arr],
        comparing: [j, j + 1],
        swapped: false,
        sortedFrom: arr.length - i,
        activeLine: 3,
      });

      if (arr[j]! > arr[j + 1]!) {
        const tmp = arr[j]!;
        arr[j] = arr[j + 1]!;
        arr[j + 1] = tmp;

        steps.push({
          array: [...arr],
          comparing: [j, j + 1],
          swapped: true,
          sortedFrom: arr.length - i,
          activeLine: 4,
        });
      }
    }
  }

  steps.push({
    array: [...arr],
    comparing: null,
    swapped: false,
    sortedFrom: 0,
    activeLine: 8,
  });

  return steps;
}

const STEPS = generateBubbleSortSteps(INITIAL_ARRAY);

export function AlgorithmVisualizer() {
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(350);

  const current = STEPS[stepIdx] ?? STEPS[0]!;

  useEffect(() => {
    if (!playing) return;
    if (stepIdx >= STEPS.length - 1) {
      setPlaying(false);
      return;
    }

    const timer = setTimeout(() => {
      setStepIdx((i) => Math.min(STEPS.length - 1, i + 1));
    }, speedMs);

    return () => clearTimeout(timer);
  }, [playing, stepIdx, speedMs]);

  function handleReset() {
    setPlaying(false);
    setStepIdx(0);
  }

  return (
    <Card className="overflow-hidden border-[var(--border-subtle)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-4 py-3">
        <div>
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            Interactive Algorithm Demonstration — Bubble Sort
          </span>
          <p className="text-[11px] text-[var(--text-muted)]">
            Step {stepIdx + 1} of {STEPS.length} · Predefined educational visualization
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={playing ? "secondary" : "primary"}
            onClick={() => {
              if (stepIdx >= STEPS.length - 1) setStepIdx(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Play
              </>
            )}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
          <select
            value={speedMs}
            onChange={(e) => setSpeedMs(Number(e.target.value))}
            aria-label="Animation speed"
            className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 text-xs"
          >
            <option value={650}>0.5x</option>
            <option value={350}>1x</option>
            <option value={160}>2x</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2">
        {/* Source Code Side */}
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 font-mono text-xs lg:border-b-0 lg:border-r">
          {BUBBLE_SORT_CODE.map((line, idx) => {
            const isActive = current.activeLine === idx;
            return (
              <div
                key={idx}
                className={`flex items-center gap-3 rounded px-2 py-0.5 transition-colors ${
                  isActive
                    ? "bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium"
                    : "text-[var(--text-secondary)]"
                }`}
              >
                <span className="w-4 select-none text-right text-[10px] text-[var(--text-muted)]">
                  {idx + 1}
                </span>
                <pre className="whitespace-pre-wrap">{line}</pre>
              </div>
            );
          })}
        </div>

        {/* Animated Array Bars Side */}
        <div className="flex flex-col justify-between p-6">
          <div className="flex h-48 items-end justify-center gap-2 sm:gap-3">
            {current.array.map((val, idx) => {
              const isComparing =
                current.comparing &&
                (current.comparing[0] === idx || current.comparing[1] === idx);
              const isSorted = idx >= current.sortedFrom;

              let barColor = "bg-[var(--accent-primary)]/70";
              if (isSorted) barColor = "bg-emerald-500";
              if (isComparing) {
                barColor = current.swapped ? "bg-rose-500" : "bg-amber-500";
              }

              return (
                <div
                  key={idx}
                  className="flex flex-1 max-w-10 flex-col items-center gap-1.5"
                >
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {val}
                  </span>
                  <div
                    className={`w-full rounded-t-md transition-all duration-200 ${barColor}`}
                    style={{ height: `${Math.max(16, val * 1.8)}px` }}
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[11px] text-[var(--text-muted)]">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
              Comparing
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
              Swapped
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" />
              Sorted
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
