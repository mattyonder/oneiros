export interface IRecallLogDto {
  id: string;
  loggedDate: string;
  createdAt: string;
}

export interface IRecallLogCreateRequest {
  loggedDate?: string;
}

export interface IRecallLogCreateResult {
  log: IRecallLogDto | null;
  alreadyExists: boolean;
}
