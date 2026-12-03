"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { PuntoTendenciaBiometrica } from "@/lib/domain/evaluador-tdee";

export default function GraficoProgreso({
  datos,
}: {
  datos: PuntoTendenciaBiometrica[];
}) {
  if (datos.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950/60 text-sm text-zinc-400">
        Registra al menos un peso corporal para visualizar tu tendencia de 7 dias.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={datos}
          margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
          <XAxis
            dataKey="fecha_registro"
            stroke="#a1a1aa"
            tick={{ fontSize: 11 }}
          />
          <YAxis
            stroke="#a1a1aa"
            domain={["auto", "auto"]}
            tick={{ fontSize: 11 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#18181b",
              borderColor: "#3f3f46",
              borderRadius: "12px",
              color: "#f4f4f5",
              fontSize: "12px",
            }}
          />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Line
            type="monotone"
            dataKey="peso_kg"
            name="Peso diario (kg)"
            stroke="#71717a"
            strokeWidth={1.5}
            dot={{ r: 3 }}
          />
          <Line
            type="monotone"
            dataKey="media_movil_7d_peso_kg"
            name="Tendencia movil 7 dias (kg)"
            stroke="#10b981"
            strokeWidth={3}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="cintura_cm"
            name="Cintura (cm)"
            stroke="#38bdf8"
            strokeWidth={2}
            connectNulls
            dot={{ r: 2.5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
