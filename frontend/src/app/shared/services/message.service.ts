import { Injectable, signal } from "@angular/core";

export type FeedbackType = "success" | "error";

export interface IFeedbackMessage {
  type: FeedbackType;
  text: string;
}

@Injectable({
  providedIn: "root",
})
export class MessageService {
  #feedback = signal<IFeedbackMessage | null>(null);
  feedback = this.#feedback.asReadonly();

  showSuccessMessage(text: string): void {
    this.#feedback.set({ type: "success", text });
  }

  showErrorMessage(text: string): void {
    this.#feedback.set({ type: "error", text });
  }

  clear(): void {
    this.#feedback.set(null);
  }
}
