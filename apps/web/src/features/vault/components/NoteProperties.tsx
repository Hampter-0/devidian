import { PROPERTIES_MAX, type NoteProperty } from "@devidian/shared";
import { AddProperty } from "./AddProperty.js";
import { PropertyRow } from "./PropertyRow.js";

interface NotePropertiesProps {
  properties: NoteProperty[];
  editable: boolean;
  onSave: (properties: NoteProperty[]) => void;
}

// What is known about a note, above its text.
export function NoteProperties({ properties, editable, onSave }: NotePropertiesProps) {
  const taken = properties.map(({ name }) => name.toLowerCase());
  if (!editable && properties.length === 0) {
    return null;
  }
  return (
    <section aria-label="Properties" className="pb-5">
      <ul>
        {properties.map((property, index) => (
          <PropertyRow
            key={property.name}
            property={property}
            editable={editable}
            taken={taken}
            onChange={(next) => {
              onSave(properties.with(index, next));
            }}
            onRemove={() => {
              onSave(properties.filter((other) => other !== property));
            }}
          />
        ))}
      </ul>
      {editable && properties.length < PROPERTIES_MAX && (
        <AddProperty
          taken={taken}
          onAdd={(property) => {
            onSave([...properties, property]);
          }}
        />
      )}
    </section>
  );
}
