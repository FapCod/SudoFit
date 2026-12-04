/**
 * Convierte términos anatómicos o técnicos de gimnasio en español cotidiano
 * para que cualquier persona entienda de inmediato qué zona o movimiento trabajar.
 */
const REEMPLAZOS_LENGUAJE_CLARO: Array<[RegExp, string]> = [
  [/\besc[áa]pulas apoyadas\b/gi, "omóplatos (parte alta de la espalda) apoyados"],
  [/\besc[áa]pulas retr[áa]idas\b/gi, "omóplatos (parte alta de la espalda) juntos hacia atrás"],
  [/\besc[áa]pulas juntas\b/gi, "omóplatos (parte alta de la espalda) juntos"],
  [/\besc[áa]pulas\b/gi, "omóplatos (parte alta de la espalda)"],
  [/\besc[áa]pula\b/gi, "omóplato (parte alta de la espalda)"],
  [/\bescapular\b/gi, "de hombros y espalda alta"],
  [/\bmanguito rotador\b/gi, "músculos internos del hombro"],
  [/\bcolumna lumbar\b/gi, "espalda baja"],
  [/\bzona lumbar\b/gi, "espalda baja"],
  [/\blumbares\b/gi, "espalda baja"],
  [/\blumbar\b/gi, "espalda baja"],
  [/\bcolumna tor[áa]cica\b/gi, "espalda media y alta"],
  [/\bmovilidad cervical\/tor[áa]cica\b/gi, "movilidad de cuello y espalda alta"],
  [/\bcervical(?:es)?\b/gi, "cuello"],
  [/\btor[áa]cic[ao]s?\b/gi, "de espalda alta"],
  [/\bcolumna neutra\b/gi, "espalda recta y firme"],
  [/\b(?:la )?fase exc[ée]ntrica\b/gi, "la bajada controlada"],
  [/\bcontrol exc[ée]ntrico\b/gi, "bajada controlada"],
  [/\bexc[ée]ntric[ao]\b/gi, "bajada controlada"],
  [/\ben rec[áa]mara\b/gi, "de reserva"],
  [/\bmiofascial\b/gi, "para soltar músculos"],
  [/\btrapecio superior\b/gi, "parte alta de los hombros y cuello"],
  [/\btrapecio\b/gi, "parte alta de la espalda y cuello"],
  [/\bisquiotibiales\b/gi, "parte trasera del muslo"],
  [/\bquadr[íi]ceps\b/gi, "muslos delanteros"],
  [/\bcu[áa]driceps\b/gi, "muslos delanteros"],
  [/\bdeltoides\b/gi, "hombros"],
  [/\bpectorales\b/gi, "pecho"],
  [/\bdorsales\b/gi, "espalda"],
  [/\bagarre prono\b/gi, "agarre con palmas hacia abajo"],
  [/\bagarre supino\b/gi, "agarre con palmas hacia arriba"],
  [/\bagarre neutro\b/gi, "agarre con palmas enfrentadas"],
  [/\bcuadrupedia\b/gi, "apoyado en manos y rodillas"],
  [/\bfallo t[ée]cnico\b/gi, "límite con buena forma"],
];

export function simplificarTerminoTecnico(texto: string): string {
  let resultado = texto;
  for (const [patron, reemplazo] of REEMPLAZOS_LENGUAJE_CLARO) {
    resultado = resultado.replace(patron, (match) => {
      if (
        match.length > 0 &&
        match[0] === match[0].toUpperCase() &&
        match[0] !== match[0].toLowerCase()
      ) {
        return reemplazo.charAt(0).toUpperCase() + reemplazo.slice(1);
      }
      return reemplazo;
    });
  }
  return resultado;
}

export function simplificarListaTecnica(
  items?: string[] | null,
): string[] {
  if (!Array.isArray(items)) return [];
  return items.map((item) => simplificarTerminoTecnico(item));
}
