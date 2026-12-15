import { concat, connect, debounceTime, MonoTypeOperatorFunction, Observable, take } from "rxjs";

export function debounceTimeAfterFirst<T>(dueTime: number): MonoTypeOperatorFunction<T> {
  return (source$: Observable<T>) =>
    source$.pipe(connect((shared$) => concat(shared$.pipe(take(1)), shared$.pipe(debounceTime(dueTime)))));
}
