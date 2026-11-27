import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { queryKeys } from "./queryClient";
import type { CourseCategory, CoursesPage, Paginated, SearchCourse, SearchSuggestions, Tag } from "../types";

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: async () => (await api.get<CourseCategory[]>("/categories")).data,
  });
}

// ---------- catálogo ----------

export type CatalogParams = { page: number; search: string; categoryId: string; difficulty: string };

/** Cursos publicados do catálogo, filtrados e paginados (12 por página). */
export function useCatalogCourses(params: CatalogParams) {
  return useQuery({
    queryKey: queryKeys.catalogCourses(params),
    queryFn: async () =>
      (
        await api.get<CoursesPage>("/courses", {
          params: {
            status: "PUBLISHED",
            page: params.page,
            limit: 12,
            search: params.search || undefined,
            categoryId: params.categoryId || undefined,
            difficulty: params.difficulty || undefined,
          },
        })
      ).data,
    // Ao mudar filtro ou página, os cursos anteriores ficam na tela até os novos chegarem.
    placeholderData: keepPreviousData,
  });
}

// ---------- busca avançada ----------

export type AdvancedSearchFilters = {
  query: string;
  categoryId: string;
  difficulty: string;
  /** Só administradores filtram por status (para os demais a API busca apenas publicados). */
  status: string;
  tags: string[];
  minRating: string;
};
export type AdvancedSearchParams = AdvancedSearchFilters & { page: number };
export type AdvancedSearchResult = { courses: SearchCourse[]; pagination: Paginated };

/** Resultado da busca enviada (null enquanto nada foi buscado). */
export function useAdvancedSearch(params: AdvancedSearchParams | null) {
  return useQuery({
    queryKey: queryKeys.advancedSearch(params as AdvancedSearchParams),
    queryFn: async () => {
      const { page, query, categoryId, difficulty, status, tags, minRating } = params!;
      const { data } = await api.get<AdvancedSearchResult>("/search/advanced", {
        params: {
          page,
          limit: 20,
          query: query || undefined,
          categoryId: categoryId || undefined,
          difficulty: difficulty || undefined,
          status: status || undefined,
          tags: tags.length > 0 ? tags : undefined,
          minRating: minRating || undefined,
        },
      });
      return data;
    },
    enabled: !!params,
    placeholderData: keepPreviousData,
  });
}

/** Sugestões de cursos e tags para o texto digitado (a partir de 2 letras). */
export function useSearchSuggestions(query: string, enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.searchSuggestions(query),
    queryFn: async () => (await api.get<SearchSuggestions>("/search/suggestions", { params: { query } })).data,
    enabled: enabled && query.length >= 2,
  });
}

export function usePopularTags() {
  return useQuery({
    queryKey: queryKeys.popularTags,
    queryFn: async () => (await api.get<Tag[]>("/search/tags/popular", { params: { limit: 20 } })).data,
  });
}
