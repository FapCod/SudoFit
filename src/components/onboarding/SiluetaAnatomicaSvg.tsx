"use client";

export type NivelEstadoMusculo = "falto" | "cerca" | "en_rango" | "de_mas";

interface SiluetaAnatomicaSvgProps {
  /** Zonas iluminadas en ambar (para molestias articulares) */
  molestias?: string[];
  /** Zonas iluminadas en esmeralda (para musculos prioritarios) */
  prioridades?: string[];
  /** Mapa semanal por grupo (para vista Progreso) */
  mapaVolumen?: Record<string, NivelEstadoMusculo>;
  compacto?: boolean;
}

const COLOR_MAPA: Record<NivelEstadoMusculo, string> = {
  falto: "#ef4444",
  cerca: "#f59e0b",
  en_rango: "#10b981",
  de_mas: "#f4f4f5",
};

export function SiluetaAnatomicaSvg({
  molestias = [],
  prioridades = [],
  mapaVolumen,
  compacto = false,
}: SiluetaAnatomicaSvgProps) {
  const fillGrupo = (grupo: string, zonasMolestia: string[] = []): string => {
    if (zonasMolestia.some((z) => molestias.includes(z))) {
      return "#f59e0b";
    }
    if (mapaVolumen && mapaVolumen[grupo]) {
      return COLOR_MAPA[mapaVolumen[grupo]];
    }
    if (prioridades.includes("todo_cuerpo") || prioridades.includes(grupo)) {
      return "#10b981";
    }
    return "#3f3f46";
  };

  const opacityGrupo = (grupo: string, zonasMolestia: string[] = []): number => {
    if (zonasMolestia.some((z) => molestias.includes(z))) return 0.92;
    if (mapaVolumen && mapaVolumen[grupo]) return 0.88;
    if (prioridades.includes("todo_cuerpo") || prioridades.includes(grupo)) {
      return 0.88;
    }
    return 0.45;
  };

  const sizeClass = compacto ? "h-44 w-full" : "h-56 w-full sm:h-64";

  return (
    <div className="grid grid-cols-2 gap-3 select-none" aria-hidden="true">
      {/* Vista Frontal */}
      <svg
        viewBox="0 0 120 220"
        className={sizeClass}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="60" cy="22" r="13" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
        {/* Trapecio / cuello */}
        <path d="M52 34 L68 34 L76 44 L44 44 Z" fill="#27272a" />
        {/* Hombros frontales */}
        <ellipse
          cx="35"
          cy="52"
          rx="9"
          ry="11"
          fill={fillGrupo("hombros", ["hombro"])}
          fillOpacity={opacityGrupo("hombros", ["hombro"])}
        />
        <ellipse
          cx="85"
          cy="52"
          rx="9"
          ry="11"
          fill={fillGrupo("hombros", ["hombro"])}
          fillOpacity={opacityGrupo("hombros", ["hombro"])}
        />
        {/* Pecho */}
        <path
          d="M44 45 L59 45 L59 70 C50 71 43 66 42 56 Z"
          fill={fillGrupo("pecho")}
          fillOpacity={opacityGrupo("pecho")}
        />
        <path
          d="M61 45 L76 45 L78 56 C77 66 70 71 61 70 Z"
          fill={fillGrupo("pecho")}
          fillOpacity={opacityGrupo("pecho")}
        />
        {/* Abdomen */}
        <rect
          x="48"
          y="73"
          width="24"
          height="36"
          rx="6"
          fill={fillGrupo("abdomen")}
          fillOpacity={opacityGrupo("abdomen")}
        />
        {/* Biceps */}
        <rect
          x="26"
          y="63"
          width="10"
          height="24"
          rx="5"
          fill={fillGrupo("biceps", ["codo_muneca"])}
          fillOpacity={opacityGrupo("biceps", ["codo_muneca"])}
        />
        <rect
          x="84"
          y="63"
          width="10"
          height="24"
          rx="5"
          fill={fillGrupo("biceps", ["codo_muneca"])}
          fillOpacity={opacityGrupo("biceps", ["codo_muneca"])}
        />
        {/* Antebrazos / Munecas */}
        <rect
          x="23"
          y="89"
          width="9"
          height="24"
          rx="4"
          fill={fillGrupo("antebrazos", ["codo_muneca"])}
          fillOpacity={opacityGrupo("antebrazos", ["codo_muneca"])}
        />
        <rect
          x="88"
          y="89"
          width="9"
          height="24"
          rx="4"
          fill={fillGrupo("antebrazos", ["codo_muneca"])}
          fillOpacity={opacityGrupo("antebrazos", ["codo_muneca"])}
        />
        {/* Cuadriceps */}
        <rect
          x="40"
          y="114"
          width="17"
          height="46"
          rx="8"
          fill={fillGrupo("cuadriceps", ["rodilla"])}
          fillOpacity={opacityGrupo("cuadriceps", ["rodilla"])}
        />
        <rect
          x="63"
          y="114"
          width="17"
          height="46"
          rx="8"
          fill={fillGrupo("cuadriceps", ["rodilla"])}
          fillOpacity={opacityGrupo("cuadriceps", ["rodilla"])}
        />
        {/* Rodillas */}
        <circle
          cx="48.5"
          cy="163"
          r="5.5"
          fill={molestias.includes("rodilla") ? "#f59e0b" : "#27272a"}
          fillOpacity={molestias.includes("rodilla") ? 0.95 : 0.7}
        />
        <circle
          cx="71.5"
          cy="163"
          r="5.5"
          fill={molestias.includes("rodilla") ? "#f59e0b" : "#27272a"}
          fillOpacity={molestias.includes("rodilla") ? 0.95 : 0.7}
        />
        {/* Gemelos frontales / Tibia */}
        <rect
          x="42"
          y="170"
          width="13"
          height="36"
          rx="6"
          fill={fillGrupo("gemelos")}
          fillOpacity={opacityGrupo("gemelos")}
        />
        <rect
          x="65"
          y="170"
          width="13"
          height="36"
          rx="6"
          fill={fillGrupo("gemelos")}
          fillOpacity={opacityGrupo("gemelos")}
        />
      </svg>

      {/* Vista Posterior */}
      <svg
        viewBox="0 0 120 220"
        className={sizeClass}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="60" cy="22" r="13" fill="#27272a" stroke="#52525b" strokeWidth="1.5" />
        {/* Hombros posteriores */}
        <ellipse
          cx="35"
          cy="52"
          rx="9"
          ry="11"
          fill={fillGrupo("hombros", ["hombro"])}
          fillOpacity={opacityGrupo("hombros", ["hombro"])}
        />
        <ellipse
          cx="85"
          cy="52"
          rx="9"
          ry="11"
          fill={fillGrupo("hombros", ["hombro"])}
          fillOpacity={opacityGrupo("hombros", ["hombro"])}
        />
        {/* Espalda / Dorsales */}
        <path
          d="M42 44 L78 44 L72 86 L48 86 Z"
          fill={fillGrupo("espalda")}
          fillOpacity={opacityGrupo("espalda")}
        />
        {/* Zona Lumbar */}
        <rect
          x="48"
          y="87"
          width="24"
          height="16"
          rx="5"
          fill={fillGrupo("lumbar", ["zona_lumbar"])}
          fillOpacity={opacityGrupo("lumbar", ["zona_lumbar"])}
        />
        {/* Triceps */}
        <rect
          x="26"
          y="63"
          width="10"
          height="24"
          rx="5"
          fill={fillGrupo("triceps", ["codo_muneca"])}
          fillOpacity={opacityGrupo("triceps", ["codo_muneca"])}
        />
        <rect
          x="84"
          y="63"
          width="10"
          height="24"
          rx="5"
          fill={fillGrupo("triceps", ["codo_muneca"])}
          fillOpacity={opacityGrupo("triceps", ["codo_muneca"])}
        />
        {/* Antebrazos posteriores */}
        <rect
          x="23"
          y="89"
          width="9"
          height="24"
          rx="4"
          fill={fillGrupo("antebrazos", ["codo_muneca"])}
          fillOpacity={opacityGrupo("antebrazos", ["codo_muneca"])}
        />
        <rect
          x="88"
          y="89"
          width="9"
          height="24"
          rx="4"
          fill={fillGrupo("antebrazos", ["codo_muneca"])}
          fillOpacity={opacityGrupo("antebrazos", ["codo_muneca"])}
        />
        {/* Gluteos */}
        <ellipse
          cx="50"
          cy="115"
          rx="10"
          ry="11"
          fill={fillGrupo("gluteos")}
          fillOpacity={opacityGrupo("gluteos")}
        />
        <ellipse
          cx="70"
          cy="115"
          rx="10"
          ry="11"
          fill={fillGrupo("gluteos")}
          fillOpacity={opacityGrupo("gluteos")}
        />
        {/* Isquios */}
        <rect
          x="41"
          y="128"
          width="16"
          height="36"
          rx="7"
          fill={fillGrupo("isquios", ["rodilla"])}
          fillOpacity={opacityGrupo("isquios", ["rodilla"])}
        />
        <rect
          x="63"
          y="128"
          width="16"
          height="36"
          rx="7"
          fill={fillGrupo("isquios", ["rodilla"])}
          fillOpacity={opacityGrupo("isquios", ["rodilla"])}
        />
        {/* Gemelos */}
        <ellipse
          cx="48.5"
          cy="185"
          rx="7.5"
          ry="17"
          fill={fillGrupo("gemelos")}
          fillOpacity={opacityGrupo("gemelos")}
        />
        <ellipse
          cx="71.5"
          cy="185"
          rx="7.5"
          ry="17"
          fill={fillGrupo("gemelos")}
          fillOpacity={opacityGrupo("gemelos")}
        />
      </svg>
    </div>
  );
}
