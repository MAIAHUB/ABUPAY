import { prisma } from '@/lib/db'
import { bankName } from '@/lib/banks/malaysia'

export interface BankAccountDTO {
  id: string
  bankCode: string
  bankName: string
  accountNo: string
  accountName: string
  isDefault: boolean
}

export async function listBankAccounts(userId: string): Promise<BankAccountDTO[]> {
  const rows = await prisma.bankAccount.findMany({ where: { userId }, orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }] })
  return rows.map((b) => ({ id: b.id, bankCode: b.bankCode, bankName: b.bankName, accountNo: b.accountNo, accountName: b.accountName, isDefault: b.isDefault }))
}

export async function addBankAccount(userId: string, input: { bankCode: string; accountNo: string; accountName: string }): Promise<BankAccountDTO> {
  const count = await prisma.bankAccount.count({ where: { userId } })
  const row = await prisma.bankAccount.create({
    data: {
      userId,
      bankCode: input.bankCode,
      bankName: bankName(input.bankCode),
      accountNo: input.accountNo.replace(/\s/g, ''),
      accountName: input.accountName.trim(),
      isDefault: count === 0, // first account becomes default
    },
  })
  return { id: row.id, bankCode: row.bankCode, bankName: row.bankName, accountNo: row.accountNo, accountName: row.accountName, isDefault: row.isDefault }
}

export async function deleteBankAccount(userId: string, id: string): Promise<void> {
  await prisma.bankAccount.deleteMany({ where: { id, userId } }) // deleteMany scopes by userId (ownership)
}
