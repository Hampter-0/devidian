import { TASK_FILE } from "@devidian/shared";

// Shows everything a task can have; only its title has to be there.
export const EXAMPLE = JSON.stringify(
  {
    format: TASK_FILE,
    version: 1,
    sections: ["To do", "Done"],
    tasks: [
      {
        title: "Clean the cage",
        description: "Use **fresh** hay",
        section: "To do",
        assignees: ["jane.doe@example.com"],
        labels: ["Pets"],
        startDate: "2027-01-04",
        dueDate: "2027-01-08",
        dueTime: "17:00",
        priority: "high",
        estimate: 3,
        completed: false,
        subtasks: [{ title: "Buy hay" }],
      },
    ],
  },
  null,
  2,
);
