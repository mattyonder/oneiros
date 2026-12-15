export interface IPage<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export class PageRequest {
  page: number;
  size: number;
  sort?: string;

  constructor(page = 0, size = 20, sort?: string) {
    this.page = page;
    this.size = size;
    this.sort = sort;
  }
}
