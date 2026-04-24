// ─── UNIDADES ────────────────────────────────────────────────
export type EstadoUnidad = 'disponible' | 'en_ruta' | 'mantenimiento';

export interface Unidad {
  id_unidad:        number;
  placas:           string;
  modelo:           string | null;
  capacidad_max_kg: number;
  rendimiento_km_l: number;
  estado:           EstadoUnidad;
}

export interface UnidadCreate {
  placas:           string;
  modelo?:          string;
  capacidad_max_kg: number;
  rendimiento_km_l: number;
}

// ─── PUNTOS ──────────────────────────────────────────────────
export interface Punto {
  id_punto:            number;
  nombre_sector:       string | null;
  latitud:             number;
  longitud:            number;
  volumen_estimado_kg: number | null;
  tipo_residuo:        string | null;
}

export interface PuntoCreate {
  nombre_sector:       string;
  latitud:             number;
  longitud:            number;
  volumen_estimado_kg: number;
  tipo_residuo:        string;
}

// ─── VRP ─────────────────────────────────────────────────────
export interface PuntoEnRuta {
  id:         number;
  lat:        number;
  lon:        number;
  nombre:     string | null;
  demanda_kg: number | null;
}

export interface RutaVRP {
  id_unidad:          number;
  placas:             string;
  puntos:             PuntoEnRuta[];
  distancia_total_km: number;
  tiempo_total_min:   number;
  costo_estimado:     number;
  carga_total_kg:     number;
}

export interface RespuestaVRP {
  rutas:           RutaVRP[];
  total_puntos:    number;
  puntos_sin_ruta: number[];
}

export interface RutaConfirmar {
  id_unidad:          number;
  distancia_total_km: number;
  tiempo_total_min:   number;
  costo_estimado:     number;
  puntos_orden:       number[];
}

export interface ConfirmarRutas {
  fecha: string;  // YYYY-MM-DD
  rutas: RutaConfirmar[];
}

export interface RutaHistorial {
  id_ruta:            number;
  id_unidad:          number;
  fecha:              string;
  distancia_total_km: number;
  tiempo_total_min:   number;
  costo_estimado:     number;
  puntos:             { id_punto: number; orden: number }[];
}

// ─── RECOLECCIONES ───────────────────────────────────────────
export interface Recoleccion {
  id_recoleccion:                number;
  id_ruta:                       number;
  fecha_recoleccion:             string | null;
  peso_captado_kg:               number;
  tiempo_empleado_min:           number | null;
  consumo_combustible_l:         number | null;
  costo_operativo:               number | null;
  porcentaje_capacidad_utilizada: number | null;
  biochar_estimado_kg:           number | null;
}

export interface RecoleccionCreate {
  id_ruta:                       number;
  peso_captado_kg:               number;
  tiempo_empleado_min?:          number;
  consumo_combustible_l?:        number;
  costo_operativo?:              number;
  porcentaje_capacidad_utilizada?: number;
}

// ─── BIOCHAR ─────────────────────────────────────────────────
export interface Lote {
  id_lote:             number;
  id_recoleccion:      number;
  fecha_proceso:       string | null;
  temperatura_proceso: number | null;
  tiempo_proceso_min:  number | null;
  biochar_obtenido_kg: number | null;
  eficiencia_real:     number | null;
}

export interface LoteCreate {
  id_recoleccion:      number;
  temperatura_proceso: number;
  tiempo_proceso_min:  number;
  biochar_obtenido_kg: number;
  eficiencia_real?:    number;
}

// ─── REPORTES ────────────────────────────────────────────────
export interface ReporteOperativo {
  total_recolecciones:       number;
  total_peso_kg:             number;
  total_biochar_estimado_kg: number;
  total_distancia_km:        number;
  costo_total:               number;
  eficiencia_promedio_pct:   number | null;
}

export interface ProyeccionRow {
  id_recoleccion:     number;
  id_ruta:            number;
  fecha_recoleccion:  string;
  peso_captado_kg:    number;
  biochar_estimado_kg: number;
  unidad:             string;
}
