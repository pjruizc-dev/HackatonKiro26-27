/** Donación dineraria de un donante a la entidad. */
export interface Donacion {
  id: number;
  donanteId: number;
  entidadId: number;
  /** Fecha ISO AAAA-MM-DD. */
  fecha: string;
  /** Importe en céntimos enteros, para evitar errores de coma flotante. */
  importeCentimos: number;
  formaPago: string;
  destino: string;
}

/** Datos para registrar una donación (sin identificador). */
export type NuevaDonacion = Omit<Donacion, 'id'>;

/** Filtros opcionales para listar donaciones. */
export interface FiltroDonaciones {
  ejercicio?: number;
  donanteId?: number;
}
