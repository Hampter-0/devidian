import { useEffect, useState } from "react";
import { listPeople, type Colleague } from "./task-extras.api.js";

// Everyone in the workspace; empty until they are loaded.
export function usePeople() {
  const [people, setPeople] = useState<Colleague[]>([]);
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
