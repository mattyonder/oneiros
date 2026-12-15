import { HttpParams } from "@angular/common/http";
import { BehaviorSubject, Observable } from "rxjs";
import { PageRequest } from "../models/page-dto";

export interface IListParams<F> {
  filters: F;
  pagination: PageRequest;
}

export function toParams<F extends object>(filters: F, pageRequest: PageRequest): HttpParams {
  let params = new HttpParams().set("page", String(pageRequest.page)).set("size", String(pageRequest.size));

  if (pageRequest.sort) {
    params = params.set("sort", pageRequest.sort);
  }

  for (const [key, value] of Object.entries(filters)) {
    if (value === null || value === undefined) continue;
    const serialized = String(value).trim();
    if (!serialized) continue;
    params = params.set(key, serialized);
  }

  return params;
}

export class ParamsSubjectBuilder<F extends object> {
  #state: IListParams<F>;
  #subject$: BehaviorSubject<IListParams<F>>;

  constructor(initialFilters: F, initialPagination: PageRequest = new PageRequest()) {
    this.#state = {
      filters: { ...initialFilters },
      pagination: initialPagination,
    };
    this.#subject$ = new BehaviorSubject<IListParams<F>>(this.#state);
  }

  update(patch: { filters?: Partial<F>; pagination?: PageRequest }): this {
    this.#state = {
      filters: patch.filters ? { ...this.#state.filters, ...patch.filters } : this.#state.filters,
      pagination: patch.pagination ?? this.#state.pagination,
    };

    return this;
  }

  apply(): void {
    this.#subject$.next({
      filters: { ...this.#state.filters },
      pagination: this.#state.pagination,
    });
  }

  asObservable(): Observable<IListParams<F>> {
    return this.#subject$.asObservable();
  }
}
