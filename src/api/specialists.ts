import axios from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import type {
  DisponibilidadVentana,
  DisponibilidadVentanaInput,
  EspecialistaListItem,
} from "@schemas/specialists";

const BASE = "/especialistas";

function errorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, "No se pudieron cargar los especialistas.");
}

export async function listEspecialistas(soloActivos = true): Promise<EspecialistaListItem[]> {
  try {
    const { data } = await axios.get<EspecialistaListItem[]>(BASE, {
      params: { solo_activos: soloActivos },
    });
    return Array.isArray(data) ? data : [];
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function getDisponibilidad(idEspecialista: number): Promise<DisponibilidadVentana[]> {
  try {
    const { data } = await axios.get<DisponibilidadVentana[]>(
      `${BASE}/${idEspecialista}/disponibilidad`,
    );
    return Array.isArray(data) ? data : [];
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}

export async function putDisponibilidad(
  idEspecialista: number,
  ventanas: DisponibilidadVentanaInput[],
): Promise<DisponibilidadVentana[]> {
  try {
    const { data } = await axios.put<DisponibilidadVentana[]>(
      `${BASE}/${idEspecialista}/disponibilidad`,
      { ventanas },
    );
    return Array.isArray(data) ? data : [];
  } catch (e) {
    throw new Error(errorMessage(e));
  }
}
