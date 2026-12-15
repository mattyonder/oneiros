import { inject } from "@angular/core";
import { FormBuilder } from "@angular/forms";
import { Router } from "@angular/router";
import { ErrorHandlerService } from "./services/error-handler.service";
import { MessageService } from "./services/message.service";

export abstract class BaseComponent {
  readonly fb = inject(FormBuilder);
  readonly router = inject(Router);
  readonly errorHandler = inject(ErrorHandlerService);
  readonly messageService = inject(MessageService);
}
