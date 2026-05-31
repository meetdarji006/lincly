export function mergeStudentsWithFees(students, feeRecords) {
  const feeMap = Object.fromEntries(feeRecords.map((fee) => [fee.studentId, fee]));
  return students.map((student) => {
    const fee = feeMap[student.studentId];
    return {
      studentId: student.studentId,
      name: student.name,
      email: student.email,
      standard: student.standard,
      phone: student.phone,
      feeId: fee?.id ?? null,
      amount: fee?.amount ?? null,
      paidAmount: fee?.paidAmount ?? 0,
      status: fee?.status ?? "unpaid",
      dueDate: fee?.dueDate ?? null,
      notes: fee?.notes ?? null,
    };
  });
}

export function summarizeFees(totalStudents, feeRecords) {
  return {
    total: totalStudents,
    paid: feeRecords.filter((fee) => fee.status === "paid").length,
    partial: feeRecords.filter((fee) => fee.status === "partial").length,
    unpaid: totalStudents - feeRecords.filter((fee) => fee.status !== "unpaid").length,
  };
}
