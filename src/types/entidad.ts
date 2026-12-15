/** ONG que recibe las donaciones. */
export interface Entidad {
  id: number;
  denominacion: string;
  nif: string;
  domicilio: string;
  /** Marca de acogida al régimen de la Ley 49/2002. Sin ella no se emiten certificados. */
  acogidaLey49: boolean;
}
