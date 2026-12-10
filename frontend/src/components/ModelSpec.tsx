interface SpecStep {
  label: string;
  detail: string;
}

export function ModelSpec({ title, accent, steps }: { title: string; accent: string; steps: SpecStep[] }) {
  return (
    <div className="flex-1 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <h3 className="mb-4 font-mono text-xs uppercase tracking-wider text-zinc-400">{title}</h3>
      <div className="flex flex-col">
        {steps.map((step, i) => (
          <div key={step.label} className="relative flex gap-3 pb-5 last:pb-0">
            {i < steps.length - 1 && (
              <span
                className="absolute left-[9px] top-5 w-px"
                style={{ bottom: 0, backgroundColor: `${accent}40` }}
              />
            )}
            <span
              className="z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold"
              style={{ backgroundColor: `${accent}26`, color: accent }}
            >
              {i + 1}
            </span>
            <div>
              <p className="text-sm font-medium text-zinc-100">{step.label}</p>
              <p className="font-mono text-xs text-zinc-500">{step.detail}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
