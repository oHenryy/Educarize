import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { categoryFields } from "@shared/content";
import { useCreateCategory } from "../api/adminQueries";
import { useCategories } from "../api/catalogQueries";
import { getErrorMessage } from "../api/client";
import FieldError from "../components/forms/FieldError";
import { useToast } from "../context/useToast";
import { formatDate } from "../utils/date";

const schema = z.object(categoryFields);
type FormInput = z.input<typeof schema>;
type FormOutput = z.output<typeof schema>;

export default function AdminCategoriesPage() {
  const categoriesQuery = useCategories();
  const [showForm, setShowForm] = useState(false);

  if (categoriesQuery.isPending) return <div className="loading">Carregando categorias...</div>;
  if (categoriesQuery.isError) {
    return <div className="error">{getErrorMessage(categoriesQuery.error, "Erro ao carregar categorias")}</div>;
  }

  const categories = categoriesQuery.data;

  return (
    <div className="admin-page">
      <header className="page-header">
        <div>
          <h1>Gestão de Categorias</h1>
          <p className="muted">Organize os cursos em categorias para facilitar a navegação e a busca dos alunos.</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary">
          {showForm ? "Cancelar" : "+ Nova Categoria"}
        </button>
      </header>

      {showForm && <CategoryForm onDone={() => setShowForm(false)} />}

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Descrição</th>
              <th>Data de Criação</th>
            </tr>
          </thead>
          <tbody>
            {categories.length === 0 ? (
              <tr>
                <td colSpan={3} style={{ textAlign: "center" }}>
                  Nenhuma categoria cadastrada
                </td>
              </tr>
            ) : (
              categories.map((category) => (
                <tr key={category.id}>
                  <td>
                    <strong>{category.name}</strong>
                  </td>
                  <td>{category.description || "-"}</td>
                  <td>{category.createdAt ? formatDate(category.createdAt) : "-"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CategoryForm({ onDone }: { onDone: () => void }) {
  const { showToast } = useToast();
  const create = useCreateCategory();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", description: "" },
  });

  const onSubmit = ({ name, description }: FormOutput) =>
    create.mutate(
      { name, description: description?.trim() || undefined },
      {
        onSuccess: () => {
          showToast("Categoria criada com sucesso!", "success");
          onDone();
        },
        onError: (err) => showToast(getErrorMessage(err, "Erro ao criar categoria"), "error"),
      }
    );

  return (
    <div className="form-card" style={{ marginBottom: "30px" }}>
      <h3>Criar Nova Categoria</h3>
      <form onSubmit={handleSubmit(onSubmit)} className="form" noValidate>
        <div className="form-group">
          <label htmlFor="categoryName">Nome da Categoria *</label>
          <input
            id="categoryName"
            type="text"
            {...register("name")}
            aria-invalid={!!errors.name}
            placeholder="Ex: Programação, Design, Marketing..."
          />
          <FieldError error={errors.name} />
        </div>
        <div className="form-group">
          <label htmlFor="categoryDescription">Descrição (opcional)</label>
          <textarea
            id="categoryDescription"
            {...register("description")}
            aria-invalid={!!errors.description}
            placeholder="Descrição da categoria..."
            rows={3}
          />
          <FieldError error={errors.description} />
        </div>
        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={create.isPending}>
            {create.isPending ? "Criando..." : "Criar Categoria"}
          </button>
          <button type="button" onClick={onDone} className="btn-secondary">
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
