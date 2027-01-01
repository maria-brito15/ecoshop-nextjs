// Made-up delivery addresses (REQ-SHOP-05). The person chooses the label; the rest is generated.
import type { Address, AddressLabel } from "@prisma/client";
import { prisma } from "@/lib/db";
import { BusinessConflict, ResourceNotFound } from "@/lib/errors/domain";
import { fakeAddress } from "@/lib/store/fake-address";
import { MAX_ADDRESSES } from "@/lib/store/rules";
import type { StoreAddress } from "@/types/store";

export const addressLine = (a: Address): string => `${a.street}, ${a.number}, ${a.district}`;
export const addressCity = (a: Address): string => `${a.city}, ${a.state}`;

const toDto = (a: Address): StoreAddress => ({
  id: a.id,
  label: a.label,
  recipient: a.recipient,
  line: addressLine(a),
  city: addressCity(a),
  zip: a.zip,
  isDefault: a.isDefault,
});

export async function listAddresses(userId: number): Promise<StoreAddress[]> {
  const rows = await prisma.address.findMany({ where: { userId }, orderBy: [{ isDefault: "desc" }, { id: "asc" }] });
  return rows.map(toDto);
}

export async function generateAddress(userId: number, label: AddressLabel): Promise<StoreAddress> {
  const total = await prisma.address.count({ where: { userId } });
  if (total >= MAX_ADDRESSES) throw new BusinessConflict(`You can keep up to ${MAX_ADDRESSES} addresses. Remove one first`);
  return toDto(await prisma.address.create({ data: { ...fakeAddress(), userId, label, isDefault: total === 0 } }));
}

export async function updateAddress(
  userId: number,
  id: number,
  data: { label?: AddressLabel; isDefault?: true },
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.address.updateMany({ where: { id, userId }, data });
    if (count === 0) throw new ResourceNotFound("Address");
    if (data.isDefault) await tx.address.updateMany({ where: { userId, NOT: { id } }, data: { isDefault: false } });
  });
}

export async function deleteAddress(userId: number, id: number): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.address.deleteMany({ where: { id, userId } });
    if (count === 0) throw new ResourceNotFound("Address");
    const hasDefault = await tx.address.count({ where: { userId, isDefault: true } });
    const next = hasDefault ? null : await tx.address.findFirst({ where: { userId }, orderBy: { id: "asc" } });
    if (next) await tx.address.update({ where: { id: next.id }, data: { isDefault: true } });
  });
}
