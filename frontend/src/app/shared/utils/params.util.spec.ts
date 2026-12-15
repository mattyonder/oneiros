import { PageRequest } from "../models/page-dto";
import { ParamsSubjectBuilder, toParams } from "./params.util";

interface ITestFilter {
  query?: string;
  categoryId?: string;
}

describe("params.util", () => {
  it("deve serializar paginação, ordenação e ignorar filtros nulos ou vazios em toParams", () => {
    const params = toParams(
      { query: "  oceano  ", categoryId: "   ", empty: undefined, nullVal: null },
      new PageRequest(2, 15, "occurredAt,desc")
    );

    expect(params.get("page")).toBe("2");
    expect(params.get("size")).toBe("15");
    expect(params.get("sort")).toBe("occurredAt,desc");
    expect(params.get("query")).toBe("oceano");
    expect(params.has("categoryId")).toBe(false);
    expect(params.has("empty")).toBe(false);
    expect(params.has("nullVal")).toBe(false);
  });

  it("deve acumular filtros e emitir novo estado somente ao chamar apply em ParamsSubjectBuilder", () => {
    const builder = new ParamsSubjectBuilder<ITestFilter>({}, new PageRequest(0, 10, "name,asc"));
    const emissions: Array<{ filters: ITestFilter; page: number }> = [];

    const subscription = builder.asObservable().subscribe(({ filters, pagination }) => {
      emissions.push({ filters, page: pagination.page });
    });

    builder.update({ filters: { query: "ponte" } });
    expect(emissions.length).toBe(1);

    builder.update({ filters: { categoryId: "cat-1" }, pagination: new PageRequest(1, 10, "name,asc") }).apply();
    expect(emissions.length).toBe(2);
    expect(emissions[1]).toEqual({
      filters: { query: "ponte", categoryId: "cat-1" },
      page: 1,
    });

    subscription.unsubscribe();
  });
});
