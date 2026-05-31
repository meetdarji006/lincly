export function serializeTestsForStudent(tests, marks) {
  const marksMap = Object.fromEntries(marks.map((mark) => [mark.testId, mark]));
  return tests.map((test) => ({
    ...test,
    marksObtained: marksMap[test.id]?.marksObtained ?? null,
    remarks: marksMap[test.id]?.remarks ?? "",
  }));
}

export function serializeTestDetails(test, students, marks) {
  return {
    test,
    marks: students.map((student) => {
      const markEntry = marks.find((mark) => mark.studentId === student.id);
      return {
        student,
        marksObtained: markEntry ? markEntry.marksObtained : null,
        remarks: markEntry ? markEntry.remarks : "",
      };
    }),
  };
}
