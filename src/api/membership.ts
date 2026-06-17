import axios from "@api/axios";
import { getUserFriendlyErrorMessage } from "@lib/userFriendlyError";
import type {
  CreateMembershipFormValues,
  MembershipListRow,
  MembershipResponse,
} from "@schemas/membership";

function membershipErrorMessage(e: unknown): string {
  return getUserFriendlyErrorMessage(e, "No se pudo completar la operación de membresía.");
}

export async function createMembership(
  payload: CreateMembershipFormValues,
): Promise<MembershipResponse> {
  try {
    const { data } = await axios.post<MembershipResponse>("/memberships", payload);
    return data;
  } catch (e) {
    throw new Error(membershipErrorMessage(e));
  }
}

export async function listMemberships(): Promise<MembershipListRow[]> {
  try {
    const { data } = await axios.get<MembershipListRow[]>("/memberships");
    return data.map((row) => ({
      ...row,
      id_membresia: Number(row.id_membresia),
      folio: Number(row.folio),
    }));
  } catch (e) {
    throw new Error(membershipErrorMessage(e));
  }
}

export async function renewMembership(id: number): Promise<MembershipResponse> {
  try {
    const { data } = await axios.post<MembershipResponse>(`/memberships/${id}/renew`);
    return data;
  } catch (e) {
    throw new Error(membershipErrorMessage(e));
  }
}

export async function deleteMembership(id: number): Promise<void> {
  try {
    await axios.delete(`/memberships/${id}`);
  } catch (e) {
    throw new Error(membershipErrorMessage(e));
  }
}
