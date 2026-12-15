import { FormControl } from "@angular/forms";

export type FormGroupOf<T> = {
  [K in keyof T]: FormControl<T[K] | null>;
};
