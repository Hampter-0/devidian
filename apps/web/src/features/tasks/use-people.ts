import type { Person } from "@devidian/shared";
import { useEffect, useState } from "react";
import { listPeople } from "./task-extras.api.js";

// Everyone in the workspace; empty until they are loaded.
export function usePeople() {
  const [people, setPeople] = useState<Person[]>([]);
  useEffect(() => {
    let active = true;
    listPeople()
      .then((list) => {
        if (active) {
          setPeople(list);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  return people;
}
