import {
  emailOnlySchema,
  loginSchema,
  registerSchema,
  validate,
} from "@/lib/validation/auth-schemas";

const validRegister = {
  nome: "Maria Silva",
  email: "Maria@Academico.UFPB.br ",
  senha: "senha-forte",
  confirmarSenha: "senha-forte",
  centroId: "c1",
  cursoId: "k1",
};

describe("auth schemas", () => {
  it("normaliza o e-mail no login", () => {
    expect(validate(loginSchema, { email: " A@CI.UFPB.BR", senha: "x" }).data).toEqual({
      email: "a@ci.ufpb.br",
      senha: "x",
    });
  });

  it("aponta campos obrigatórios", () => {
    expect(validate(loginSchema, { email: "", senha: "" }).errors).toEqual({
      email: "Informe seu e-mail.",
      senha: "Informe sua senha.",
    });
    expect(validate(emailOnlySchema, { email: "nao-e-email" }).errors?.email).toBe(
      "E-mail inválido."
    );
  });

  it("aceita um cadastro válido", () => {
    expect(validate(registerSchema, validRegister).data?.email).toBe("maria@academico.ufpb.br");
  });

  it("exige e-mail institucional, senha forte e confirmação", () => {
    const { errors } = validate(registerSchema, {
      ...validRegister,
      email: "maria@gmail.com",
      senha: "curta",
      confirmarSenha: "outra",
      centroId: "",
      cursoId: "",
    });

    expect(errors).toMatchObject({
      email: expect.stringMatching(/institucional/),
      senha: expect.stringMatching(/8 caracteres/),
      centroId: "Selecione seu centro.",
      cursoId: "Selecione seu curso.",
    });
  });

  it("detecta senhas diferentes", () => {
    const { errors } = validate(registerSchema, {
      ...validRegister,
      confirmarSenha: "outra-senha",
    });
    expect(errors).toEqual({ confirmarSenha: "As senhas não coincidem." });
  });
});
