export type DireccionFila = {
  id: number;
  direccion: string;
  tipo: "fiscal" | "obra" | "otra";
  principal: boolean;
};

export type ClienteFila = {
  id: number;
  tipoDoc: "ruc" | "dni";
  numeroDoc: string;
  nombre: string;
  contacto: string;
  telefono: string;
  email: string;
  estadoSunat: string;
  condicionSunat: string;
  activo: boolean;
  direcciones: DireccionFila[];
  // Dónde se usó ("2 cotizaciones"); null si nunca se usó y se puede eliminar.
  uso: string | null;
};
