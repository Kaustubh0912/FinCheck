import { Icon } from "../../lib/icons";
import type { Category } from "../../lib/types";

interface CategorySectionProps {
  title: string;
  categories: Category[];
  onAdd: () => void;
  onEdit: (category: Category) => void;
}

export function CategorySection({ title, categories, onAdd, onEdit }: CategorySectionProps) {
  return (
    <section className="card card-panel">
      <div className="card-head">
        <h2 className="card-title">{title}</h2>
        <button className="btn btn-pill sm" onClick={onAdd}>
          <Icon name="plus" /> New
        </button>
      </div>
      <div className="chip-grid">
        {categories.map((category) => (
          <button key={category.id} className="chip" onClick={() => onEdit(category)}>
            <Icon name={category.icon} /> {category.name}
            <Icon name="edit" className="chip-edit" />
          </button>
        ))}
      </div>
    </section>
  );
}
