import { FormControl } from "@angular/forms";
import { CustomValidators } from "./custom-validators.util";

describe("CustomValidators", () => {
  it("deve rejeitar texto vazio ou composto apenas por espaços em notBlank", () => {
    expect(CustomValidators.notBlank(new FormControl(null))).toEqual({ required: true });
    expect(CustomValidators.notBlank(new FormControl("   "))).toEqual({ required: true });
    expect(CustomValidators.notBlank(new FormControl("Oceano"))).toBeNull();
  });

  it("deve validar presença de letra maiúscula, minúscula e número em strongPassword", () => {
    expect(CustomValidators.strongPassword(new FormControl("fraca123"))).toEqual({ weakPassword: true });
    expect(CustomValidators.strongPassword(new FormControl("FRACA123"))).toEqual({ weakPassword: true });
    expect(CustomValidators.strongPassword(new FormControl("SemNumero"))).toEqual({ weakPassword: true });
    expect(CustomValidators.strongPassword(new FormControl("Forte123"))).toBeNull();
    expect(CustomValidators.strongPassword(new FormControl(""))).toBeNull();
  });

  it("deve validar formato hexadecimal #RRGGBB em hexColor", () => {
    expect(CustomValidators.hexColor(new FormControl("#64748B"))).toBeNull();
    expect(CustomValidators.hexColor(new FormControl("#38bdf8"))).toBeNull();
    expect(CustomValidators.hexColor(new FormControl("64748B"))).toEqual({ invalidHexColor: true });
    expect(CustomValidators.hexColor(new FormControl("#FFF"))).toEqual({ invalidHexColor: true });
    expect(CustomValidators.hexColor(new FormControl(null))).toBeNull();
  });
});
